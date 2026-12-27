import { create } from "zustand";

export const DAILY_WATER_GLASSES = 8;

interface HydrationState {
  /** Glasses drunk, keyed by local date (YYYY-MM-DD). */
  glassesByDate: Record<string, number>;
  setGlasses: (dateKey: string, glasses: number) => void;
}

export const useHydrationStore = create<HydrationState>((set) => ({
  glassesByDate: {},
  setGlasses: (dateKey, glasses) =>
    set((state) => ({
      glassesByDate: {
        ...state.glassesByDate,
        [dateKey]: Math.max(0, Math.min(DAILY_WATER_GLASSES, glasses)),
      },
    })),
}));
