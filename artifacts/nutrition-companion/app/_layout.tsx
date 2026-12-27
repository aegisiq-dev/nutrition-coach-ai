import { Fraunces_400Regular, Fraunces_600SemiBold } from "@expo-google-fonts/fraunces";
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from "@expo-google-fonts/inter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useFonts } from "expo-font";
import { Stack, usePathname, useRouter } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { Button, ErrorState, LoadingState } from "@/components/ui";
import { useAccount, useAuthListener, useSignOut } from "@/hooks/account";
import { isSupabaseConfigured } from "@/services/config";
import { errorMessage } from "@/services/errors";
import { useAuthStore } from "@/store/useAuthStore";
import { colors, spacing } from "@/theme";

export { ErrorBoundary } from "expo-router";

SplashScreen.preventAutoHideAsync().catch(() => {});

const centered = { flex: 1, justifyContent: "center", backgroundColor: colors.background, padding: spacing.xl } as const;

/**
 * Chooses which screens exist from the real session and saved profile:
 * signed out → sign-in screens, signed in without a finished profile →
 * onboarding, otherwise the app. Nothing behind sign-in renders without a session.
 */
function RootNavigator() {
  useAuthListener();
  const status = useAuthStore((s) => s.status);
  const account = useAccount();
  const signOut = useSignOut();
  const signedIn = status === "signedIn";
  const recovering = useAuthStore((s) => s.recovering);
  const router = useRouter();
  const pathname = usePathname();
  const stackShown = isSupabaseConfigured && status !== "loading" && (!signedIn || !!account.data);

  // A reset link signs the person in; once the screens are back, take them to choose the new password.
  useEffect(() => {
    if (recovering && signedIn && stackShown && pathname !== "/reset-password") router.replace("/reset-password");
  }, [recovering, signedIn, stackShown, pathname, router]);

  if (!isSupabaseConfigured) {
    return (
      <View style={centered}>
        <ErrorState
          title="The app isn't connected"
          message="Accounts need the backend address and public key (EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY). See the README."
        />
      </View>
    );
  }
  if (status === "loading" || (signedIn && account.isPending)) {
    return (
      <View style={centered}>
        <LoadingState />
      </View>
    );
  }
  if (signedIn && !account.data) {
    return (
      <View style={centered}>
        <ErrorState title="Your profile couldn't be loaded" message={errorMessage(account.error)} onRetry={() => account.refetch()} />
        <Button label="Sign out" variant="ghost" onPress={() => signOut.mutate()} />
      </View>
    );
  }
  const onboarded = signedIn && account.data?.onboardingComplete === true;

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="sign-in" />
        <Stack.Screen name="sign-up" />
        <Stack.Screen name="forgot-password" />
      </Stack.Protected>
      <Stack.Protected guard={signedIn && !onboarded}>
        <Stack.Screen name="onboarding" />
      </Stack.Protected>
      <Stack.Protected guard={onboarded}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="log-meal" options={{ presentation: "modal" }} />
        <Stack.Screen name="meal/[id]" />
        <Stack.Screen name="scan" options={{ presentation: "modal" }} />
        <Stack.Screen name="coach" />
        <Stack.Screen name="edit-profile" />
      </Stack.Protected>
      <Stack.Screen name="reset-password" />
    </Stack>
  );
}

export default function RootLayout() {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { staleTime: 60_000, retry: 1 } } }),
  );
  const [fontsLoaded, fontError] = useFonts({
    Fraunces_400Regular,
    Fraunces_600SemiBold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
  });
  const ready = fontsLoaded || fontError !== null;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  if (!ready) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.background }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <StatusBar style="dark" />
          <RootNavigator />
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
