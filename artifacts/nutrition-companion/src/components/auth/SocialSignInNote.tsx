import { StyleSheet, View } from "react-native";

import { AppText, Badge } from "@/components/ui";
import { spacing } from "@/theme";

/** Google and Apple sign-in are prepared in authService but not configured, so this only says so. */
export function SocialSignInNote() {
  return (
    <View style={styles.wrap}>
      <AppText variant="caption" color="textSubtle">
        Google and Apple sign-in
      </AppText>
      <Badge label="Coming soon" tone="muted" />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.sm },
});
