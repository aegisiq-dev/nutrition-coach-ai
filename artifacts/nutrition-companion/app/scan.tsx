import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";

import { AppText, Badge, Button, Screen, StackHeader } from "@/components/ui";
import { colors, radius, spacing } from "@/theme";

/**
 * Where food scanning will live. The camera and recognition are not built, so
 * this screen says so and offers the way that does work, instead of showing a
 * fake viewfinder result.
 */
export default function ScanScreen() {
  const router = useRouter();
  return (
    <Screen header={<StackHeader title="Scan food" />}>
      <View style={styles.frame} accessible accessibilityLabel="Camera preview placeholder">
        <View style={[styles.corner, styles.topLeft]} />
        <View style={[styles.corner, styles.topRight]} />
        <View style={[styles.corner, styles.bottomLeft]} />
        <View style={[styles.corner, styles.bottomRight]} />
        <Feather name="camera" size={40} color={colors.onPrimaryMuted} />
        <AppText color="onPrimaryMuted" style={styles.center}>
          The camera isn't connected yet
        </AppText>
      </View>

      <Badge label="Coming soon" tone="muted" />
      <AppText variant="title">Point, snap, review</AppText>
      <AppText color="textMuted">
        You'll be able to photograph a plate, see which dishes were recognised with their portions, and correct
        anything before it's saved to your diary.
      </AppText>

      <Button label="Search food instead" icon="search" onPress={() => router.replace({ pathname: "/log-meal", params: { focus: "search" } })} />
    </Screen>
  );
}

const CORNER = 28;

const styles = StyleSheet.create({
  frame: {
    aspectRatio: 1,
    borderRadius: radius.xl,
    backgroundColor: colors.forestDeep,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
  },
  center: { textAlign: "center" },
  corner: { position: "absolute", width: CORNER, height: CORNER, borderColor: colors.mintAccent },
  topLeft: { top: spacing.xl, left: spacing.xl, borderTopWidth: 3, borderLeftWidth: 3, borderTopLeftRadius: radius.sm },
  topRight: { top: spacing.xl, right: spacing.xl, borderTopWidth: 3, borderRightWidth: 3, borderTopRightRadius: radius.sm },
  bottomLeft: { bottom: spacing.xl, left: spacing.xl, borderBottomWidth: 3, borderLeftWidth: 3, borderBottomLeftRadius: radius.sm },
  bottomRight: { bottom: spacing.xl, right: spacing.xl, borderBottomWidth: 3, borderRightWidth: 3, borderBottomRightRadius: radius.sm },
});
