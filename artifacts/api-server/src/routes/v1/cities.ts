import { Router } from "express";
import { db } from "@workspace/db";
import { citiesTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

router.get("/cities", async (_req, res) => {
  const cities = await db.select().from(citiesTable);
  return res.json({ cities });
});

router.get("/cities/:cityId", async (req, res) => {
  const cities = await db.select().from(citiesTable).where(eq(citiesTable.id, req.params.cityId)).limit(1);
  if (cities.length === 0) return res.status(404).json({ error: "not_found", message: "City not found" });
  return res.json(cities[0]);
});

export default router;
