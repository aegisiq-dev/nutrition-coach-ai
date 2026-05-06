import { Router } from "express";
import { db } from "@workspace/db";
import { mealsTable, foodsTable } from "@workspace/db";
import { eq, and, gte, lte, desc, sql } from "drizzle-orm";
import { requireAuth, type AuthenticatedRequest } from "../../lib/auth.js";
import { openai } from "@workspace/integrations-openai-ai-server";

const router = Router();

interface MealItemInput {
  foodId?: string;
  foodName: string;
  servingG: number;
}

async function enrichMealItems(items: MealItemInput[]) {
  const enriched = [];
  for (const item of items) {
    let calories = 0, protein = 0, carbs = 0, fat = 0;

    if (item.foodId) {
      const foods = await db.select().from(foodsTable).where(eq(foodsTable.id, item.foodId)).limit(1);
      if (foods.length > 0) {
        const f = foods[0];
        const ratio = item.servingG / 100;
        calories = f.caloriesPer100g * ratio;
        protein = f.proteinPer100g * ratio;
        carbs = f.carbsPer100g * ratio;
        fat = f.fatPer100g * ratio;
      }
    } else {
      // AI-estimate for unknown foods
      try {
        const resp = await openai.chat.completions.create({
          model: "gpt-5-nano",
          max_completion_tokens: 200,
          messages: [{
            role: "user",
            content: `Estimate nutrition per ${item.servingG}g of "${item.foodName}" (Pakistani food). Reply ONLY with JSON: {"calories":N,"protein":N,"carbs":N,"fat":N}`
          }],
        });
        const content = resp.choices[0]?.message?.content ?? "{}";
        const parsed = JSON.parse(content.replace(/```json|```/g, "").trim());
        calories = parsed.calories ?? 0;
        protein = parsed.protein ?? 0;
        carbs = parsed.carbs ?? 0;
        fat = parsed.fat ?? 0;
      } catch {
        // fallback estimate: 2 kcal/g
        calories = item.servingG * 2;
      }
    }

    enriched.push({ foodId: item.foodId ?? null, foodName: item.foodName, servingG: item.servingG, calories, protein, carbs, fat });
  }
  return enriched;
}

router.get("/meals", requireAuth as any, async (req: AuthenticatedRequest, res) => {
  const { date, limit = "20", offset = "0" } = req.query as Record<string, string>;
  const lim = Math.min(parseInt(limit), 100);
  const off = parseInt(offset);

  let meals;
  if (date) {
    const start = new Date(date + "T00:00:00Z");
    const end = new Date(date + "T23:59:59Z");
    meals = await db.select().from(mealsTable)
      .where(and(eq(mealsTable.userId, req.user!.id), gte(mealsTable.loggedAt, start), lte(mealsTable.loggedAt, end)))
      .orderBy(desc(mealsTable.loggedAt))
      .limit(lim).offset(off);
  } else {
    meals = await db.select().from(mealsTable)
      .where(eq(mealsTable.userId, req.user!.id))
      .orderBy(desc(mealsTable.loggedAt))
      .limit(lim).offset(off);
  }

  const total = await db.select({ count: sql<number>`count(*)` }).from(mealsTable).where(eq(mealsTable.userId, req.user!.id));
  return res.json({ meals, total: Number(total[0]?.count ?? 0), limit: lim, offset: off });
});

router.post("/meals", requireAuth as any, async (req: AuthenticatedRequest, res) => {
  const { mealType, description, items, loggedAt, photoUrl } = req.body;

  const enrichedItems = await enrichMealItems(items ?? []);
  const totalCalories = enrichedItems.reduce((s, i) => s + i.calories, 0);
  const totalProtein = enrichedItems.reduce((s, i) => s + i.protein, 0);
  const totalCarbs = enrichedItems.reduce((s, i) => s + i.carbs, 0);
  const totalFat = enrichedItems.reduce((s, i) => s + i.fat, 0);

  const [meal] = await db.insert(mealsTable).values({
    userId: req.user!.id,
    mealType,
    description,
    items: enrichedItems,
    totalCalories,
    totalProtein,
    totalCarbs,
    totalFat,
    photoUrl,
    loggedAt: loggedAt ? new Date(loggedAt) : new Date(),
  }).returning();

  return res.status(201).json(meal);
});

