import { pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

import { usersTable } from "./users";

export const coachConversationsTable = pgTable("coach_conversations", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const coachMessagesTable = pgTable("coach_messages", {
  id: uuid("id").defaultRandom().primaryKey(),
  conversationId: uuid("conversation_id")
    .notNull()
    .references(() => coachConversationsTable.id, { onDelete: "cascade" }),
  role: text("role").notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertCoachConversationSchema = createInsertSchema(coachConversationsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCoachMessageSchema = createInsertSchema(coachMessagesTable).omit({
  id: true,
  createdAt: true,
});

export type CoachConversation = typeof coachConversationsTable.$inferSelect;
export type CoachMessage = typeof coachMessagesTable.$inferSelect;
export type InsertCoachConversation = z.infer<typeof insertCoachConversationSchema>;
export type InsertCoachMessage = z.infer<typeof insertCoachMessageSchema>;
