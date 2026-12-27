import type { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, spacing } from "@/theme";

import { AppText } from "./AppText";

interface ScreenProps {
  title?: string;
  subtitle?: string;
  headerRight?: ReactNode;
  /** Rendered above the scroll view, e.g. a StackHeader. Turns off the top safe-area padding. */
  header?: ReactNode;
  /** Pinned above the bottom edge and lifted by the keyboard. */
  footer?: ReactNode;
  /** Height to keep clear at the end of the scroll content for the footer. */
  footerSpace?: number;
  children: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
}

/** Page shell: safe areas, optional title row, pull to refresh, keyboard-aware footer. */
export function Screen({
  title,
  subtitle,
  headerRight,
  header,
  footer,
  footerSpace = 96,
  children,
  refreshing,
  onRefresh,
}: ScreenProps) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      {header}
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[
          styles.content,
          { paddingTop: header ? spacing.sm : insets.top + spacing.lg },
          { paddingBottom: footer ? footerSpace : spacing.xxxl },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={
          onRefresh ? (
            <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.forest} />
          ) : undefined
        }
      >
        {title ? (
          <View style={styles.header}>
            <View style={styles.flex}>
              <AppText variant="display" accessibilityRole="header">
                {title}
              </AppText>
              {subtitle ? (
                <AppText color="textMuted" style={styles.subtitle}>
                  {subtitle}
                </AppText>
              ) : null}
            </View>
            {headerRight}
          </View>
        ) : null}
        {children}
      </ScrollView>
      {footer ? (
        <View pointerEvents="box-none" style={styles.footer}>
          {footer}
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: { paddingHorizontal: spacing.xl, gap: spacing.lg },
  header: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md },
  subtitle: { marginTop: spacing.xs },
  footer: { position: "absolute", left: spacing.lg, right: spacing.lg, bottom: spacing.md },
});
