import { Feather } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui";
import { colors, radius, spacing } from "@/theme";

type FeatherName = React.ComponentProps<typeof Feather>["name"];

export function AuthHeader({ icon = "feather", title, subtitle }: { icon?: FeatherName; title: string; subtitle: string }) {
  return (
    <View style={styles.wrap}>
      <View style={styles.mark}>
        <Feather name={icon} size={24} color={colors.forest} />
      </View>
      <AppText variant="display" accessibilityRole="header">
        {title}
      </AppText>
      <AppText color="textMuted">{subtitle}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm, marginTop: spacing.xl, marginBottom: spacing.sm },
  mark: {
    width: 52,
    height: 52,
    borderRadius: radius.pill,
    backgroundColor: colors.mint,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
  },
});
