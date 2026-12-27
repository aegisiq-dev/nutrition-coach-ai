import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as Linking from "expo-linking";
import { useCallback, useEffect, useMemo } from "react";
import { Platform } from "react-native";

import { EMPTY_ACCOUNT_FIELDS, applyChanges, toUserProfile } from "@/lib/profile";
import type { Account, AccountChanges, AccountFields, NotificationPreferences } from "@/models";
import { authService } from "@/services/authService";
import { isSupabaseConfigured } from "@/services/config";
import { profileService } from "@/services/profileService";
import { useAuthStore } from "@/store/useAuthStore";

export const accountKey = (userId: string | undefined) => ["account", userId ?? "none"] as const;

/** Keeps the auth store in step with the real session. Mount once, at the root. */
export function useAuthListener() {
  const setUser = useAuthStore((s) => s.setUser);
  const setRecovering = useAuthStore((s) => s.setRecovering);
  const client = useQueryClient();
  const url = Linking.useURL();

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let active = true;
    authService
      .currentUser()
      .then((user) => active && setUser(user))
      .catch(() => active && setUser(null));
    const unsubscribe = authService.onChange((user, event) => {
      setUser(user);
      if (event === "passwordRecovery") setRecovering(true);
      if (!user) client.removeQueries({ queryKey: ["account"] });
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [setUser, setRecovering, client]);

  // Phones receive confirmation and reset links as app links; the browser build reads them itself.
  useEffect(() => {
    if (Platform.OS === "web" || !url || !isSupabaseConfigured) return;
    authService
      .openSessionLink(url)
      .then((kind) => kind === "recovery" && setRecovering(true))
      .catch(() => {});
  }, [url, setRecovering]);
}

/** The signed-in person's saved record. */
export function useAccount() {
  const userId = useAuthStore((s) => s.user?.id);
  return useQuery({
    queryKey: accountKey(userId),
    queryFn: () => profileService.getAccount(userId!),
    enabled: !!userId,
    staleTime: 5 * 60_000,
  });
}

/** Saves changes to the account, showing them at once and rolling back if the save fails. */
export function useSaveAccount() {
  const userId = useAuthStore((s) => s.user?.id);
  const client = useQueryClient();
  const key = accountKey(userId);
  return useMutation({
    mutationFn: (changes: AccountChanges) => {
      if (!userId) throw new Error("Sign in to save your profile.");
      return profileService.saveAccount(userId, changes);
    },
    onMutate: async (changes) => {
      await client.cancelQueries({ queryKey: key });
      const previous = client.getQueryData<Account>(key);
      if (previous) client.setQueryData<Account>(key, applyChanges(previous, changes));
      return { previous };
    },
    onError: (_error, _changes, context) => {
      if (context?.previous) client.setQueryData(key, context.previous);
      client.invalidateQueries({ queryKey: key });
    },
  });
}

/** The completed profile for the main screens, with the actions that change it. */
export function useProfile() {
  const email = useAuthStore((s) => s.user?.email ?? null);
  const { data } = useAccount();
  const save = useSaveAccount();
  const fields: AccountFields = data ?? EMPTY_ACCOUNT_FIELDS;
  const profile = useMemo(() => toUserProfile(fields), [fields]);
  const { mutate } = save;

  const update = useCallback((changes: Partial<AccountFields>) => mutate(changes), [mutate]);
  const toggleListValue = useCallback(
    (key: "allergies" | "healthConsiderations", value: string) => {
      const current = fields[key];
      mutate({ [key]: current.includes(value) ? current.filter((v) => v !== value) : [...current, value] });
    },
    [fields, mutate],
  );
  const setNotification = useCallback(
    (key: keyof NotificationPreferences, enabled: boolean) =>
      mutate({ notifications: { ...fields.notifications, [key]: enabled } }),
    [fields, mutate],
  );

  return { profile, email, update, toggleListValue, setNotification, saving: save.isPending, error: save.error, save };
}

export function useSignIn() {
  return useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) => authService.signIn(email, password),
  });
}

export function useSignUp() {
  return useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) => authService.signUp(email, password),
  });
}

export function useSendPasswordReset() {
  return useMutation({ mutationFn: (email: string) => authService.sendPasswordReset(email) });
}

export function useUpdatePassword() {
  return useMutation({ mutationFn: (password: string) => authService.updatePassword(password) });
}

export function useSignOut() {
  return useMutation({ mutationFn: () => authService.signOut() });
}

export function useDeleteAccount() {
  return useMutation({ mutationFn: () => authService.deleteAccount() });
}
