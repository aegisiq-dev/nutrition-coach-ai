import { create } from "zustand";

import type { AuthUser } from "@/services/authService";

interface AuthState {
  /** "loading" until the saved session has been read from the device. */
  status: "loading" | "signedOut" | "signedIn";
  user: AuthUser | null;
  setUser: (user: AuthUser | null) => void;
}

/** Who is signed in on this device. Set only by `useAuthListener`, from the real session. */
export const useAuthStore = create<AuthState>((set) => ({
  status: "loading",
  user: null,
  setUser: (user) => set({ user, status: user ? "signedIn" : "signedOut" }),
}));
