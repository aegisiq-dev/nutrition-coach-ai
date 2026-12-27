import { useState } from "react";

import { AuthHeader } from "@/components/auth";
import { Button, Notice, Screen, StackHeader, TextField } from "@/components/ui";
import { useSendPasswordReset } from "@/hooks/account";
import { isValidEmail } from "@/lib/profile";
import { errorMessage } from "@/services/errors";

export default function ForgotPasswordScreen() {
  const reset = useSendPasswordReset();
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const emailError = isValidEmail(email) ? undefined : "Enter a valid email address";

  const submit = () => {
    setSubmitted(true);
    if (!emailError) reset.mutate(email);
  };

  return (
    <Screen header={<StackHeader title="" />}>
      <AuthHeader icon="key" title="Reset your password" subtitle="Enter your email and we'll send you a link to choose a new password." />
      {reset.isError ? <Notice tone="danger" message={errorMessage(reset.error)} /> : null}
      {reset.isSuccess ? (
        <Notice tone="success" message="If an account uses that email, a reset link is on its way. Open it on this device." />
      ) : null}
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
        onSubmitEditing={submit}
        returnKeyType="send"
      />
      <Button label={reset.isSuccess ? "Send again" : "Send reset link"} onPress={submit} loading={reset.isPending} />
    </Screen>
  );
}
