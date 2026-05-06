import { pgTable, real, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

import { usersTable } from "./users";

export const weightEntriesTable = pgTable("weight_entries", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  weightKg: real("weight_kg").notNull(),
  date: text("date").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertWeightEntrySchema = createInsertSchema(weightEntriesTable).omit({
  id: true,
  createdAt: true,
});

export type WeightEntry = typeof weightEntriesTable.$inferSelect;
export type InsertWeightEntry = z.infer<typeof insertWeightEntrySchema>;
