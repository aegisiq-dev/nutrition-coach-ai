import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient, type Session } from "@supabase/supabase-js";
import { setAuthTokenGetter, setBaseUrl } from "@workspace/api-client-react";

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
const hasSupabaseConfig = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export const supabase = createClient(
  SUPABASE_URL ?? "https://local-dev-placeholder.supabase.co",
  SUPABASE_ANON_KEY ?? "local-dev-placeholder",
  {
  auth: {
    storage: {
      getItem: (key: string) => AsyncStorage.getItem(key),
      setItem: (key: string, value: string) => AsyncStorage.setItem(key, value),
      removeItem: (key: string) => AsyncStorage.removeItem(key),
    },
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

interface UserProfile {
  id: string;
  name: string;
  email: string;
  city: string | null;
  language: string;
  goal: string | null;
  activityLevel: string | null;
  heightCm: number | null;
  weightKg: number | null;
  targetWeightKg: number | null;
  age: number | null;
  gender: string | null;
  healthFlags: string[];
  foodPreferences: string[];
  onboardingCompleted: boolean;
  dailyCalorieTarget: number | null;
  createdAt: string;
}

interface OnboardingData {
  name: string;
  city: string;
  language: string;
  goal: string;
  activityLevel: string;
  heightCm?: number;
  weightKg?: number;
  targetWeightKg?: number;
  age?: number;
  gender?: string;
  healthFlags?: string[];
  foodPreferences?: string[];
}

interface AuthContextType {
  user: UserProfile | null;
  session: Session | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string, phone?: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (updates: Partial<UserProfile>) => void;
  completeOnboarding: (data: OnboardingData) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

const BASE_URL = process.env.EXPO_PUBLIC_DOMAIN
  ? `https://${process.env.EXPO_PUBLIC_DOMAIN}`
  : "http://localhost:5000";
setBaseUrl(BASE_URL);

const demoUser: UserProfile = {
  id: "local-demo-user",
  name: "Demo User",
  email: "demo@sehatai.local",
  city: "Karachi",
  language: "en",
  goal: "weight_loss",
  activityLevel: "moderate",
  heightCm: 170,
  weightKg: 75,
  targetWeightKg: 68,
  age: 28,
  gender: "male",
  healthFlags: [],
  foodPreferences: ["Pakistani"],
  onboardingCompleted: true,
  dailyCalorieTarget: 2000,
  createdAt: new Date().toISOString(),
};

async function fetchProfile(accessToken: string): Promise<UserProfile | null> {
  try {
    const resp = await fetch(`${BASE_URL}/api/v1/users/me`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!resp.ok) return null;
    return resp.json();
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const token = session?.access_token ?? null;

  useEffect(() => {
    setAuthTokenGetter(() => token);
  }, [token]);

  useEffect(() => {
    if (!hasSupabaseConfig) {
      setUser(demoUser);
      setSession(null);
      setIsLoading(false);
      return;
    }

    supabase.auth.getSession().then(async ({ data: { session: s } }) => {
      setSession(s);
      if (s?.access_token) {
        const profile = await fetchProfile(s.access_token);
        setUser(profile);
      }
      setIsLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, s) => {
      setSession(s);
      if (s?.access_token) {
        const profile = await fetchProfile(s.access_token);
        setUser(profile);
      } else {
        setUser(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    if (!hasSupabaseConfig) throw new Error("Supabase is not configured for local development.");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);
  }, []);

  const register = useCallback(async (name: string, email: string, password: string, phone?: string) => {
    if (!hasSupabaseConfig) throw new Error("Supabase is not configured for local development.");
    const resp = await fetch(`${BASE_URL}/api/v1/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password, phone }),
    });
    if (!resp.ok) {
      const body = await resp.json().catch(() => ({}));
      throw new Error(body.error ?? "Registration failed");
    }
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    if (signInError) throw new Error(signInError.message);
  }, []);

  const logout = useCallback(async () => {
    if (!hasSupabaseConfig) {
      setUser(demoUser);
      setSession(null);
      return;
    }
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
  }, []);

  const updateUser = useCallback((updates: Partial<UserProfile>) => {
    setUser((prev) => prev ? { ...prev, ...updates } : prev);
  }, []);

  const completeOnboarding = useCallback(async (data: OnboardingData) => {
    if (!hasSupabaseConfig) {
      setUser((prev) => ({
        ...(prev ?? demoUser),
        ...data,
        healthFlags: data.healthFlags ?? [],
        foodPreferences: data.foodPreferences ?? [],
        onboardingCompleted: true,
      }));
      return;
    }

    let currentToken = (await supabase.auth.getSession()).data.session?.access_token;
    if (!currentToken) {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      currentToken = (await supabase.auth.getSession()).data.session?.access_token;
    }
    if (!currentToken) throw new Error("Session not found. Please sign in again.");
    const resp = await fetch(`${BASE_URL}/api/v1/users/me/onboarding`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${currentToken}`,
      },
      body: JSON.stringify(data),
    });
    if (!resp.ok) throw new Error("Onboarding failed");
    const updatedUser = await resp.json();
    setUser(updatedUser);
  }, []);

  return (
    <AuthContext.Provider value={{ user, session, token, isLoading, login, register, logout, updateUser, completeOnboarding }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
