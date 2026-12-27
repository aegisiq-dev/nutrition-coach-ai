import { create } from "zustand";

import type { AuthUser } from "@/services/authService";

interface AuthState {
  /** "loading" until the saved session has been read from the device. */
  status: "loading" | "signedOut" | "signedIn";
  user: AuthUser | null;
  /** A password-reset link was opened and the new password has not been chosen yet. */
  recovering: boolean;
  setUser: (user: AuthUser | null) => void;
  setRecovering: (recovering: boolean) => void;
}

/** Who is signed in on this device. Set only by `useAuthListener`, from the real session. */
export const useAuthStore = create<AuthState>((set) => ({
  status: "loading",
  user: null,
  recovering: false,
  setUser: (user) => set({ user, status: user ? "signedIn" : "signedOut" }),
  setRecovering: (recovering) => set({ recovering }),
}));
