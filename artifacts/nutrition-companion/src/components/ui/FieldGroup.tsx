import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { spacing } from "@/theme";

import { AppText } from "./AppText";

interface FieldGroupProps {
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}

/** A labelled question whose answer is a set of chips or several inputs. */
export function FieldGroup({ label, hint, error, children }: FieldGroupProps) {
  return (
    <View style={styles.wrap} accessibilityLabel={label}>
      <AppText variant="label" color="textMuted">
        {label}
      </AppText>
      {children}
      {error ? (
        <AppText variant="caption" color="danger">
          {error}
        </AppText>
      ) : hint ? (
        <AppText variant="caption" color="textSubtle">
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({ wrap: { gap: spacing.sm } });
