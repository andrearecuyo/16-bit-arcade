import { randomInt, randomBytes } from "node:crypto";
import { Room, ServerError, matchMaker, type AuthContext, type Client } from "@colyseus/core";
import {
  CODE_CHARS, InputQueue, RECONNECT_SECONDS, STAGES, STAGE_INFO, TICK_RATE, cleanName, createFight, fighterUnlocked, defaultLoadout, packFight, sanitizeLoadout, stepFight,
  type FightEvent, type FightState, type Loadout, type RoomPhase, type SnapMsg, type StageId,
} from "@p1/shared";
import { recordEnd, recordStart, verifyToken, type Identity } from "./db.ts";
import { env, originAllowed } from "./env.ts";
import { LobbyState, Seat } from "./state.ts";

/** Proves a room was opened by our own queue. Client-made rooms are always private. */
export const INTERNAL_KEY = process.env.INTERNAL_KEY || randomBytes(24).toString("hex");
const COUNTDOWN = 3, LOAD_LIMIT = 15, PAUSE_BUDGET = 45, SNAP_EVERY = 2;
const SHEET_HOST = env.supabaseUrl ? `${env.supabaseUrl}/storage/v1/object/public/` : "";

export async function authenticate(options: any, ctx: AuthContext): Promise<Identity> {
  if (!originAllowed(ctx.headers?.get?.("origin"))) throw new ServerError(403, "Origin not allowed");
  const user = await verifyToken(ctx.token);
  return user ?? { userId: "", name: cleanName(options?.name, `GUEST-${randomInt(1000, 9999)}`) };
}

export class FightRoom extends Room<{ state: LobbyState }> {
  maxClients = 2;
  maxMessagesPerSecond = 240;
  seatReservationTimeout = 15;
  state = new LobbyState();

  private fight: FightState | null = null;
  private queues: [InputQueue, InputQueue] = [new InputQueue(), new InputQueue()];
  private loadouts: [Loadout, Loadout] = [defaultLoadout("player1"), defaultLoadout("player1")];
  private who: [Identity, Identity] = [{ userId: "", name: "" }, { userId: "", name: "" }];
  private events: FightEvent[] = [];
  private wait = 0;
  private pauseUsed: [number, number] = [0, 0];
  private matchId: Promise<string | null> = Promise.resolve(null);
  private pingSent = 0;

  async onCreate(options: any) {
    const queued = options?.key === INTERNAL_KEY;
    this.state.isPrivate = !queued;
    if (!queued) {
      this.roomId = await freeCode();
      this.state.code = this.roomId;
      await this.setPrivate(true);
    }
    this.state.seats.push(new Seat(), new Seat());

    const on = (type: string, fn: (i: 0 | 1, m: any, c: Client) => void) => this.onMessage(type, (c, m) => { const i = this.seatOf(c); if (i >= 0) fn(i as 0 | 1, m, c); });
    on("in", (i, m) => { if (this.fight && this.state.phase === "fighting" && !this.state.paused) this.queues[i].push(m); });
    on("sync", (i, m) => this.queues[i].reset(Number.isInteger(m?.seq) && m.seq >= 0 ? m.seq : 0));
    on("select", (i, m) => this.select(i, m));
    on("unready", (i) => { if (this.state.phase === "select") this.state.seats[i].ready = false; });
    on("agree", (i, m) => {
      if (this.state.phase !== "agree") return;
      if (m?.ok !== true) { this.toSelect(`${this.state.seats[i].name} WANTS TO CHANGE THE SETUP`); return; }
      this.state.seats[i].agreed = true;
      this.startIfAgreed();
    });
    on("loaded", (i) => { if (this.state.phase === "starting") this.state.seats[i].loaded = true; });
    on("rematch", (i) => {
      if (this.state.phase !== "finished" || !this.full) return;
      this.state.seats[i].rematch = true;
      if (this.state.seats.every((s) => s.rematch)) this.start(); // both already agreed to this setup
    });
    on("lobby", () => { if (this.state.phase === "finished") this.full ? this.toSelect() : this.toWaiting(this.state.notice); });
    on("pong", (i) => { this.state.seats[i].ping = Math.min(9999, Math.round(performance.now() - this.pingSent)); });
    this.onMessage("*", () => { /* unknown messages are ignored */ });

    this.setFixedTimestep(() => this.tick(), TICK_RATE);
    this.clock.setInterval(() => this.second(), 1000);
  }

