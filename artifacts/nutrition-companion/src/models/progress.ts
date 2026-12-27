export interface WeightEntry {
  /** Local date key, YYYY-MM-DD. */
  date: string;
  weightKg: number;
}

export interface DailyNutrition {
  date: string;
  calories: number;
  target: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  mealsLogged: boolean;
  waterGoalMet: boolean;
}

export interface WeekSummary {
  /** Local date key of the week's first day. */
  weekStart: string;
  averageCalories: number;
  weightChangeKg: number;
  daysLogged: number;
}

export interface ProgressOverview {
  weights: WeightEntry[];
  /** The last seven days, oldest first. */
  week: DailyNutrition[];
  /** Most recent week last. */
  weeklySummaries: WeekSummary[];
  /** Consecutive days with at least one logged meal. */
  loggingStreakDays: number;
}
