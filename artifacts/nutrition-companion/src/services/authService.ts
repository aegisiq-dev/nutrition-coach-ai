import * as Linking from "expo-linking";

import { NotConnectedError } from "./errors";
import { requireClient } from "./supabase";

export interface AuthUser {
  id: string;
  email: string | null;
}

export type AuthEvent = "session" | "passwordRecovery";
export type SocialProvider = "google" | "apple";

const client = () => requireClient("The account service");

/** Plain-language versions of the messages the auth server returns. */
function friendly(message: string): string {
  const text = message.toLowerCase();
  if (text.includes("invalid login credentials")) return "That email and password don't match an account.";
  if (text.includes("email not confirmed")) return "Confirm your email first: open the link we sent you, then sign in.";
  if (text.includes("already registered") || text.includes("already been registered"))
    return "An account with this email already exists. Sign in instead.";
  if (text.includes("rate limit") || text.includes("security purposes"))
    return "Too many attempts. Wait a minute and try again.";
  if (text.includes("different from the old")) return "Choose a password you haven't used here before.";
  if (text.includes("network") || text.includes("failed to fetch")) return "No connection. Check your internet and try again.";
  return message;
}

const fail = (error: { message: string } | null) => {
  if (error) throw new Error(friendly(error.message));
};

const toUser = (user: { id: string; email?: string } | null | undefined): AuthUser | null =>
  user ? { id: user.id, email: user.email ?? null } : null;

export const authService = {
  /** Web address in the browser, `nutritioncompanion://…` on a phone. */
  redirectUrl(path: string): string {
    return Linking.createURL(path);
  },

  async currentUser(): Promise<AuthUser | null> {
    const { data } = await client().auth.getSession();
    return toUser(data.session?.user);
  },

  /** Calls back on sign-in, sign-out and token refresh. Returns the unsubscribe function. */
  onChange(listener: (user: AuthUser | null, event: AuthEvent) => void): () => void {
    const { data } = client().auth.onAuthStateChange((event, session) => {
      listener(toUser(session?.user), event === "PASSWORD_RECOVERY" ? "passwordRecovery" : "session");
    });
    return () => data.subscription.unsubscribe();
  },

  /** `needsConfirmation` is true when the person must open the emailed link before signing in. */
  async signUp(email: string, password: string): Promise<{ needsConfirmation: boolean }> {
    const { data, error } = await client().auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: { emailRedirectTo: authService.redirectUrl("/") },
    });
    fail(error);
    // The server answers an existing address with a user that has no identities.
    if (data.user && data.user.identities?.length === 0) {
      throw new Error("An account with this email already exists. Sign in instead.");
    }
    return { needsConfirmation: data.session === null };
  },

  async signIn(email: string, password: string): Promise<void> {
    const { error } = await client().auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
    fail(error);
  },

  async signOut(): Promise<void> {
    const { error } = await client().auth.signOut();
    fail(error);
  },

  async sendPasswordReset(email: string): Promise<void> {
    const { error } = await client().auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: authService.redirectUrl("/reset-password"),
    });
    fail(error);
  },

  /** Sets a new password for the session opened by a reset link. */
  async updatePassword(password: string): Promise<void> {
    const { error } = await client().auth.updateUser({ password });
    fail(error);
  },

  /**
   * On a phone the emailed links open the app with the session in the link
   * itself; the browser build reads it automatically. Says whether the link
   * carried a session, and whether it was a password-reset link.
   */
  async openSessionLink(url: string): Promise<"none" | "session" | "recovery"> {
    const fragment = url.split("#")[1];
    if (!fragment) return "none";
    const params = new URLSearchParams(fragment);
    const access_token = params.get("access_token");
    const refresh_token = params.get("refresh_token");
    if (!access_token || !refresh_token) return "none";
    const { error } = await client().auth.setSession({ access_token, refresh_token });
    fail(error);
    return params.get("type") === "recovery" ? "recovery" : "session";
  },

  /** Deletes the account and everything saved with it, on the server, then clears the local session. */
  async deleteAccount(): Promise<void> {
    const { error } = await client().functions.invoke("delete-account", { body: { confirm: "DELETE" } });
    if (error) throw new Error("Your account could not be deleted. Check your connection and try again.");
    await client().auth.signOut({ scope: "local" });
  },

  /**
   * Google and Apple sign-in are not configured yet. On a phone they need the
   * provider turned on in the backend, the app's link scheme allowed as a
   * redirect, and a native sign-in package; until then this refuses.
   */
  async signInWithProvider(provider: SocialProvider): Promise<never> {
    throw new NotConnectedError(provider === "google" ? "Google sign-in" : "Apple sign-in");
  },
};
