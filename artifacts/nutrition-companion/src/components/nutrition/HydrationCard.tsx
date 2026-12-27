import { Feather } from "@expo/vector-icons";
import { Pressable, StyleSheet, View } from "react-native";

import { AppText, Card } from "@/components/ui";
import { colors, radius, spacing } from "@/theme";

interface HydrationCardProps {
  glasses: number;
  goal: number;
  onChange: (glasses: number) => void;
}

export function HydrationCard({ glasses, goal, onChange }: HydrationCardProps) {
  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <AppText variant="heading" style={styles.flex}>
          Water
        </AppText>
        <AppText variant="label" color="textMuted">
          {glasses} of {goal} glasses
        </AppText>
      </View>
      <View style={styles.glasses}>
        {Array.from({ length: goal }, (_, i) => {
          const filled = i < glasses;
          return (
            <Pressable
              key={i}
              onPress={() => onChange(filled && i === glasses - 1 ? i : i + 1)}
              hitSlop={{ top: 4, bottom: 4, left: 2, right: 2 }}
              accessibilityRole="button"
              accessibilityLabel={`Set water to ${i + 1} glasses`}
              accessibilityState={{ selected: filled }}
              style={[styles.glass, filled && styles.glassFilled]}
            >
              <Feather name="droplet" size={16} color={filled ? colors.onPrimary : colors.water} />
            </Pressable>
          );
        })}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  header: { flexDirection: "row", alignItems: "center" },
  flex: { flex: 1 },
  glasses: { flexDirection: "row", justifyContent: "space-between" },
  glass: {
    width: 34,
    height: 40,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceAlt,
    alignItems: "center",
    justifyContent: "center",
  },
  glassFilled: { backgroundColor: colors.water },
});
