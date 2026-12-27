import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { spacing } from "@/theme";

import { AppText } from "./AppText";

interface SectionHeaderProps {
  title: string;
  right?: ReactNode;
  actionLabel?: string;
  onAction?: () => void;
}

export function SectionHeader({ title, right, actionLabel, onAction }: SectionHeaderProps) {
  return (
    <View style={styles.row}>
      <AppText variant="heading" accessibilityRole="header" style={styles.title}>
        {title}
      </AppText>
      {right}
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} hitSlop={12} accessibilityRole="button" accessibilityLabel={`${actionLabel}, ${title}`}>
          <AppText variant="label" color="forest">
            {actionLabel}
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", marginTop: spacing.sm, gap: spacing.sm },
  title: { flex: 1 },
});
