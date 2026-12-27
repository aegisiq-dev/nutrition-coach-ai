export interface WeightEntry {
  /** Local date key, YYYY-MM-DD. */
  date: string;
  weightKg: number;
}

export interface DailyCalories {
  date: string;
  calories: number;
  target: number;
}

export interface ProgressOverview {
  weights: WeightEntry[];
  week: DailyCalories[];
  /** Consecutive days with at least one logged meal. */
  loggingStreakDays: number;
}
