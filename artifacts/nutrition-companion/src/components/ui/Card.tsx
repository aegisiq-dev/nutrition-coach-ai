import { StyleSheet, View, type ViewProps } from "react-native";

import { colors, radius, shadows, spacing } from "@/theme";

interface CardProps extends ViewProps {
  tone?: "surface" | "mint" | "muted";
  padded?: boolean;
}

export function Card({ tone = "surface", padded = true, style, ...rest }: CardProps) {
  return (
    <View
      {...rest}
      style={[styles.base, styles[tone], tone === "surface" && shadows.soft, padded && styles.padded, style]}
    />
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: radius.lg },
  padded: { padding: spacing.xl },
  surface: { backgroundColor: colors.surface },
  mint: { backgroundColor: colors.mintSoft },
  muted: { backgroundColor: colors.surfaceAlt },
});
