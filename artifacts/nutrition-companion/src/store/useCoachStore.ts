import { create } from "zustand";

export interface CoachMessage {
  id: string;
  role: "user" | "coach";
  text: string;
}

interface CoachState {
  messages: CoachMessage[];
  add: (role: CoachMessage["role"], text: string) => void;
  clear: () => void;
}

let nextId = 0;

/** The conversation for this app session only. */
export const useCoachStore = create<CoachState>((set) => ({
  messages: [],
  add: (role, text) => set((state) => ({ messages: [...state.messages, { id: `m${nextId++}`, role, text }] })),
  clear: () => set({ messages: [] }),
}));