router.get("/meals/today/summary", requireAuth as any, async (req: AuthenticatedRequest, res) => {
  const today = new Date();
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0, 0, 0);
  const end = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59);

  const meals = await db.select().from(mealsTable)
    .where(and(eq(mealsTable.userId, req.user!.id), gte(mealsTable.loggedAt, start), lte(mealsTable.loggedAt, end)))
    .orderBy(desc(mealsTable.loggedAt));

  const allItems = meals.flatMap((m) => (m.items as any[]));

  const totalCalories = meals.reduce((s, m) => s + m.totalCalories, 0);
  const totalProtein = meals.reduce((s, m) => s + m.totalProtein, 0);
  const totalCarbs = meals.reduce((s, m) => s + m.totalCarbs, 0);
  const totalFat = meals.reduce((s, m) => s + m.totalFat, 0);

  const friedFoodCount = allItems.filter((i) => i.isFried).length;

  return res.json({
    date: today.toISOString().split("T")[0],
    totalCalories, totalProtein, totalCarbs, totalFat,
    meals,
    waterGlasses: 0,
    fruitVegServings: 0,
    friedFoodCount,
    sugarDrinkCount: 0,
  });
});

router.get("/meals/analyze", requireAuth as any, async (req: AuthenticatedRequest, res) => {
  return res.status(405).json({ error: "method_not_allowed", message: "Use POST /api/v1/meals/analyze" });
});

router.post("/meals/analyze", requireAuth as any, async (req: AuthenticatedRequest, res) => {
  const { text, language = "en" } = req.body as { text: string; language?: string };

  if (!text) return res.status(400).json({ error: "validation_error", message: "text is required" });

  const prompt = language === "ur"
    ? `آپ ایک پاکستانی غذائیت ماہر ہیں۔ اس کھانے کی تفصیل کا تجزیہ کریں: "${text}". JSON میں جواب دیں۔`
    : `You are a Pakistani nutrition expert. Analyze this meal description: "${text}".
Identify individual food items and estimate their nutrition.
Reply ONLY with valid JSON: {"recognizedItems":[{"foodName":"...","servingG":100,"calories":0,"protein":0,"carbs":0,"fat":0}],"totalCalories":0,"totalProtein":0,"totalCarbs":0,"totalFat":0,"confidence":"high|medium|low","suggestions":["..."]}`;

  const resp = await openai.chat.completions.create({
    model: "gpt-5.4",
    max_completion_tokens: 1000,
    messages: [{ role: "user", content: prompt }],
  });

  const content = resp.choices[0]?.message?.content ?? "{}";
  try {
    const parsed = JSON.parse(content.replace(/```json|```/g, "").trim());
    return res.json(parsed);
  } catch {
    return res.json({
      recognizedItems: [],
      totalCalories: 0,
      totalProtein: 0,
      totalCarbs: 0,
      totalFat: 0,
      confidence: "low",
      suggestions: ["Could not parse the meal description. Please try again."],
    });
  }
});

router.get("/meals/:mealId", requireAuth as any, async (req: AuthenticatedRequest, res) => {
  const mealId = req.params["mealId"] as string;
  const meals = await db.select().from(mealsTable)
    .where(and(eq(mealsTable.id, mealId), eq(mealsTable.userId, req.user!.id)))
    .limit(1);
  if (meals.length === 0) return res.status(404).json({ error: "not_found", message: "Meal not found" });
  return res.json(meals[0]);
});

router.patch("/meals/:mealId", requireAuth as any, async (req: AuthenticatedRequest, res) => {
  const mealId = req.params["mealId"] as string;
  const { mealType, description, items } = req.body;

  let updateData: any = { mealType, description };
  if (items) {
    const enriched = await enrichMealItems(items);
    updateData.items = enriched;
    updateData.totalCalories = enriched.reduce((s: number, i) => s + i.calories, 0);
    updateData.totalProtein = enriched.reduce((s: number, i) => s + i.protein, 0);
    updateData.totalCarbs = enriched.reduce((s: number, i) => s + i.carbs, 0);
    updateData.totalFat = enriched.reduce((s: number, i) => s + i.fat, 0);
  }

  const [updated] = await db.update(mealsTable).set(updateData)
    .where(and(eq(mealsTable.id, mealId), eq(mealsTable.userId, req.user!.id)))
    .returning();

  return res.json(updated);
});

router.delete("/meals/:mealId", requireAuth as any, async (req: AuthenticatedRequest, res) => {
  const mealId = req.params["mealId"] as string;
  await db.delete(mealsTable)
    .where(and(eq(mealsTable.id, mealId), eq(mealsTable.userId, req.user!.id)));
  return res.json({ message: "Meal deleted" });
});

export default router;
