import { Feather } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";

import { AppText, PressableScale } from "@/components/ui";
import { colors, radius, shadows, spacing } from "@/theme";

type FeatherName = React.ComponentProps<typeof Feather>["name"];

export interface QuickAction {
  key: string;
  icon: FeatherName;
  title: string;
  detail: string;
  onPress: () => void;
}

/** Two-by-two grid of the things people do most. */
export function QuickActions({ actions }: { actions: QuickAction[] }) {
  return (
    <View style={styles.grid}>
      {actions.map((action) => (
        <View key={action.key} style={styles.cell}>
          <PressableScale
            onPress={action.onPress}
            accessibilityRole="button"
            accessibilityLabel={action.title}
            accessibilityHint={action.detail}
            style={styles.card}
          >
            <View style={styles.icon}>
              <Feather name={action.icon} size={18} color={colors.forest} />
            </View>
            <View>
              <AppText variant="bodyMedium">{action.title}</AppText>
              <AppText variant="caption" color="textMuted" numberOfLines={1}>
                {action.detail}
              </AppText>
            </View>
          </PressableScale>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", margin: -spacing.sm / 2 },
  cell: { width: "50%", padding: spacing.sm / 2 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
    minHeight: 104,
    justifyContent: "space-between",
    ...shadows.soft,
  },
  icon: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.mintSoft,
    alignItems: "center",
    justifyContent: "center",
  },
});
