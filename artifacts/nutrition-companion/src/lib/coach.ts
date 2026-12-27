import type { DayPlan, DaySummary, MealType } from "@/models";
import { MEAL_LABELS } from "@/models";

import { formatNumber } from "./format";
import { consumedMacros, remainingCalories } from "./nutrition";

export interface CoachContext {
  summary: DaySummary;
  todaysPlan?: DayPlan;
}

export const COACH_SUGGESTIONS = [
  "How many calories do I have left?",
  "How is my protein today?",
  "What's planned for dinner?",
] as const;

const MEAL_WORDS: [RegExp, MealType][] = [
  [/breakfast|nashta/i, "breakfast"],
  [/lunch/i, "lunch"],
  [/dinner|tonight/i, "dinner"],
  [/snack/i, "snack"],
];

/**
 * Stand-in for the AI coach while it is not connected. It only reads numbers
 * off the diary and plan; anything it cannot work out that way it declines,
 * rather than making up advice.
 */
export function demoCoachReply(question: string, { summary, todaysPlan }: CoachContext): string {
  const consumed = consumedMacros(summary.meals);

  const mealType = MEAL_WORDS.find(([pattern]) => pattern.test(question))?.[1];
  if (mealType) {
    const planned = todaysPlan?.meals.find((m) => m.type === mealType);
    return planned
      ? `Today's plan has ${planned.title} for ${MEAL_LABELS[mealType].toLowerCase()}: ${planned.portion}, about ${formatNumber(planned.macros.calories)} kcal.`
      : `There's nothing planned for ${MEAL_LABELS[mealType].toLowerCase()} today.`;
  }

  if (/protein/i.test(question)) {
    const gap = Math.round(summary.targets.proteinG - consumed.proteinG);
    return gap > 0
      ? `You've had ${Math.round(consumed.proteinG)} g of protein out of ${summary.targets.proteinG} g, so ${gap} g to go.`
      : `You've reached your protein target: ${Math.round(consumed.proteinG)} g of ${summary.targets.proteinG} g.`;
  }

  if (/calorie|kcal|left|remaining|budget/i.test(question)) {
    const left = remainingCalories(summary.targets.calories, consumed.calories);
    return left >= 0
      ? `You've eaten ${formatNumber(consumed.calories)} kcal of ${formatNumber(summary.targets.calories)} kcal, leaving ${formatNumber(left)} kcal for today.`
      : `You've eaten ${formatNumber(consumed.calories)} kcal, which is ${formatNumber(Math.abs(left))} kcal over today's ${formatNumber(summary.targets.calories)} kcal target.`;
  }

  return "I can't answer that until the AI coach is connected. For now I can tell you your calories left, your protein so far, or what's planned for a meal.";
}
