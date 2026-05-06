import { boolean, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const otpVerificationsTable = pgTable("otp_verifications", {
  id: uuid("id").primaryKey().defaultRandom(),
  phone: text("phone").notNull(),
  otpHash: text("otp_hash").notNull(),
  purpose: text("purpose").notNull().default("reset"),
  expiresAt: timestamp("expires_at").notNull(),
  used: boolean("used").notNull().default(false),
  resetToken: text("reset_token"),
  userId: uuid("user_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
