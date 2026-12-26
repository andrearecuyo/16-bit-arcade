import { Client, type Room } from "@colyseus/sdk";
import { create } from "zustand";
import { ROOM_FIGHT, ROOM_QUEUE, sanitizeLoadout, type Loadout, type RoomPhase, type StageId } from "@p1/shared";
import { OnlineDriver } from "../game/driver.ts";
import { accessToken, playerName } from "../lib/supabase.ts";

const SERVER = (import.meta.env.VITE_GAME_SERVER_URL as string | undefined) || `${location.protocol}//${location.hostname}:2567`;
const client = new Client(SERVER);
export interface SeatView { sessionId: string; name: string; guest: boolean; occupied: boolean; connected: boolean; ready: boolean; agreed: boolean; loaded: boolean; rematch: boolean; loadout: string; stageVote: string; ping: number }
export interface LobbyView { phase: RoomPhase; code: string; isPrivate: boolean; stage: StageId | ""; time: string; countdown: number; paused: boolean; reconnectLeft: number; winner: number; notice: string; matchNo: number; seats: SeatView[] }
type Status = "idle" | "connecting" | "searching" | "found" | "timeout" | "in-room" | "lost";
interface Online { status: Status; error: string; waiting: number; lobby: LobbyView | null; me: 0 | 1; driver: OnlineDriver | null; dropped: boolean; roomId: string }
const INIT: Online = { status: "idle", error: "", waiting: 0, lobby: null, me: 0, driver: null, dropped: false, roomId: "" };
export const useOnline = create<Online>(() => INIT);
const set = useOnline.setState, get = useOnline.getState;

let room: Room<any, any> | null = null, queue: Room<any, any> | null = null, attempt = 0;
const TOKEN = "p1.reconnect";
const keep = (t: string | null) => { try { t ? sessionStorage.setItem(TOKEN, t) : sessionStorage.removeItem(TOKEN); } catch { /* private mode */ } };
const auth = async () => { const t = await accessToken(); (client.auth as any).token = t ?? null; return { name: playerName() }; };
const explain = (e: unknown) => { const m = String((e as Error)?.message ?? e); return /not found|no rooms|invalid|locked|full|4212|4214|already/i.test(m) ? "ROOM NOT FOUND OR ALREADY FULL" : /origin/i.test(m) ? "THIS SITE IS NOT ALLOWED ON THE GAME SERVER" : "CANNOT REACH THE GAME SERVER"; };

export const parseLoadout = (s: string): Loadout | null => { try { return s ? (JSON.parse(s) as Loadout) : null; } catch { return null; } };

function enter(r: Room<any, any>) {
  room = r; keep(r.reconnectionToken);
  r.reconnection.maxRetries = 40; r.reconnection.maxDelay = 1500; r.reconnection.minUptime = 0;
  r.onMessage("ping", () => r.send("pong")); r.onMessage("snap", () => { /* read by the driver */ });
  r.onStateChange((st: any) => {
    if (room !== r) return; const lobby = st.toJSON() as LobbyView; if (!lobby.seats) return; lobby.seats = lobby.seats.map((s) => ({ ...s }));
    const me = Math.max(0, lobby.seats.findIndex((s) => s.sessionId === r.sessionId)) as 0 | 1, old = get(); let driver = old.driver;
    const active = lobby.phase === "starting" || lobby.phase === "fighting";
    if (active && (!driver || old.lobby?.matchNo !== lobby.matchNo)) { driver?.dispose(); const l = lobby.seats.map((s) => parseLoadout(s.loadout) ?? sanitizeLoadout({})) as [Loadout, Loadout]; driver = new OnlineDriver(r, me, l, [lobby.seats[0].name, lobby.seats[1].name], lobby.stage as StageId, lobby.time); }
    if (lobby.phase === "select" || lobby.phase === "agree" || lobby.phase === "waiting") { driver?.dispose(); driver = null; }
    if (driver) driver.paused = lobby.paused || get().dropped;
    set({ lobby, me, driver, roomId: r.roomId, status: "in-room", error: "" });
  });
  r.onDrop(() => { set({ dropped: true }); const d = get().driver; if (d) d.paused = true; });
  r.onReconnect(() => { keep(r.reconnectionToken); set({ dropped: false }); const d = get().driver; if (d) d.paused = !!get().lobby?.paused; });
  r.onLeave(() => { if (room !== r) return; room = null; keep(null); get().driver?.dispose(); set({ ...INIT, status: "lost", error: "CONNECTION TO THE MATCH WAS LOST" }); });
  set({ status: "in-room", dropped: false });
}
async function run(f: () => Promise<Room<any, any>>) { const n = ++attempt; set({ ...INIT, status: "connecting" }); try { const r = await f(); if (n !== attempt) { void r.leave(); return; } enter(r); } catch (e) { if (n === attempt) set({ ...INIT, error: explain(e) }); } }

export const createRoom = () => run(async () => client.create(ROOM_FIGHT, await auth()));
export const joinRoom = (code: string) => run(async () => client.joinById(code.trim().toUpperCase(), await auth()));
export async function findMatch() {
  const n = ++attempt; set({ ...INIT, status: "connecting" });
  try {
    const q = await client.joinOrCreate(ROOM_QUEUE, await auth()); if (n !== attempt) { void q.leave(); return; } queue = q; q.reconnection.enabled = false;
    q.onMessage("status", (m: { status: string; waiting?: number }) => { if (n !== attempt) return; if (m.status === "searching" && get().status !== "found") set({ status: "searching", waiting: m.waiting ?? 0 }); if (m.status === "found") set({ status: "found" }); if (m.status === "timeout") set({ status: "timeout" }); if (m.status === "replaced") set({ ...INIT, error: "YOU ARE ALREADY SEARCHING IN ANOTHER WINDOW" }); });
    q.onMessage("match", async (seat: any) => { if (n !== attempt) return; try { const r = await client.consumeSeatReservation(seat); queue = null; void q.leave(); if (n !== attempt) { void r.leave(); return; } enter(r); } catch (e) { set({ ...INIT, error: explain(e) }); } });
    q.onLeave(() => { if (n === attempt && ["searching", "connecting"].includes(get().status) && queue === q) set({ ...INIT, error: "MATCHMAKING WAS INTERRUPTED" }); });
    set({ status: "searching" });
  } catch (e) { if (n === attempt) set({ ...INIT, error: explain(e) }); }
}
export async function leaveOnline() { attempt++; const r = room, q = queue; room = queue = null; keep(null); get().driver?.dispose(); set(INIT); await Promise.allSettled([r?.leave(), q?.leave()]); }
/** After a page refresh: take the old seat back if the server still holds it. */
export async function resumeOnline(): Promise<boolean> { let t: string | null = null; try { t = sessionStorage.getItem(TOKEN); } catch { /* private mode */ } if (!t) return false; const n = ++attempt; try { const r = await client.reconnect(t); if (n !== attempt) return false; enter(r); return true; } catch { keep(null); return false; } }
export const sendRoom = (type: "select" | "unready" | "agree" | "loaded" | "rematch" | "lobby", payload?: unknown) => room?.send(type, payload);
export const inviteLink = (code: string) => `${location.origin}${import.meta.env.BASE_URL}?room=${code}`;