  onAuth(_c: Client, options: any, ctx: AuthContext) { return authenticate(options, ctx); }

  onJoin(client: Client, _options: any, auth: Identity) {
    const i = this.state.seats.findIndex((s) => !s.occupied) as 0 | 1;
    if (i < 0) throw new ServerError(4100, "Room is full");
    const s = this.state.seats[i];
    this.clearSeat(i);
    s.sessionId = client.sessionId; s.name = auth.name; s.guest = !auth.userId; s.occupied = s.connected = true;
    this.who[i] = auth; this.state.notice = "";
    if (this.full) this.toSelect();
  }

  onDrop(client: Client) {
    const i = this.seatOf(client);
    if (i < 0) return;
    this.state.seats[i].connected = false;
    this.queues[i].clearHeld();
    if (this.state.phase === "fighting") this.state.paused = true;
    this.updateReconnectLeft();
    this.allowReconnection(client, Math.max(1, Math.min(RECONNECT_SECONDS, PAUSE_BUDGET - this.pauseUsed[i]))).catch(() => { /* onLeave handles it */ });
  }
  onReconnect(client: Client) {
    const i = this.seatOf(client);
    if (i < 0) return;
    this.state.seats[i].connected = true;
    this.queues[i].reset();
    if (this.state.seats.every((s) => !s.occupied || s.connected)) { this.state.paused = false; this.state.reconnectLeft = 0; }
    this.startIfAgreed();
    if (this.fight) client.send("snap", this.snapshot([]));
  }

  onLeave(client: Client) {
    const i = this.seatOf(client);
    if (i < 0) return;
    const name = this.state.seats[i].name, phase = this.state.phase as RoomPhase;
    if ((phase === "fighting" || phase === "starting") && this.full) this.finish(1 - i, "forfeit", `${name} LEFT THE MATCH`);
    this.clearSeat(i as 0 | 1);
    this.state.seats.forEach((s) => (s.rematch = false));
    if (phase === "select" || phase === "agree") this.toWaiting(`${name} LEFT`);
    else if (phase === "finished") this.state.notice = `${name} LEFT`;
  }

  onDispose() { if (this.state.phase === "fighting") void this.persistEnd(-1, "abandoned"); }

  // ---------- lobby ----------
  private get full() { return this.state.seats.every((s) => s.occupied); }
  private seatOf(c: Client) { return this.state.seats.findIndex((s) => s.occupied && s.sessionId === c.sessionId); }
  private clearSeat(i: 0 | 1) {
    const s = this.state.seats[i];
    s.sessionId = s.name = s.loadout = s.stageVote = ""; s.occupied = s.connected = s.ready = s.agreed = s.loaded = s.rematch = false; s.ping = 0;
    this.pauseUsed[i] = 0;
  }
  private toWaiting(notice = "") {
    this.fight = null; this.state.phase = "waiting"; this.state.notice = notice; this.state.paused = false;
    this.state.seats.forEach((s) => { s.ready = s.agreed = s.loaded = s.rematch = false; });
  }
  private toSelect(notice = "") { this.toWaiting(notice); this.state.phase = "select"; }

  private select(i: 0 | 1, m: any) {
    if (this.state.phase !== "select" && this.state.phase !== "waiting") return;
    const l = sanitizeLoadout(m?.loadout, SHEET_HOST), s = this.state.seats[i];
    this.loadouts[i] = l; s.loadout = JSON.stringify(l);
    s.stageVote = m?.stage === "random" || STAGES.includes(m?.stage) ? m.stage : "";
    const open = fighterUnlocked(l.archetype, { xp: this.who[i].xp ?? 0, unlocked: this.who[i].unlocked ?? [] });
    s.ready = m?.ready === true && this.state.phase === "select" && open;
    if (m?.ready === true && !open) this.state.notice = `${l.name} IS STILL LOCKED FOR ${s.name}`;
    if (this.full && this.state.seats.every((x) => x.ready)) this.propose();
  }

