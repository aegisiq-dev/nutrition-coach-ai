import { useRouter } from "expo-router";
import { useEffect, useState } from "react";

import { AuthHeader } from "@/components/auth";
import { Button, LoadingState, Notice, Screen, TextField } from "@/components/ui";
import { useUpdatePassword } from "@/hooks/account";
import { passwordProblem } from "@/lib/profile";
import { errorMessage } from "@/services/errors";
import { useAuthStore } from "@/store/useAuthStore";

/** Opened from the emailed reset link, which signs the person in just long enough to set a new password. */
export default function ResetPasswordScreen() {
  const router = useRouter();
  const status = useAuthStore((s) => s.status);
  const update = useUpdatePassword();
  const setRecovering = useAuthStore((s) => s.setRecovering);

  // The reset is over once the password is saved or the person signs out.
  useEffect(() => {
    if (update.isSuccess || status === "signedOut") setRecovering(false);
  }, [update.isSuccess, status, setRecovering]);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const passwordError = passwordProblem(password);
  const confirmError = confirm === password ? undefined : "The passwords don't match";

  const submit = () => {
    setSubmitted(true);
    if (passwordError || confirmError) return;
    update.mutate(password);
  };

  if (status === "loading") {
    return (
      <Screen>
        <LoadingState label="Checking your link…" />
      </Screen>
    );
  }

  if (update.isSuccess) {
    return (
      <Screen>
        <AuthHeader icon="check" title="Password changed" subtitle="Use your new password the next time you sign in." />
        <Button label="Continue" onPress={() => router.replace("/")} />
      </Screen>
    );
  }

  if (status === "signedOut") {
    return (
      <Screen>
        <AuthHeader icon="key" title="This link has expired" subtitle="Reset links work once and for a limited time. Ask for a new one to continue." />
        <Button label="Send a new link" onPress={() => router.replace("/forgot-password")} />
        <Button label="Back to sign in" variant="ghost" onPress={() => router.replace("/sign-in")} />
      </Screen>
    );
  }

  return (
    <Screen>
      <AuthHeader icon="key" title="Choose a new password" subtitle="Pick something you don't use anywhere else." />
      {update.isError ? <Notice tone="danger" message={errorMessage(update.error)} /> : null}
      <TextField
        label="New password"
        icon="lock"
        value={password}
        onChangeText={setPassword}
        error={submitted ? passwordError : undefined}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
      />
      <TextField
        label="Confirm new password"
        icon="lock"
        value={confirm}
        onChangeText={setConfirm}
        error={submitted ? confirmError : undefined}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        onSubmitEditing={submit}
        returnKeyType="go"
      />
      <Button label="Save new password" onPress={submit} loading={update.isPending} />
    </Screen>
  );
}
