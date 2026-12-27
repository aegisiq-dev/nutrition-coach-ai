import { useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ConversationBar } from "@/components/nutrition";
import { AppText, Badge, Chip, FadeIn, IconButton, StackHeader } from "@/components/ui";
import { useDaySummary, useWeekPlan } from "@/hooks/queries";
import { COACH_SUGGESTIONS, demoCoachReply } from "@/lib/coach";
import { toDateKey } from "@/lib/date";
import { useCoachStore } from "@/store/useCoachStore";
import { colors, radius, spacing } from "@/theme";

/**
 * The coach conversation. No AI is called: replies come from `demoCoachReply`,
 * which reads the diary and plan, and every reply is labelled as a demo.
 */
export default function CoachScreen() {
  const insets = useSafeAreaInsets();
  const { q } = useLocalSearchParams<{ q?: string }>();
  const dateKey = useMemo(() => toDateKey(new Date()), []);
  const day = useDaySummary(dateKey);
  const plan = useWeekPlan();
  const messages = useCoachStore((s) => s.messages);
  const add = useCoachStore((s) => s.add);
  const clear = useCoachStore((s) => s.clear);
  const scroll = useRef<ScrollView>(null);
  const askedInitial = useRef(false);
  /** Questions shown in the conversation that are still waiting for the diary and plan to load. */
  const [waiting, setWaiting] = useState<string[]>([]);

  const { summary } = day;
  const todaysPlan = plan.data?.data.find((d) => d.date === dateKey);
  const ready = (summary !== undefined || day.isError) && !plan.isPending;

  const ask = useCallback(
    (question: string) => {
      add("user", question);
      setWaiting((current) => [...current, question]);
    },
    [add],
  );

  // Answer once the diary and plan are in, so a reply never rests on half-loaded data.
  useEffect(() => {
    if (!ready || waiting.length === 0) return;
    for (const question of waiting) {
      add(
        "coach",
        summary
          ? demoCoachReply(question, { summary, todaysPlan })
          : "I couldn't read your diary just now. Please try again in a moment.",
      );
    }
    setWaiting([]);
  }, [ready, waiting, summary, todaysPlan, add]);

  // A question typed on Home arrives as a parameter; ask it once.
  useEffect(() => {
    if (q && !askedInitial.current) {
      askedInitial.current = true;
      ask(q);
    }
  }, [q, ask]);

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <StackHeader
        title="AI coach"
        right={messages.length ? <IconButton icon="rotate-ccw" label="Clear conversation" size={40} onPress={clear} /> : null}
      />
      <ScrollView
        ref={scroll}
        style={styles.flex}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}
      >
        <View style={styles.notice}>
          <Badge label="Demo" tone="warning" icon="info" />
          <AppText variant="label" color="textMuted" style={styles.flex}>
            The AI coach isn't connected yet. Replies here are worked out from the diary and plan on this phone.
          </AppText>
        </View>

        {messages.length === 0 ? (
          <View style={styles.intro}>
            <AppText variant="title">What would you like to know?</AppText>
            <AppText color="textMuted">Try one of these, or type your own question below.</AppText>
            <View style={styles.suggestions}>
              {COACH_SUGGESTIONS.map((suggestion) => (
                <Chip key={suggestion} label={suggestion} onPress={() => ask(suggestion)} />
              ))}
            </View>
          </View>
        ) : (
          messages.map((message) => (
            <FadeIn key={message.id} style={message.role === "user" ? styles.userRow : styles.coachRow}>
              <View style={[styles.bubble, message.role === "user" ? styles.userBubble : styles.coachBubble]}>
                <AppText color={message.role === "user" ? "onPrimary" : "text"}>{message.text}</AppText>
              </View>
              {message.role === "coach" ? (
                <AppText variant="caption" color="textSubtle">
                  Demo reply · not AI
                </AppText>
              ) : null}
            </FadeIn>
          ))
        )}
      </ScrollView>

      <View style={[styles.inputWrap, { paddingBottom: insets.bottom + spacing.md }]}>
        <ConversationBar placeholder="Ask the coach" onSubmit={ask} autoFocus={!q} />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: { padding: spacing.xl, gap: spacing.md },
  notice: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  intro: { gap: spacing.sm, marginTop: spacing.lg },
  suggestions: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginTop: spacing.sm },
  userRow: { alignItems: "flex-end" },
  coachRow: { alignItems: "flex-start", gap: spacing.xs },
  bubble: { maxWidth: "86%", paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderRadius: radius.lg },
  userBubble: { backgroundColor: colors.forest, borderBottomRightRadius: radius.sm / 2 },
  coachBubble: { backgroundColor: colors.surface, borderBottomLeftRadius: radius.sm / 2 },
  inputWrap: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
});
