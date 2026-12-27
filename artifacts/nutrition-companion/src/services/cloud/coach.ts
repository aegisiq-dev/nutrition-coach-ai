import type { Tables } from "../database.types";
import { db, unwrap } from "./shared";

export type ConversationRow = Tables<"ai_conversations">;
export type MessageRow = Tables<"ai_messages">;
export type InsightRow = Tables<"coaching_insights">;

/**
 * Coach history. The app can only add the person's own messages; replies and
 * insights are written by the server, which is where any AI key lives.
 */
export const coachRecords = {
  async listConversations(userId: string, limit = 30): Promise<ConversationRow[]> {
    return unwrap(
      await db()
        .from("ai_conversations")
        .select("*")
        .eq("user_id", userId)
        .order("last_message_at", { ascending: false })
        .limit(limit),
      "Loading conversations",
    );
  },

  async startConversation(userId: string, title?: string): Promise<ConversationRow> {
    return unwrap(
      await db().from("ai_conversations").insert({ user_id: userId, title: title ?? null }).select("*").single(),
      "Starting the conversation",
    );
  },

  async deleteConversation(conversationId: string): Promise<void> {
    unwrap(await db().from("ai_conversations").delete().eq("id", conversationId), "Deleting the conversation");
  },

  async listMessages(conversationId: string, limit = 200): Promise<MessageRow[]> {
    return unwrap(
      await db().from("ai_messages").select("*").eq("conversation_id", conversationId).order("created_at").limit(limit),
      "Loading messages",
    );
  },

  async sendUserMessage(conversationId: string, content: string): Promise<MessageRow> {
    return unwrap(
      await db()
        .from("ai_messages")
        .insert({ conversation_id: conversationId, role: "user", content: content.trim().slice(0, 8000) })
        .select("*")
        .single(),
      "Sending the message",
    );
  },

  async listInsights(userId: string, limit = 20): Promise<InsightRow[]> {
    return unwrap(
      await db()
        .from("coaching_insights")
        .select("*")
        .eq("user_id", userId)
        .is("dismissed_at", null)
        .order("insight_date", { ascending: false })
        .limit(limit),
      "Loading insights",
    );
  },

  async markInsightRead(insightId: string): Promise<void> {
    unwrap(await db().from("coaching_insights").update({ is_read: true }).eq("id", insightId), "Updating the insight");
  },

  async dismissInsight(insightId: string): Promise<void> {
    unwrap(
      await db().from("coaching_insights").update({ dismissed_at: new Date().toISOString() }).eq("id", insightId),
      "Dismissing the insight",
    );
  },
};
