import { create } from "zustand";
export interface Settings { music: number; sfx: number; shake: boolean; hitboxes: boolean; touch: "auto" | "on" | "off"; cpu: "easy" | "normal" | "hard" }
const KEY = "p1.settings", DEF: Settings = { music: 0.45, sfx: 0.7, shake: !matchMedia("(prefers-reduced-motion: reduce)").matches, hitboxes: false, touch: "auto", cpu: "normal" };
const read = (): Settings => { try { return { ...DEF, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; } catch { return DEF; } };
export const useSettings = create<Settings & { set: (p: Partial<Settings>) => void }>((set, get) => ({ ...read(), set: (p) => { set(p); const { set: _, ...rest } = get(); try { localStorage.setItem(KEY, JSON.stringify(rest)); } catch { /* private mode */ } } }));
export const touchDevice = () => matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0 && innerWidth < 1100;
