import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, type AuthenticatedRequest } from "../../lib/auth.js";

const router = Router();

function formatUser(user: typeof usersTable.$inferSelect) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    city: user.city,
    language: user.language,
    goal: user.goal,
    activityLevel: user.activityLevel,
    heightCm: user.heightCm,
    weightKg: user.weightKg,
    targetWeightKg: user.targetWeightKg,
    age: user.age,
    gender: user.gender,
    healthFlags: user.healthFlags,
    foodPreferences: user.foodPreferences,
    onboardingCompleted: user.onboardingCompleted,
    dailyCalorieTarget: user.dailyCalorieTarget,
    createdAt: user.createdAt,
  };
}

function calculateDailyCalories(
  goal: string | null,
  activityLevel: string | null,
  weightKg: number | null,
  heightCm: number | null,
  age: number | null,
  gender: string | null
): number | null {
  if (!weightKg || !heightCm || !age || !gender) return null;

  let bmr: number;
  if (gender === "male") {
    bmr = 10 * weightKg + 6.25 * heightCm - 5 * age + 5;
  } else {
    bmr = 10 * weightKg + 6.25 * heightCm - 5 * age - 161;
  }

  const activityMultipliers: Record<string, number> = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    active: 1.725,
    very_active: 1.9,
  };

  const multiplier = activityMultipliers[activityLevel ?? "sedentary"] ?? 1.2;
  let tdee = bmr * multiplier;

  if (goal === "weight_loss") tdee -= 500;
  else if (goal === "muscle_gain") tdee += 300;

  return Math.round(tdee);
}

router.get("/users/me", requireAuth as any, async (req: AuthenticatedRequest, res) => {
  const users = await db.select().from(usersTable).where(eq(usersTable.id, req.user!.id)).limit(1);
  if (users.length === 0) return res.status(404).json({ error: "not_found", message: "User not found" });
  return res.json(formatUser(users[0]));
});

router.patch("/users/me", requireAuth as any, async (req: AuthenticatedRequest, res) => {
  const updates = req.body as Partial<typeof usersTable.$inferInsert>;
  const [updated] = await db
    .update(usersTable)
    .set({ ...updates, updatedAt: new Date() })
    .where(eq(usersTable.id, req.user!.id))
    .returning();
  return res.json(formatUser(updated));
});

router.post("/users/me/onboarding", requireAuth as any, async (req: AuthenticatedRequest, res) => {
  const {
    name, city, language, goal, activityLevel,
    heightCm, weightKg, targetWeightKg, age, gender,
    healthFlags, foodPreferences,
  } = req.body;

  const dailyCalorieTarget = calculateDailyCalories(goal, activityLevel, weightKg, heightCm, age, gender);

  const [updated] = await db
    .update(usersTable)
    .set({
      name, city, language, goal, activityLevel,
      heightCm, weightKg, targetWeightKg, age, gender,
      healthFlags: healthFlags ?? [],
      foodPreferences: foodPreferences ?? [],
      onboardingCompleted: true,
      dailyCalorieTarget,
      updatedAt: new Date(),
    })
    .where(eq(usersTable.id, req.user!.id))
    .returning();

  if (!updated) {
    return res.status(404).json({ error: "not_found", message: "User not found" });
  }

  return res.json(formatUser(updated));
});

export default router;
