import { Router } from "express";
import { db } from "@workspace/db";
import { foodsTable } from "@workspace/db";
import { ilike, or, sql, eq } from "drizzle-orm";

const router = Router();

router.get("/foods", async (req, res) => {
  const { search, category, city, limit = "20", offset = "0" } = req.query as Record<string, string>;
  const lim = Math.min(parseInt(limit), 100);
  const off = parseInt(offset);

  let query = db.select().from(foodsTable);
  const conditions: any[] = [];

  if (search) {
    conditions.push(
      or(
        ilike(foodsTable.nameEn, `%${search}%`),
        ilike(foodsTable.nameUr ?? foodsTable.nameEn, `%${search}%`),
        ilike(foodsTable.nameRomanUr ?? foodsTable.nameEn, `%${search}%`)
      )
    );
  }

  if (category) {
    conditions.push(eq(foodsTable.category, category));
  }

  let foods: any[];
  if (conditions.length > 0) {
    foods = await (query as any).where(conditions.length === 1 ? conditions[0] : sql`${conditions[0]} AND ${conditions[1]}`).limit(lim).offset(off);
  } else {
    foods = await (query as any).limit(lim).offset(off);
  }

  if (city) {
    foods = foods.filter((f: any) => f.cities.includes(city) || f.cities.includes("general"));
  }

  const total = await db.select({ count: sql<number>`count(*)` }).from(foodsTable);

  return res.json({
    foods,
    total: Number(total[0]?.count ?? 0),
    limit: lim,
    offset: off,
  });
});

router.get("/foods/popular", async (req, res) => {
  const { city = "general" } = req.query as Record<string, string>;
  const allFoods = await db.select().from(foodsTable).limit(100);
  const popular = allFoods
    .filter((f) => f.cities.includes(city) || f.cities.includes("general"))
    .slice(0, 20);

  return res.json({ foods: popular, total: popular.length, limit: 20, offset: 0 });
});

router.get("/foods/:foodId", async (req, res) => {
  const { foodId } = req.params;
  const foods = await db.select().from(foodsTable).where(eq(foodsTable.id, foodId)).limit(1);
  if (foods.length === 0) return res.status(404).json({ error: "not_found", message: "Food not found" });
  return res.json(foods[0]);
});

export default router;
