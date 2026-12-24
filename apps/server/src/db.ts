import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { START_RATING, xpFor } from "@p1/shared";
import { env } from "./env.ts";

export interface Identity { userId: string; name: string; /** ranked rating this season */ rating?: number; xp?: number; unlocked?: string[] }
export interface MatchStart { roomId: string; players: [Identity, Identity]; characters: [string, string]; stage: string; time: string; mode: "public" | "private" }

const db: SupabaseClient | null = env.supabaseUrl && env.supabaseServiceKey
  ? createClient(env.supabaseUrl, env.supabaseServiceKey, { auth: { persistSession: false, autoRefreshToken: false } }) : null;
export const dbEnabled = !!db;
const warn = (what: string, e: unknown) => console.error(`[db] ${what}:`, (e as Error)?.message ?? e);

/** Confirms a login token with Supabase. Returns null for guests and for invalid tokens. */
export async function verifyToken(token?: string): Promise<Identity | null> {
  if (!db || !token) return null;
  const { data, error } = await db.auth.getUser(token);
  if (error || !data.user) return null;
  const id = data.user.id, season = (await db.rpc("current_season")).data as string | null;
  const [{ data: p }, { data: r }, { data: x }, { data: u }] = await Promise.all([db.from("profiles").select("username").eq("id", id).maybeSingle(), db.from("ratings").select("rating").eq("player_id", id).eq("season_id", season ?? "").maybeSingle(), db.from("player_progress").select("xp").eq("player_id", id).maybeSingle(), db.from("player_unlocks").select("item").eq("player_id", id)]);
  return { userId: id, name: p?.username ?? "PLAYER", rating: r?.rating ?? START_RATING, xp: x?.xp ?? 0, unlocked: (u ?? []).map((i) => i.item as string) };
}

/** Persistence never blocks or breaks a fight: failures are logged and the match goes on. */
export async function recordStart(m: MatchStart): Promise<string | null> {
  if (!db) return null;
  try {
    const { data, error } = await db.from("matches").insert({
      room_id: m.roomId, player_one_id: m.players[0].userId || null, player_two_id: m.players[1].userId || null,
      player_one_character: m.characters[0], player_two_character: m.characters[1], stage: m.stage, time_of_day: m.time, mode: m.mode, ranked: m.mode === "public" && !!m.players[0].userId && !!m.players[1].userId && m.players[0].userId !== m.players[1].userId, match_status: "in_progress",
    }).select("id").single();
    if (error) throw error;
    return data.id as string;
  } catch (e) { warn("match start", e); return null; }
}
/** One database call stores the result, experience, records and rating together, so they can never disagree. */
export async function recordEnd(id: string, winner: number, rounds: [number, number], status: "completed" | "forfeit" | "abandoned", fighters: { archetype: string; costume: string }[], mode: "public" | "private"): Promise<void> {
  if (!db) return;
  try {
    const xp = [0, 1].map((i) => xpFor(winner < 0 ? "draw" : winner === i ? "win" : "loss", rounds[i], mode));
    const { error } = await db.rpc("record_result", { p_match: id, p_status: status, p_winner: winner, p_rounds: rounds, p_archetypes: fighters.map((f) => f.archetype), p_costumes: fighters.map((f) => f.costume), p_xp: xp });
    if (error) throw error;
  } catch (e) { warn("match end", e); }
}
