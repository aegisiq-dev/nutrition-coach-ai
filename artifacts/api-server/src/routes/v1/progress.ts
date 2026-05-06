import { Router } from "express";
import { db } from "@workspace/db";
import { weightEntriesTable, mealsTable } from "@workspace/db";
import { eq, and, gte, desc, sql } from "drizzle-orm";
import { requireAuth, type AuthenticatedRequest } from "../../lib/auth.js";

const router = Router();

router.get("/progress", requireAuth as any, async (req: AuthenticatedRequest, res) => {
  const { days = "7" } = req.query as Record<string, string>;
  const numDays = Math.min(parseInt(days), 90);
  const since = new Date();
  since.setDate(since.getDate() - numDays);

  const [weightEntries, meals] = await Promise.all([
    db.select().from(weightEntriesTable)
      .where(eq(weightEntriesTable.userId, req.user!.id))
      .orderBy(desc(weightEntriesTable.date))
      .limit(numDays),
    db.select().from(mealsTable)
      .where(and(eq(mealsTable.userId, req.user!.id), gte(mealsTable.loggedAt, since)))
      .orderBy(desc(mealsTable.loggedAt)),
  ]);

  // Build daily breakdown
  const dayMap = new Map<string, { calories: number; protein: number; carbs: number; fat: number; mealCount: number }>();
  for (const meal of meals) {
    const date = meal.loggedAt.toISOString().split("T")[0];
    const existing = dayMap.get(date) ?? { calories: 0, protein: 0, carbs: 0, fat: 0, mealCount: 0 };
    existing.calories += meal.totalCalories;
    existing.protein += meal.totalProtein;
    existing.carbs += meal.totalCarbs;
    existing.fat += meal.totalFat;
    existing.mealCount++;
    dayMap.set(date, existing);
  }

  const dailyBreakdown = Array.from(dayMap.entries()).map(([date, data]) => ({ date, ...data }));
  const avgCalories = dailyBreakdown.length > 0
    ? dailyBreakdown.reduce((s, d) => s + d.calories, 0) / dailyBreakdown.length
    : 0;
  const avgProtein = dailyBreakdown.length > 0
    ? dailyBreakdown.reduce((s, d) => s + d.protein, 0) / dailyBreakdown.length
    : 0;
  const avgCarbs = dailyBreakdown.length > 0
    ? dailyBreakdown.reduce((s, d) => s + d.carbs, 0) / dailyBreakdown.length
    : 0;
  const avgFat = dailyBreakdown.length > 0
    ? dailyBreakdown.reduce((s, d) => s + d.fat, 0) / dailyBreakdown.length
    : 0;

  // Calculate logging streak
  let streakDays = 0;
  const today = new Date().toISOString().split("T")[0];
  let checkDate = new Date();
  while (true) {
    const dateStr = checkDate.toISOString().split("T")[0];
    if (dayMap.has(dateStr)) {
      streakDays++;
      checkDate.setDate(checkDate.getDate() - 1);
    } else {
      break;
    }
  }

  return res.json({
    days: numDays,
    averageCalories: Math.round(avgCalories),
    averageProtein: Math.round(avgProtein * 10) / 10,
    averageCarbs: Math.round(avgCarbs * 10) / 10,
    averageFat: Math.round(avgFat * 10) / 10,
    weightEntries,
    dailyBreakdown: dailyBreakdown.sort((a, b) => a.date.localeCompare(b.date)),
    totalFriedFoods: 0,
    totalSugarDrinks: 0,
    streakDays,
  });
});

router.post("/progress/weight", requireAuth as any, async (req: AuthenticatedRequest, res) => {
  const { weightKg, date } = req.body as { weightKg: number; date?: string };
  if (!weightKg) return res.status(400).json({ error: "validation_error", message: "weightKg is required" });

  const [entry] = await db.insert(weightEntriesTable).values({
    userId: req.user!.id,
    weightKg,
    date: date ?? new Date().toISOString().split("T")[0],
  }).returning();

  return res.status(201).json(entry);
});

export default router;
