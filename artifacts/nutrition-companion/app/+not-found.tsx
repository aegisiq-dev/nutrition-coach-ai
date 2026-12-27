import { Link, Stack } from "expo-router";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui";
import { colors, spacing } from "@/theme";

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: "Not found" }} />
      <View style={styles.container}>
        <AppText variant="title">This screen doesn't exist</AppText>
        <Link href="/" style={styles.link}>
          <AppText variant="bodyMedium" color="forest">
            Go to Home
          </AppText>
        </Link>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.lg,
    padding: spacing.xl,
    backgroundColor: colors.background,
  },
  link: { padding: spacing.sm },
});
