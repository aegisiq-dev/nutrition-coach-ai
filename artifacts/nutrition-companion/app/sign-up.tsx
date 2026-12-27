import { useRouter } from "expo-router";
import { useState } from "react";

import { AuthHeader, SocialSignInNote } from "@/components/auth";
import { Button, Notice, Screen, StackHeader, TextField } from "@/components/ui";
import { useSignUp } from "@/hooks/account";
import { isValidEmail, passwordProblem } from "@/lib/profile";
import { errorMessage } from "@/services/errors";

export default function SignUpScreen() {
  const router = useRouter();
  const signUp = useSignUp();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const emailError = isValidEmail(email) ? undefined : "Enter a valid email address";
  const passwordError = passwordProblem(password);
  const confirmError = confirm === password ? undefined : "The passwords don't match";

  const submit = () => {
    setSubmitted(true);
    if (emailError || passwordError || confirmError) return;
    signUp.mutate({ email, password });
  };

  if (signUp.data?.needsConfirmation) {
    return (
      <Screen header={<StackHeader title="" />}>
        <AuthHeader
          icon="mail"
          title="Check your email"
          subtitle={`We sent a confirmation link to ${email.trim().toLowerCase()}. Open it, then come back and sign in.`}
        />
        <Notice message="The link can take a minute to arrive. Check your spam folder too." />
        <Button label="Back to sign in" onPress={() => router.replace("/sign-in")} />
      </Screen>
    );
  }

  return (
    <Screen header={<StackHeader title="" />}>
      <AuthHeader title="Create your account" subtitle="Your profile and goals are saved to your account, so they follow you to any phone." />
      {signUp.isError ? <Notice tone="danger" message={errorMessage(signUp.error)} /> : null}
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
        autoComplete="new-password"
      />
      <TextField
        label="Confirm password"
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
      <Button label="Create account" onPress={submit} loading={signUp.isPending} />
      <SocialSignInNote />
    </Screen>
  );
}
