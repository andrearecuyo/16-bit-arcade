import { create } from "zustand";
import { ARCHETYPES, START_RATING, xpFor, type Archetype, type MatchResult, type Progress } from "@p1/shared";
import { supabase, useAuth } from "./supabase.ts";

export interface Played { result: MatchResult; fighter: string; foe: string; stage: string; mode: string; xp: number; at: number; rating?: number | null }
export interface Career extends Progress { wins: number; losses: number; draws: number; streak: number; best: number; fighters: Partial<Record<Archetype, [wins: number, losses: number, draws: number]>>; recent: Played[]; rating: number | null }
const NONE: Career = { xp: 0, unlocked: [], wins: 0, losses: 0, draws: 0, streak: 0, best: 0, fighters: {}, recent: [], rating: null }, KEY = "p1.career";
const readLocal = (): Career => { try { return { ...NONE, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; } catch { return NONE; } };

/** Guests keep their career on this device. Signed-in players read theirs from the database, where only the game server can write. */
export const useCareer = create<{ career: Career; error: string; load(): Promise<void>; record(m: Omit<Played, "xp" | "at"> & { archetype: Archetype; rounds: number; mode: "public" | "private" | "practice" }): number }>((set, get) => ({
  career: readLocal(), error: "",
  async load() {
    const uid = useAuth.getState().userId; if (!uid || !supabase) { set({ career: readLocal(), error: "" }); return; }
    const season = (await supabase.rpc("current_season")).data as string | null;
    const [p, f, u, h, r] = await Promise.all([
      supabase.from("player_progress").select("xp, wins, losses, draws, streak, best_streak").eq("player_id", uid).maybeSingle(), supabase.from("fighter_records").select("archetype, wins, losses, draws").eq("player_id", uid), supabase.from("player_unlocks").select("item").eq("player_id", uid),
      supabase.from("match_history").select("match_result, xp, rating_change, created_at, matches(player_one_id, player_one_character, player_two_character, stage, mode)").eq("player_id", uid).order("created_at", { ascending: false }).limit(20), supabase.from("ratings").select("rating").eq("player_id", uid).eq("season_id", season ?? "").maybeSingle(),
    ]);
    const bad = [p, f, u, h, r].find((x) => x.error); if (bad) { set({ error: "YOUR RECORDS COULD NOT BE LOADED" }); return; }
    const d = p.data; if (useAuth.getState().userId !== uid) return;
    set({ error: "", career: { xp: d?.xp ?? 0, wins: d?.wins ?? 0, losses: d?.losses ?? 0, draws: d?.draws ?? 0, streak: d?.streak ?? 0, best: d?.best_streak ?? 0, unlocked: (u.data ?? []).map((x) => x.item as string), rating: r.data?.rating ?? START_RATING,
      fighters: Object.fromEntries((f.data ?? []).map((x) => [x.archetype, [x.wins, x.losses, x.draws]])),
      recent: (h.data ?? []).map((x: any) => { const m = x.matches, one = m?.player_one_id === uid; return { result: x.match_result, fighter: (one ? m?.player_one_character : m?.player_two_character) ?? "", foe: (one ? m?.player_two_character : m?.player_one_character) ?? "", stage: m?.stage ?? "", mode: m?.mode ?? "", xp: x.xp, rating: x.rating_change, at: Date.parse(x.created_at) }; }) } });
  },
  record(m) {
    const xp = xpFor(m.result, m.rounds, m.mode);
    if (useAuth.getState().userId) { if (m.mode === "practice") return 0; setTimeout(() => void get().load(), 1500); return xp; } // the server has stored it
    const c = readLocal(), i = m.result === "win" ? 0 : m.result === "loss" ? 1 : 2, f = [...(c.fighters[m.archetype] ?? [0, 0, 0])] as [number, number, number]; f[i]++; const streak = i ? 0 : c.streak + 1;
    const next: Career = { ...c, xp: c.xp + xp, wins: c.wins + +(i === 0), losses: c.losses + +(i === 1), draws: c.draws + +(i === 2), streak, best: Math.max(c.best, streak), fighters: { ...c.fighters, [m.archetype]: f }, recent: [{ result: m.result, fighter: m.fighter, foe: m.foe, stage: m.stage, mode: m.mode, xp, at: Date.now() }, ...c.recent].slice(0, 20) };
    set({ career: next }); try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private mode */ } return xp;
  },
}));
export const favourites = (c: Career) => ARCHETYPES.filter((a) => c.fighters[a]).sort((a, b) => c.fighters[b]!.reduce((x, y) => x + y) - c.fighters[a]!.reduce((x, y) => x + y));

export interface Rank { place: number; username: string; rating: number; games: number; wins: number }
export async function loadBoard(): Promise<{ season: string; rows: Rank[] }> {
  if (!supabase) return { season: "", rows: [] };
  const [b, id] = await Promise.all([supabase.rpc("leaderboard", { p_limit: 50 }), supabase.rpc("current_season")]); if (b.error) throw new Error(b.error.message);
  const s = await supabase.from("seasons").select("name").eq("id", id.data ?? "").maybeSingle(); return { season: s.data?.name ?? "", rows: b.data as Rank[] };
}
