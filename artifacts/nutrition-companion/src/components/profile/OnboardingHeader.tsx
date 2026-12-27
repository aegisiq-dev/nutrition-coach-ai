import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText, Button, IconButton, ProgressBar } from "@/components/ui";
import { colors, spacing } from "@/theme";

interface OnboardingHeaderProps {
  step: number;
  total: number;
  onBack?: () => void;
  onSignOut: () => void;
}

export function OnboardingHeader({ step, total, onBack, onSignOut }: OnboardingHeaderProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.wrap, { paddingTop: insets.top + spacing.sm }]}>
      <View style={styles.row}>
        <View style={styles.side}>
          {onBack ? <IconButton icon="arrow-left" label="Previous step" onPress={onBack} /> : null}
        </View>
        <AppText variant="label" color="textMuted" style={styles.count}>
          Step {step + 1} of {total}
        </AppText>
        <Button label="Sign out" variant="ghost" size="sm" onPress={onSignOut} />
      </View>
      <ProgressBar progress={(step + 1) / total} height={6} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: spacing.xl, paddingBottom: spacing.md, gap: spacing.sm, backgroundColor: colors.background },
  row: { flexDirection: "row", alignItems: "center" },
  side: { width: 88, minHeight: 44, justifyContent: "center" },
  count: { flex: 1, textAlign: "center" },
});
