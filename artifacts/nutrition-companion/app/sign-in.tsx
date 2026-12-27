import { useRouter } from "expo-router";
import { useState } from "react";

import { AuthHeader, SocialSignInNote } from "@/components/auth";
import { Button, Notice, Screen, TextField } from "@/components/ui";
import { useSignIn } from "@/hooks/account";
import { isValidEmail } from "@/lib/profile";
import { errorMessage } from "@/services/errors";

export default function SignInScreen() {
  const router = useRouter();
  const signIn = useSignIn();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const emailError = isValidEmail(email) ? undefined : "Enter your email address";
  const passwordError = password ? undefined : "Enter your password";

  const submit = () => {
    setSubmitted(true);
    if (emailError || passwordError) return;
    signIn.mutate({ email, password });
  };

  return (
    <Screen>
      <AuthHeader title="Welcome back" subtitle="Sign in to pick up your nutrition plan where you left it." />
      {signIn.isError ? <Notice tone="danger" message={errorMessage(signIn.error)} /> : null}
      <TextField
        label="Email"
        icon="mail"
        value={email}
        onChangeText={setEmail}
        error={submitted ? emailError : undefined}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        autoCorrect={false}
        maxLength={255}
      />
      <TextField
        label="Password"
        icon="lock"
        value={password}
        onChangeText={setPassword}
        error={submitted ? passwordError : undefined}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="current-password"
        onSubmitEditing={submit}
        returnKeyType="go"
      />
      <Button label="Sign in" onPress={submit} loading={signIn.isPending} />
      <Button label="Forgot your password?" variant="ghost" onPress={() => router.push("/forgot-password")} />
      <SocialSignInNote />
      <Button label="Create an account" variant="secondary" onPress={() => router.push("/sign-up")} />
    </Screen>
  );
}
