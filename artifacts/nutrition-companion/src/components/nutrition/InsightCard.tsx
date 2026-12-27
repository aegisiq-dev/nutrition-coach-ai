import { Feather } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";

import { AppText, Card } from "@/components/ui";
import type { Insight, InsightTone } from "@/models";
import { colors, radius, spacing } from "@/theme";

type FeatherName = React.ComponentProps<typeof Feather>["name"];

const toneMeta: Record<InsightTone, { icon: FeatherName; bg: string; fg: string }> = {
  positive: { icon: "trending-up", bg: colors.mint, fg: colors.forest },
  neutral: { icon: "clock", bg: colors.surfaceAlt, fg: colors.textMuted },
  attention: { icon: "alert-circle", bg: colors.warningSoft, fg: colors.warning },
};

export function InsightCard({ insight }: { insight: Insight }) {
  const meta = toneMeta[insight.tone];
  return (
    <Card style={styles.card}>
      <View style={[styles.icon, { backgroundColor: meta.bg }]}>
        <Feather name={meta.icon} size={18} color={meta.fg} />
      </View>
      <View style={styles.text}>
        <AppText variant="bodyMedium">{insight.title}</AppText>
        <AppText variant="label" color="textMuted" style={styles.body}>
          {insight.body}
        </AppText>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: "row", gap: spacing.md, padding: spacing.lg },
  icon: { width: 40, height: 40, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  text: { flex: 1 },
  body: { marginTop: 2, fontFamily: "Inter_400Regular" },
});
