import { StyleSheet, View } from "react-native";

import { colors, fonts, radius } from "@/theme";

import { AppText } from "./AppText";

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase() || "?";
}

export function Avatar({ name, size = 44 }: { name: string; size?: number }) {
  return (
    <View style={[styles.base, { width: size, height: size }]}>
      <AppText color="forest" style={{ fontFamily: fonts.bodySemiBold, fontSize: size * 0.36, lineHeight: size * 0.5 }}>
        {initialsOf(name)}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: radius.pill, backgroundColor: colors.mint, alignItems: "center", justifyContent: "center" },
});