  // ---------- match ----------
  /** Both are ready: put one complete setup on the table. Nothing starts until both say yes to it. */
  private propose() {
    const votes = this.state.seats.map((s) => s.stageVote).filter((v) => v && v !== "random") as StageId[], stage = votes.length ? votes[randomInt(votes.length)] : STAGES[randomInt(STAGES.length)], times = STAGE_INFO[stage].times;
    this.state.stage = stage; this.state.time = times[randomInt(times.length)]; this.state.notice = "";
    this.state.seats.forEach((s) => (s.agreed = false)); this.state.phase = "agree";
  }
  private startIfAgreed() { if (this.state.phase === "agree" && this.state.seats.every((s) => s.agreed && s.connected)) this.start(); }
  private start() {
    this.state.seats.forEach((s) => { s.loaded = false; s.rematch = false; });
    this.state.winner = -1; this.state.notice = ""; this.state.matchNo++; this.state.countdown = COUNTDOWN; this.state.phase = "starting";
    this.wait = 0; this.pauseUsed = [0, 0]; this.fight = null;
  }
  private begin() {
    this.fight = createFight(this.loadouts[0].archetype, this.loadouts[1].archetype);
    this.queues.forEach((q) => q.reset());
    this.events = [];
    this.state.phase = "fighting";
    this.state.paused = !this.state.seats.every((s) => s.connected);
    this.updateReconnectLeft();
    this.matchId = recordStart({
      roomId: this.roomId, players: [{ ...this.who[0] }, { ...this.who[1] }], characters: [this.loadouts[0].name, this.loadouts[1].name], stage: this.state.stage, time: this.state.time, mode: this.state.isPrivate ? "private" : "public",
    });
    this.broadcast("snap", this.snapshot([]));
  }
  private tick() {
    const f = this.fight;
    if (!f || this.state.phase !== "fighting" || this.state.paused) return;
    stepFight(f, [this.queues[0].take(), this.queues[1].take()], this.events);
    if (f.tick % SNAP_EVERY === 0 || f.phase === "over") { this.broadcast("snap", this.snapshot(this.events)); this.events = []; }
    if (f.phase === "over") this.finish(f.winner, "completed");
  }
  private snapshot(e: FightEvent[]): SnapMsg {
    const [a, b] = this.queues;
    return { s: packFight(this.fight!), a: [a.seq, b.seq], h: [a.held, b.held], q: [a.depth, b.depth], e };
  }
  /** The only place a match result is decided. */
  private finish(winner: number, status: "completed" | "forfeit", notice = "") {
    const played = this.state.phase === "fighting";
    this.state.winner = winner; this.state.notice = notice; this.state.paused = false; this.state.countdown = 0;
    this.state.phase = "finished";
    if (played) void this.persistEnd(winner, status);
  }
  private async persistEnd(winner: number, status: "completed" | "forfeit" | "abandoned") {
    const rounds: [number, number] = [this.fight?.p[0].wins ?? 0, this.fight?.p[1].wins ?? 0];
    const fighters = this.loadouts.map((l) => ({ archetype: l.archetype, costume: l.costume })), mode = this.state.isPrivate ? "private" : "public", id = await this.matchId;
    if (id) await recordEnd(id, winner, rounds, status, fighters, mode);
  }

  private updateReconnectLeft() {
    const left = this.state.seats.map((s, i) => (s.occupied && !s.connected ? Math.min(RECONNECT_SECONDS, PAUSE_BUDGET - this.pauseUsed[i]) : 0));
    this.state.reconnectLeft = Math.max(0, ...left);
  }
  private second() {
    this.pingSent = performance.now(); this.broadcast("ping");
    this.state.seats.forEach((s, i) => { if (s.occupied && !s.connected) this.pauseUsed[i]++; });
    if (this.state.reconnectLeft > 0) this.state.reconnectLeft--;
    if (this.state.phase !== "starting") return;
    this.wait++;
    const loaded = this.state.seats.every((s) => s.loaded);
    if (loaded || this.wait >= LOAD_LIMIT) { if (this.state.countdown > 0) this.state.countdown--; if (this.state.countdown === 0) this.begin(); }
  }
}

async function freeCode(): Promise<string> {
  for (;;) {
    const code = Array.from({ length: 6 }, () => CODE_CHARS[randomInt(CODE_CHARS.length)]).join("");
    if (!(await matchMaker.query({ roomId: code })).length) return code;
  }
}
