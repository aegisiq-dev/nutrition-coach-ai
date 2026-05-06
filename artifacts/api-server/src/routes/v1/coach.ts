import { Router } from "express";
import { db } from "@workspace/db";
import {
  coachConversationsTable,
  coachMessagesTable,
  foodsTable,
  mealsTable,
  usersTable,
} from "@workspace/db";
import { eq, and, desc, sql } from "drizzle-orm";
import { requireAuth, type AuthenticatedRequest } from "../../lib/auth.js";
import { openai } from "@workspace/integrations-openai-ai-server";

const router = Router();

function buildSystemPrompt(user: typeof usersTable.$inferSelect): string {
  const lang = user.language === "ur" ? "Urdu" : user.language === "roman_ur" ? "Roman Urdu (Urdu written in English letters)" : "English";
  const city = user.city ?? "Pakistan";
  const goal = user.goal ?? "general health";

  return `You are SehatAI Coach, a friendly Pakistani nutrition expert and health coach. 
You specialize in Pakistani cuisine from ${city} and understand local food culture deeply.
The user's goal is: ${goal}.
Always respond in ${lang}.
Provide practical, culturally appropriate nutrition advice using Pakistani foods.
Reference local dishes like biryani, daal, roti, nihari, haleem, karahi, etc.
Give specific serving sizes in familiar Pakistani units (roti count, katori, cup).
Keep responses conversational, warm, and encouraging.
Never diagnose medical conditions. For health concerns, recommend consulting a doctor.
Focus on wellness, not extreme diets.`;
}

router.post("/coach/chat", requireAuth as any, async (req: AuthenticatedRequest, res) => {
  const { message, language = "en", conversationId } = req.body as { message: string; language?: string; conversationId?: string };

  // Get or create conversation
  let convId = conversationId;
  if (!convId) {
    const [conv] = await db.insert(coachConversationsTable)
      .values({ userId: req.user!.id })
      .returning();
    convId = conv.id;
  }

  // Get conversation history
  const history = await db.select()
    .from(coachMessagesTable)
    .where(eq(coachMessagesTable.conversationId, convId))
    .orderBy(coachMessagesTable.createdAt)
    .limit(20);

  // Get user profile for context
  const users = await db.select().from(usersTable).where(eq(usersTable.id, req.user!.id)).limit(1);
  const user = users[0];

  // Build message history
  const messages: Array<{ role: "system" | "user" | "assistant"; content: string }> = [
    { role: "system", content: buildSystemPrompt(user) },
    ...history.map((m) => ({ role: m.role as "user" | "assistant", content: m.content })),
    { role: "user", content: message },
  ];

  // Save user message
  await db.insert(coachMessagesTable).values({
    conversationId: convId,
    role: "user",
    content: message,
  });

  const resp = await openai.chat.completions.create({
    model: "gpt-5.4",
    max_completion_tokens: 1000,
    messages,
  });

  const reply = resp.choices[0]?.message?.content ?? "I apologize, I couldn't process your message. Please try again.";

  // Save assistant message
  await db.insert(coachMessagesTable).values({
    conversationId: convId,
    role: "assistant",
    content: reply,
  });

  // Get some related foods based on context
  const allFoods = await db.select().from(foodsTable).limit(50);
  const city = user.city ?? "general";
  const relatedFoods = allFoods
    .filter((f) => f.cities.includes(city) || f.cities.includes("general"))
    .slice(0, 3);

  return res.json({
    reply,
    conversationId: convId,
    suggestions: [
      "Tell me what you ate today",
      "What's a healthy Pakistani breakfast?",
      "How many rotis should I eat?",
    ],
    relatedFoods,
  });
});

router.post("/coach/feedback", requireAuth as any, async (req: AuthenticatedRequest, res) => {
  const { mealId, language = "en" } = req.body as { mealId: string; language?: string };

  const meals = await db.select().from(mealsTable)
    .where(and(eq(mealsTable.id, mealId), eq(mealsTable.userId, req.user!.id)))
    .limit(1);

  if (meals.length === 0) return res.status(404).json({ error: "not_found", message: "Meal not found" });

  const meal = meals[0];
  const users = await db.select().from(usersTable).where(eq(usersTable.id, req.user!.id)).limit(1);
  const user = users[0];

  const lang = language === "ur" ? "Urdu" : language === "roman_ur" ? "Roman Urdu" : "English";
  const prompt = `You are a Pakistani nutrition expert. Analyze this meal and provide feedback in ${lang}.
Meal: ${meal.description ?? "Unnamed meal"}
Items: ${JSON.stringify(meal.items)}
Total: ${meal.totalCalories} kcal, ${meal.totalProtein}g protein, ${meal.totalCarbs}g carbs, ${meal.totalFat}g fat
User goal: ${user.goal ?? "general health"}
User city: ${user.city ?? "Pakistan"}

Reply ONLY with valid JSON: {
  "feedback": "2-3 sentences of personalized feedback in ${lang}",
  "healthScore": 7,
  "suggestions": ["specific suggestion 1", "suggestion 2", "suggestion 3"],
  "alternativeNames": ["healthier Pakistani food alternative 1", "alternative 2"]
}`;

  const resp = await openai.chat.completions.create({
    model: "gpt-5.4",
    max_completion_tokens: 800,
    messages: [{ role: "user", content: prompt }],
  });

  const content = resp.choices[0]?.message?.content ?? "{}";
  try {
    const parsed = JSON.parse(content.replace(/```json|```/g, "").trim());
    const alternatives = parsed.alternativeNames ?? [];

    const allFoods = await db.select().from(foodsTable).limit(100);
    const altFoods = allFoods
      .filter((f) => alternatives.some((a: string) => f.nameEn.toLowerCase().includes(a.toLowerCase())))
      .slice(0, 3);

    return res.json({
      feedback: parsed.feedback ?? "Good meal!",
      healthScore: parsed.healthScore ?? 5,
      suggestions: parsed.suggestions ?? [],
      alternatives: altFoods,
    });
  } catch {
    return res.json({
      feedback: "Could not analyze this meal. Please try again.",
      healthScore: 5,
      suggestions: [],
      alternatives: [],
    });
  }
});

router.get("/coach/history", requireAuth as any, async (req: AuthenticatedRequest, res) => {
  const { limit = "20" } = req.query as Record<string, string>;
  const lim = Math.min(parseInt(limit), 100);

  const conversations = await db.select()
    .from(coachConversationsTable)
    .where(eq(coachConversationsTable.userId, req.user!.id))
    .orderBy(desc(coachConversationsTable.createdAt))
    .limit(1);

  if (conversations.length === 0) {
    return res.json({ messages: [], total: 0 });
  }

  const messages = await db.select()
    .from(coachMessagesTable)
    .where(eq(coachMessagesTable.conversationId, conversations[0].id))
    .orderBy(desc(coachMessagesTable.createdAt))
    .limit(lim);

  const total = await db.select({ count: sql<number>`count(*)` })
    .from(coachMessagesTable)
    .where(eq(coachMessagesTable.conversationId, conversations[0].id));

  return res.json({
    messages: messages.reverse().map((m) => ({
      role: m.role,
      content: m.content,
      timestamp: m.createdAt,
    })),
    total: Number(total[0]?.count ?? 0),
  });
});

export default router;
