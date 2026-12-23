import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env } from "./env.ts";

export interface Identity { userId: string; name: string }
export interface MatchStart { roomId: string; players: [Identity, Identity]; characters: [string, string]; stage: string; mode: "public" | "private" }

const db: SupabaseClient | null = env.supabaseUrl && env.supabaseServiceKey
  ? createClient(env.supabaseUrl, env.supabaseServiceKey, { auth: { persistSession: false, autoRefreshToken: false } }) : null;
export const dbEnabled = !!db;
const warn = (what: string, e: unknown) => console.error(`[db] ${what}:`, (e as Error)?.message ?? e);

/** Confirms a login token with Supabase. Returns null for guests and for invalid tokens. */
export async function verifyToken(token?: string): Promise<Identity | null> {
  if (!db || !token) return null;
  const { data, error } = await db.auth.getUser(token);
  if (error || !data.user) return null;
  const { data: p } = await db.from("profiles").select("username").eq("id", data.user.id).maybeSingle();
  return { userId: data.user.id, name: p?.username ?? "PLAYER" };
}

/** Persistence never blocks or breaks a fight: failures are logged and the match goes on. */
export async function recordStart(m: MatchStart): Promise<string | null> {
  if (!db) return null;
  try {
    const { data, error } = await db.from("matches").insert({
      room_id: m.roomId, player_one_id: m.players[0].userId || null, player_two_id: m.players[1].userId || null,
      player_one_character: m.characters[0], player_two_character: m.characters[1], stage: m.stage, mode: m.mode, match_status: "in_progress",
    }).select("id").single();
    if (error) throw error;
    return data.id as string;
  } catch (e) { warn("match start", e); return null; }
}
export async function recordEnd(id: string, players: [Identity, Identity], winner: number, rounds: [number, number], status: "completed" | "forfeit" | "abandoned"): Promise<void> {
  if (!db) return;
  try {
    const { error } = await db.from("matches").update({ winner_id: winner >= 0 ? players[winner].userId || null : null, match_status: status, finished_at: new Date().toISOString() }).eq("id", id);
    if (error) throw error;
    const rows = players.flatMap((p, i) => (p.userId ? [{ match_id: id, player_id: p.userId, rounds_won: rounds[i], match_result: winner < 0 ? "draw" : winner === i ? "win" : "loss" }] : []));
    if (rows.length) { const r = await db.from("match_history").insert(rows); if (r.error) throw r.error; }
  } catch (e) { warn("match end", e); }
}
