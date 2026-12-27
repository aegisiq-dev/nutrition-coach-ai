import { useRouter } from "expo-router";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, spacing } from "@/theme";

import { AppText } from "./AppText";
import { IconButton } from "./IconButton";

interface StackHeaderProps {
  title: string;
  right?: ReactNode;
}

/** Header for screens pushed on top of the tabs: back button, title, optional action. */
export function StackHeader({ title, right }: StackHeaderProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const goBack = () => (router.canGoBack() ? router.back() : router.replace("/"));
  return (
    <View style={[styles.wrap, { paddingTop: insets.top + spacing.sm }]}>
      <IconButton icon="arrow-left" label="Go back" onPress={goBack} />
      <AppText variant="heading" accessibilityRole="header" style={styles.title} numberOfLines={1}>
        {title}
      </AppText>
      <View style={styles.right}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
    backgroundColor: colors.background,
  },
  title: { flex: 1 },
  right: { minWidth: 44, alignItems: "flex-end" },
});
