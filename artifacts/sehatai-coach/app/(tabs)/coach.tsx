import React, { useState, useRef, useCallback } from "react";
import {
  View, Text, FlatList, TextInput, TouchableOpacity,
  StyleSheet, ActivityIndicator, KeyboardAvoidingView, Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useChatWithCoach, useGetCoachHistory, getGetCoachHistoryQueryKey } from "@workspace/api-client-react";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

interface Message {
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

const QUICK_PROMPTS = [
  "What should I eat for breakfast?",
  "Is biryani healthy?",
  "How many rotis should I eat?",
  "Best protein foods in Pakistani cuisine?",
  "Healthy iftar options?",
];

export default function CoachScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const listRef = useRef<FlatList>(null);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const { data: historyData } = useGetCoachHistory(
    { limit: 20 },
    {
      query: {
        queryKey: getGetCoachHistoryQueryKey({ limit: 20 }),
        onSuccess: (data: any) => {
          if (data?.messages?.length && messages.length === 0) {
            setMessages(data.messages);
          }
        },
      } as any,
    }
  );

  const { mutateAsync: sendMessage, isPending: sending } = useChatWithCoach();

  const handleSend = useCallback(async (text?: string) => {
    const msg = text ?? input.trim();
    if (!msg) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    const userMsg: Message = { role: "user", content: msg, timestamp: new Date().toISOString() };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");

    try {
      const resp = await sendMessage({
        data: {
          message: msg,
          language: (user?.language as any) ?? "en",
          conversationId: conversationId ?? undefined,
        },
      });
      if (!conversationId) setConversationId(resp.conversationId);
      const aiMsg: Message = { role: "assistant", content: resp.reply, timestamp: new Date().toISOString() };
      setMessages((prev) => [...prev, aiMsg]);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch {
      const errMsg: Message = { role: "assistant", content: "Sorry, I couldn't respond. Please try again.", timestamp: new Date().toISOString() };
      setMessages((prev) => [...prev, errMsg]);
    }
  }, [input, conversationId, user?.language, sendMessage]);

  const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
      paddingTop: topPad + 16, paddingHorizontal: 20, paddingBottom: 16,
      borderBottomWidth: 1, borderBottomColor: colors.border,
    },
    headerRow: { flexDirection: "row", alignItems: "center" },
    avatar: {
      width: 44, height: 44, borderRadius: 22,
      backgroundColor: colors.primary, alignItems: "center", justifyContent: "center", marginRight: 12,
    },
    avatarText: { fontSize: 18, color: "#fff", fontFamily: "Inter_700Bold" },
    coachName: { fontSize: 16, fontFamily: "Inter_700Bold", color: colors.foreground },
    coachSub: { fontSize: 12, color: colors.primary, fontFamily: "Inter_500Medium" },
    listContent: { paddingHorizontal: 16, paddingVertical: 12 },
    msgWrap: { marginBottom: 12, maxWidth: "85%" },
    userMsgWrap: { alignSelf: "flex-end" },
    asstMsgWrap: { alignSelf: "flex-start", flexDirection: "row", alignItems: "flex-end", gap: 8 },
    smallAvatar: {
      width: 28, height: 28, borderRadius: 14, backgroundColor: colors.primary,
      alignItems: "center", justifyContent: "center",
    },
    smallAvatarText: { fontSize: 12, color: "#fff", fontFamily: "Inter_700Bold" },
    msgBubble: {
      borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10,
    },
    userBubble: { backgroundColor: colors.primary, borderBottomRightRadius: 4 },
    asstBubble: { backgroundColor: colors.card, borderBottomLeftRadius: 4, borderWidth: 1, borderColor: colors.border },
    msgText: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20 },
    userText: { color: colors.primaryForeground },
    asstText: { color: colors.foreground },
    timeText: { fontSize: 10, color: colors.mutedForeground, fontFamily: "Inter_400Regular", marginTop: 4, paddingHorizontal: 4 },
    inputArea: {
      paddingHorizontal: 16, paddingTop: 12,
      paddingBottom: bottomPad + 60 + 12,
      borderTopWidth: 1, borderTopColor: colors.border,
      backgroundColor: colors.background,
    },
    quickRow: { flexDirection: "row", paddingBottom: 8 },
    quickChip: {
      backgroundColor: colors.secondary, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6,
      marginRight: 8, borderWidth: 1, borderColor: colors.border,
    },
    quickText: { fontSize: 12, color: colors.primary, fontFamily: "Inter_500Medium" },
    inputRow: { flexDirection: "row", alignItems: "flex-end", gap: 10 },
    input: {
      flex: 1, borderWidth: 1.5, borderColor: colors.border, borderRadius: 22,
      paddingHorizontal: 16, paddingVertical: 10, maxHeight: 100,
      fontFamily: "Inter_400Regular", fontSize: 14, color: colors.foreground,
      backgroundColor: colors.card,
    },
    sendBtn: {
      width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primary,
      alignItems: "center", justifyContent: "center",
    },
    emptyWrap: { flex: 1, alignItems: "center", justifyContent: "center", padding: 32 },
    emptyTitle: { fontSize: 18, fontFamily: "Inter_700Bold", color: colors.foreground, marginTop: 16 },
    emptySubtitle: { fontSize: 13, color: colors.mutedForeground, fontFamily: "Inter_400Regular", textAlign: "center", marginTop: 8 },
  });

  const renderMessage = ({ item }: { item: Message }) => {
    const isUser = item.role === "user";
    return (
      <View style={[s.msgWrap, isUser ? s.userMsgWrap : s.asstMsgWrap]}>
        {!isUser && (
          <View style={s.smallAvatar}>
            <Text style={s.smallAvatarText}>S</Text>
          </View>
        )}
        <View>
          <View style={[s.msgBubble, isUser ? s.userBubble : s.asstBubble]}>
            <Text style={[s.msgText, isUser ? s.userText : s.asstText]}>{item.content}</Text>
          </View>
          <Text style={[s.timeText, isUser && { textAlign: "right" }]}>
            {new Date(item.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <View style={s.container}>
      <View style={s.header}>
        <View style={s.headerRow}>
          <View style={s.avatar}>
            <Text style={s.avatarText}>S</Text>
          </View>
          <View>
            <Text style={s.coachName}>SehatAI Coach</Text>
            <Text style={s.coachSub}>Pakistani Nutrition Expert</Text>
          </View>
        </View>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        {messages.length === 0 ? (
          <View style={s.emptyWrap}>
            <Feather name="message-circle" size={48} color={colors.mutedForeground} />
            <Text style={s.emptyTitle}>Ask Your Nutrition Coach</Text>
            <Text style={s.emptySubtitle}>Get personalized advice about Pakistani food and your health goals</Text>
          </View>
        ) : (
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={(_, i) => String(i)}
            renderItem={renderMessage}
            contentContainerStyle={s.listContent}
            onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
            showsVerticalScrollIndicator={false}
          />
        )}

        {sending && (
          <View style={{ paddingHorizontal: 20, paddingBottom: 8, flexDirection: "row", alignItems: "center", gap: 8 }}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={{ fontSize: 12, color: colors.mutedForeground, fontFamily: "Inter_400Regular" }}>Coach is typing...</Text>
          </View>
        )}

        <View style={s.inputArea}>
          {messages.length === 0 && (
            <FlatList
              data={QUICK_PROMPTS}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity style={s.quickChip} onPress={() => handleSend(item)}>
                  <Text style={s.quickText}>{item}</Text>
                </TouchableOpacity>
              )}
              horizontal showsHorizontalScrollIndicator={false}
              contentContainerStyle={s.quickRow}
            />
          )}
          <View style={s.inputRow}>
            <TextInput
              style={s.input} value={input} onChangeText={setInput}
              placeholder="Ask about Pakistani nutrition..." placeholderTextColor={colors.mutedForeground}
              multiline returnKeyType="send" onSubmitEditing={() => handleSend()}
            />
            <TouchableOpacity style={s.sendBtn} onPress={() => handleSend()} disabled={!input.trim() || sending} activeOpacity={0.85}>
              {sending ? <ActivityIndicator color="#fff" size="small" /> : <Feather name="send" size={18} color="#fff" />}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}
