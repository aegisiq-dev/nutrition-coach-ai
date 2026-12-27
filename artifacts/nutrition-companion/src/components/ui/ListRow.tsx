import { Feather } from "@expo/vector-icons";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { colors, fonts, spacing } from "@/theme";

import { AppText } from "./AppText";

type FeatherName = React.ComponentProps<typeof Feather>["name"];

interface ListRowProps {
  icon?: FeatherName;
  label: string;
  detail?: string;
  value?: string;
  right?: ReactNode;
  onPress?: () => void;
  destructive?: boolean;
  /** Draws a hairline above the row; set on every row but the first in a card. */
  divider?: boolean;
}

export function ListRow({ icon, label, detail, value, right, onPress, destructive, divider }: ListRowProps) {
  const content = (
    <>
      {icon ? <Feather name={icon} size={18} color={destructive ? colors.danger : colors.forest} /> : null}
      <View style={styles.text}>
        <AppText variant="bodyMedium" color={destructive ? "danger" : "text"}>
          {label}
        </AppText>
        {detail ? (
          <AppText variant="caption" color="textMuted">
            {detail}
          </AppText>
        ) : null}
      </View>
      {value ? (
        <AppText variant="label" color="textMuted" style={styles.value}>
          {value}
        </AppText>
      ) : null}
      {right}
      {onPress && !right ? <Feather name="chevron-right" size={18} color={colors.textSubtle} /> : null}
    </>
  );
  const rowStyle = [styles.row, divider && styles.divider];
  return onPress ? (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={value ? `${label}, ${value}` : label}
      style={({ pressed }) => [rowStyle, pressed && styles.pressed]}
    >
      {content}
    </Pressable>
  ) : (
    <View style={rowStyle}>{content}</View>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  divider: { borderTopWidth: 1, borderTopColor: colors.border },
  text: { flex: 1 },
  value: { fontFamily: fonts.body },
  pressed: { backgroundColor: colors.surfaceAlt },
});
