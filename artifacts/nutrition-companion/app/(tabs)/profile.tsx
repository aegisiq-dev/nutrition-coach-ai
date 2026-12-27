import { Feather } from "@expo/vector-icons";
import Constants from "expo-constants";
import { StyleSheet, View } from "react-native";

import { AppText, Badge, Card, Chip, Screen, SectionHeader } from "@/components/ui";
import {
  DIET_LABELS,
  GOAL_LABELS,
  type DietaryPreference,
  type Goal,
  type WeightUnit,
} from "@/models";
import { aiCapabilities } from "@/services/aiService";
import { isSupabaseConfigured } from "@/services/config";
import { usePreferencesStore } from "@/store/usePreferencesStore";
import { colors, radius, spacing } from "@/theme";

const goals = Object.keys(GOAL_LABELS) as Goal[];
const diets = Object.keys(DIET_LABELS) as DietaryPreference[];
const units: WeightUnit[] = ["kg", "lb"];

export default function ProfileScreen() {
  const prefs = usePreferencesStore();

  return (
    <Screen title="Profile" subtitle="Your details and preferences.">
      <Card style={styles.account}>
        <View style={styles.avatar}>
          <Feather name="user" size={24} color={colors.forest} />
        </View>
        <View style={styles.flex}>
          <AppText variant="heading">Guest</AppText>
          <AppText variant="label" color="textMuted" style={styles.regular}>
            Sign-in isn't available yet. Your choices below last until you close the app.
          </AppText>
        </View>
      </Card>

      <SectionHeader title="Goal" />
      <View style={styles.chips}>
        {goals.map((goal) => (
          <Chip key={goal} label={GOAL_LABELS[goal]} selected={prefs.goal === goal} onPress={() => prefs.setGoal(goal)} />
        ))}
      </View>

      <SectionHeader title="Dietary preference" />
      <View style={styles.chips}>
        {diets.map((diet) => (
          <Chip
            key={diet}
            label={DIET_LABELS[diet]}
            selected={prefs.dietaryPreference === diet}
            onPress={() => prefs.setDietaryPreference(diet)}
          />
        ))}
      </View>

      <SectionHeader title="Weight unit" />
      <View style={styles.chips}>
        {units.map((unit) => (
          <Chip key={unit} label={unit} selected={prefs.weightUnit === unit} onPress={() => prefs.setWeightUnit(unit)} />
        ))}
      </View>

      <SectionHeader title="Connections" />
      <Card padded={false}>
        <ConnectionRow icon="cloud" label="Account and sync" connected={isSupabaseConfigured} />
        <View style={styles.divider} />
        <ConnectionRow icon="cpu" label="AI assistant" connected={aiCapabilities.serverConfigured} />
      </Card>

      <AppText variant="caption" color="textSubtle" style={styles.version}>
        AI Nutrition Companion · version {Constants.expoConfig?.version ?? "1.0.0"}
      </AppText>
    </Screen>
  );
}

function ConnectionRow({
  icon,
  label,
  connected,
}: {
  icon: React.ComponentProps<typeof Feather>["name"];
  label: string;
  connected: boolean;
}) {
  return (
    <View style={styles.row}>
      <Feather name={icon} size={18} color={colors.forest} />
      <AppText variant="bodyMedium" style={styles.flex}>
        {label}
      </AppText>
      <Badge label={connected ? "Configured" : "Not connected"} tone={connected ? "mint" : "muted"} />
    </View>
  );
}

const styles = StyleSheet.create({
  account: { flexDirection: "row", alignItems: "center", gap: spacing.lg },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: radius.pill,
    backgroundColor: colors.mint,
    alignItems: "center",
    justifyContent: "center",
  },
  flex: { flex: 1 },
  regular: { fontFamily: "Inter_400Regular" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.lg },
  divider: { height: 1, backgroundColor: colors.border },
  version: { textAlign: "center", marginTop: spacing.lg },
});
