import { Feather } from "@expo/vector-icons";
import { forwardRef } from "react";
import { StyleSheet, TextInput, View, type TextInputProps } from "react-native";

import { colors, radius, spacing, typography } from "@/theme";

import { AppText } from "./AppText";

type FeatherName = React.ComponentProps<typeof Feather>["name"];

interface TextFieldProps extends TextInputProps {
  label?: string;
  icon?: FeatherName;
  /** Unit shown after the value, e.g. "cm". */
  suffix?: string;
  error?: string;
}

export const TextField = forwardRef<TextInput, TextFieldProps>(function TextField(
  { label, icon, suffix, error, style, ...rest },
  ref,
) {
  return (
    <View style={styles.wrap}>
      {label ? (
        <AppText variant="label" color="textMuted">
          {label}
        </AppText>
      ) : null}
      <View style={[styles.field, error ? styles.fieldError : null]}>
        {icon ? <Feather name={icon} size={18} color={colors.textMuted} /> : null}
        <TextInput
          ref={ref}
          accessibilityLabel={label ?? rest.placeholder}
          placeholderTextColor={colors.textSubtle}
          selectionColor={colors.forest}
          {...rest}
          style={[styles.input, style]}
        />
        {suffix ? (
          <AppText variant="label" color="textMuted">
            {suffix}
          </AppText>
        ) : null}
      </View>
      {error ? (
        <AppText variant="caption" color="danger">
          {error}
        </AppText>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs + 2 },
  field: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  fieldError: { borderColor: colors.danger },
  input: { flex: 1, ...typography.body, color: colors.text, paddingVertical: spacing.md, minWidth: 0 },
});
