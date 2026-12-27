import { Modal, Pressable, StyleSheet, View } from "react-native";

import { colors, radius, shadows, spacing } from "@/theme";

import { AppText } from "./AppText";
import { Button } from "./Button";

interface DialogProps {
  visible: boolean;
  title: string;
  message?: string;
  confirmLabel?: string;
  /** Styles the confirm button as destructive. */
  destructive?: boolean;
  /** Omit for an information-only dialog with a single button. */
  onConfirm?: () => void;
  onClose: () => void;
}

/** Centred confirmation or notice. Used instead of Alert so it looks the same on every platform. */
export function Dialog({ visible, title, message, confirmLabel = "OK", destructive, onConfirm, onClose }: DialogProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close dialog">
        <Pressable style={styles.card} onPress={() => {}} accessibilityRole="alert">
          <AppText variant="title">{title}</AppText>
          {message ? <AppText color="textMuted">{message}</AppText> : null}
          <View style={styles.actions}>
            {onConfirm ? (
              <>
                <View style={styles.action}>
                  <Button label="Cancel" variant="secondary" onPress={onClose} />
                </View>
                <View style={styles.action}>
                  <Button label={confirmLabel} variant={destructive ? "danger" : "primary"} onPress={onConfirm} />
                </View>
              </>
            ) : (
              <View style={styles.action}>
                <Button label={confirmLabel} onPress={onClose} />
              </View>
            )}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.scrim,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.xl,
  },
  card: {
    width: "100%",
    maxWidth: 400,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.xxl,
    gap: spacing.md,
    ...shadows.raised,
  },
  actions: { flexDirection: "row", gap: spacing.md, marginTop: spacing.md },
  action: { flex: 1 },
});
