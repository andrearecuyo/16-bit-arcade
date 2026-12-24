import { create } from "zustand";
import { STAGE_INFO, type StageId } from "@p1/shared";
import type { Pick } from "./lib/characters.ts";
export type Screen = "menu" | "online" | "private" | "select" | "practice" | "fight" | "creator" | "howto" | "settings" | "account" | "leaderboard" | "stage" | "showcase";
export interface PracticeSetup { foe: Pick; stage: StageId | "random"; /** time of day, empty means the stage's own first */ time: string; cpu: "easy" | "normal" | "hard" | "dummy" }
interface Ui { screen: Screen; practice: PracticeSetup; editId: string | null; go(s: Screen, editId?: string | null): void; setPractice(p: Partial<PracticeSetup>): void }
export const useUi = create<Ui>((set, get) => ({ screen: "menu", practice: { foe: { characterId: "kage", costumeId: "original", variant: "original", custom: {} }, stage: "passage", time: STAGE_INFO.passage.times[0], cpu: "normal" }, editId: null, go: (screen, editId = null) => set({ screen, editId }), setPractice: (p) => set({ practice: { ...get().practice, ...p } }) }));
