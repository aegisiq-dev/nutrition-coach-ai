import type { FoodItem, MealType } from "@/models";

import { apiRequest } from "./apiClient";
import { isApiConfigured } from "./config";

/**
 * Contract for the AI features. The app never talks to OpenAI directly: it
 * calls these endpoints on our own server, which holds the keys. Nothing here
 * is used by a screen yet; the endpoints still have to be built server-side.
 */
export interface MealAnalysis {
  mealType: MealType;
  items: FoodItem[];
  /** 0–1, as reported by the model. */
  confidence: number;
}

export const aiCapabilities = {
  /** True once a server is configured; individual features ship after that. */
  serverConfigured: isApiConfigured,
} as const;

export const aiService = {
  analyzeMealText(description: string): Promise<MealAnalysis> {
    return apiRequest<MealAnalysis>("/ai/meals/analyze-text", { method: "POST", body: { description } });
  },

  /** `imagePath` is a Supabase Storage path uploaded by the app beforehand. */
  analyzeMealPhoto(imagePath: string): Promise<MealAnalysis> {
    return apiRequest<MealAnalysis>("/ai/meals/analyze-photo", { method: "POST", body: { imagePath } });
  },

  askCoach(question: string): Promise<{ answer: string }> {
    return apiRequest<{ answer: string }>("/ai/coach", { method: "POST", body: { question } });
  },
};
