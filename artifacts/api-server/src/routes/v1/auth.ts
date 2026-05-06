import { Router } from "express";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { db } from "@workspace/db";
import { usersTable, otpVerificationsTable } from "@workspace/db";
import { eq, and, gt } from "drizzle-orm";
import { requireAuth, supabaseAdmin, type AuthenticatedRequest } from "../../lib/auth.js";

const router = Router();

function generateOtp(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function normalizePhone(phone: string): string {
  return phone.replace(/\s+/g, "").replace(/[()-]/g, "");
}

async function sendOtpMessage(to: string, otp: string): Promise<{ sent: boolean; devOtp?: string }> {
  const sid = process.env["TWILIO_ACCOUNT_SID"];
  const token = process.env["TWILIO_AUTH_TOKEN"];
  const fromSms = process.env["TWILIO_FROM_NUMBER"];
  const fromWa = process.env["TWILIO_WHATSAPP_FROM"];

  if (!sid || !token) {
    console.log(`[DEV MODE] OTP for ${to}: ${otp}`);
    return { sent: false, devOtp: otp };
  }

  const { default: twilio } = await import("twilio");
  const client = twilio(sid, token);
  const message = `SehatAI Coach: Your verification code is ${otp}. Valid for 10 minutes. Do not share this code.`;

  if (fromWa) {
    await client.messages.create({ body: message, from: `whatsapp:${fromWa}`, to: `whatsapp:${to}` });
  } else if (fromSms) {
    await client.messages.create({ body: message, from: fromSms, to });
  }

  return { sent: true };
}

router.post("/auth/register", async (req, res) => {
  const { name, email, password, phone } = req.body as {
    name?: string; email?: string; password?: string; phone?: string;
  };

  if (!email || !password) {
    return res.status(400).json({ error: "email and password are required" });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: "Password must be at least 8 characters" });
  }

  const { data, error } = await supabaseAdmin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { name: name ?? "" },
  });

  if (error) {
    return res.status(400).json({ error: error.message });
  }

  if (phone) {
    const normalized = normalizePhone(phone);
    await db
      .update(usersTable)
      .set({ phone: normalized })
      .where(eq(usersTable.id, data.user.id))
      .catch(() => {});
  }

  return res.json({ id: data.user.id });
});

router.post("/auth/forgot-password", async (req, res) => {
  const { phone } = req.body as { phone?: string };

  if (!phone) {
    return res.status(400).json({ error: "Phone number is required" });
  }

  const normalized = normalizePhone(phone);

  const users = await db
    .select({ id: usersTable.id, phone: usersTable.phone })
    .from(usersTable)
    .where(eq(usersTable.phone, normalized))
    .limit(1);

  if (users.length === 0) {
    return res.status(404).json({ error: "No account found with this phone number. Please check and try again." });
  }

  const user = users[0];
  const otp = generateOtp();
  const otpHash = await bcrypt.hash(otp, 10);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  await db.insert(otpVerificationsTable).values({
    phone: normalized,
    otpHash,
    purpose: "reset",
    expiresAt,
    userId: user.id,
  });

  const result = await sendOtpMessage(normalized, otp);

  return res.json({
    ok: true,
    message: result.sent
      ? "OTP sent via SMS/WhatsApp"
      : "OTP generated (dev mode — Twilio not configured)",
    devOtp: result.devOtp,
  });
});

router.post("/auth/verify-otp", async (req, res) => {
  const { phone, otp } = req.body as { phone?: string; otp?: string };

  if (!phone || !otp) {
    return res.status(400).json({ error: "Phone and OTP are required" });
  }

  const normalized = normalizePhone(phone);
  const now = new Date();

  const verifications = await db
    .select()
    .from(otpVerificationsTable)
    .where(
      and(
        eq(otpVerificationsTable.phone, normalized),
        eq(otpVerificationsTable.purpose, "reset"),
        eq(otpVerificationsTable.used, false),
        gt(otpVerificationsTable.expiresAt, now),
      )
    )
    .orderBy(otpVerificationsTable.createdAt)
    .limit(10);

  let matched = null;
  for (const v of verifications) {
    const ok = await bcrypt.compare(otp, v.otpHash);
    if (ok) { matched = v; break; }
  }

  if (!matched) {
    return res.status(400).json({ error: "Invalid or expired OTP. Please try again." });
  }

  const resetToken = crypto.randomUUID();

  await db
    .update(otpVerificationsTable)
    .set({ used: true, resetToken })
    .where(eq(otpVerificationsTable.id, matched.id));

  return res.json({ resetToken });
});

router.post("/auth/reset-password", async (req, res) => {
  const { resetToken, newPassword } = req.body as { resetToken?: string; newPassword?: string };

  if (!resetToken || !newPassword) {
    return res.status(400).json({ error: "resetToken and newPassword are required" });
  }
  if (newPassword.length < 8) {
    return res.status(400).json({ error: "Password must be at least 8 characters" });
  }

  const verifications = await db
    .select()
    .from(otpVerificationsTable)
    .where(eq(otpVerificationsTable.resetToken, resetToken))
    .limit(1);

  if (verifications.length === 0 || !verifications[0].userId) {
    return res.status(400).json({ error: "Invalid or expired reset token" });
  }

  const { userId } = verifications[0];
  const tokenAge = Date.now() - verifications[0].createdAt.getTime();
  if (tokenAge > 30 * 60 * 1000) {
    return res.status(400).json({ error: "Reset token has expired. Please start over." });
  }

  const { error } = await supabaseAdmin.auth.admin.updateUserById(userId, {
    password: newPassword,
  });

  if (error) {
    return res.status(500).json({ error: "Failed to update password. Please try again." });
  }

  await db
    .delete(otpVerificationsTable)
    .where(eq(otpVerificationsTable.resetToken, resetToken));

  return res.json({ ok: true, message: "Password reset successfully" });
});

router.post("/auth/logout", requireAuth as any, async (_req: AuthenticatedRequest, res) => {
  return res.json({ message: "Logged out successfully" });
});

export default router;
