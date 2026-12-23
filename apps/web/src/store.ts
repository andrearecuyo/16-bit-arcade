import { create } from "zustand";
import type { StageId } from "@p1/shared";
export type Screen = "menu" | "online" | "private" | "select" | "practice" | "fight" | "creator" | "howto" | "settings" | "account";
export interface PracticeSetup { opponent: string; stage: StageId; cpu: "easy" | "normal" | "hard" | "dummy" }
interface Ui { screen: Screen; practice: PracticeSetup; editId: string | null; go(s: Screen, editId?: string | null): void; setPractice(p: Partial<PracticeSetup>): void }
export const useUi = create<Ui>((set, get) => ({ screen: "menu", practice: { opponent: "shadow", stage: "sakura", cpu: "normal" }, editId: null, go: (screen, editId = null) => set({ screen, editId }), setPractice: (p) => set({ practice: { ...get().practice, ...p } }) }));
