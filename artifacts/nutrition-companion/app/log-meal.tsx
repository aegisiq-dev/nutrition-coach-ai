import { Feather } from "@expo/vector-icons";
import { ScrollView, StyleSheet, View } from "react-native";

import { AppText, Badge, Card } from "@/components/ui";
import { colors, radius, spacing } from "@/theme";

type FeatherName = React.ComponentProps<typeof Feather>["name"];

const methods: { icon: FeatherName; title: string; body: string }[] = [
  { icon: "edit-3", title: "Describe it", body: "Type what you ate, like “2 rotis with chicken karahi”." },
  { icon: "camera", title: "Take a photo", body: "Snap your plate and let the assistant recognise the dishes." },
  { icon: "mic", title: "Say it", body: "Speak your meal in English or Urdu and review before saving." },
];

/**
 * Entry point for meal logging. The three methods are laid out but not wired:
 * each needs the AI server, so nothing here pretends to save a meal yet.
 */
export default function LogMealScreen() {
  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <AppText color="textMuted">
        Meal logging is the next step. These are the three ways you'll be able to add a meal.
      </AppText>
      {methods.map((method) => (
        <Card key={method.title} style={styles.card}>
          <View style={styles.icon}>
            <Feather name={method.icon} size={20} color={colors.forest} />
          </View>
          <View style={styles.text}>
            <AppText variant="heading">{method.title}</AppText>
            <AppText variant="label" color="textMuted" style={styles.body}>
              {method.body}
            </AppText>
            <Badge label="Coming soon" tone="muted" />
          </View>
        </Card>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.xl, gap: spacing.lg },
  card: { flexDirection: "row", gap: spacing.lg },
  icon: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.mintSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  text: { flex: 1, gap: spacing.sm },
  body: { fontFamily: "Inter_400Regular" },
});
