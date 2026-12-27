import { useState } from "react";
import { StyleSheet, TextInput, View } from "react-native";

import { IconButton } from "@/components/ui";
import { webNoOutline } from "@/components/ui/TextField";
import { colors, radius, shadows, spacing, typography } from "@/theme";

interface ConversationBarProps {
  placeholder?: string;
  onSubmit: (text: string) => void;
  /** Shows a camera button before the input when given. */
  onCamera?: () => void;
  autoFocus?: boolean;
}

/** The floating "talk to your assistant" input. */
export function ConversationBar({ placeholder = "Ask about your food or your day", onSubmit, onCamera, autoFocus }: ConversationBarProps) {
  const [text, setText] = useState("");
  const trimmed = text.trim();
  const send = () => {
    if (!trimmed) return;
    onSubmit(trimmed);
    setText("");
  };
  return (
    <View style={styles.bar}>
      {onCamera ? <IconButton icon="camera" label="Scan food" tone="mint" size={40} onPress={onCamera} /> : null}
      <TextInput
        value={text}
        onChangeText={setText}
        placeholder={placeholder}
        placeholderTextColor={colors.textSubtle}
        selectionColor={colors.forest}
        accessibilityLabel="Message to the coach"
        returnKeyType="send"
        blurOnSubmit={false}
        onSubmitEditing={send}
        autoFocus={autoFocus}
        style={[styles.input, webNoOutline]}
      />
      <IconButton icon="arrow-up" label="Send message" tone="primary" size={40} disabled={!trimmed} onPress={send} />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.sm,
    minHeight: 56,
    ...shadows.raised,
  },
  input: { flex: 1, minWidth: 0, ...typography.body, color: colors.text, paddingVertical: spacing.md, paddingHorizontal: spacing.xs },
});
