import { Feather } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";

import type { MealType } from "@/models";
import { colors, radius } from "@/theme";

type FeatherName = React.ComponentProps<typeof Feather>["name"];

const icons: Record<MealType, FeatherName> = {
  breakfast: "sunrise",
  lunch: "sun",
  dinner: "moon",
  snack: "coffee",
};

export function MealTypeIcon({ type }: { type: MealType }) {
  return (
    <View style={styles.wrap}>
      <Feather name={icons[type]} size={18} color={colors.forest} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.mintSoft,
    alignItems: "center",
    justifyContent: "center",
  },
});
