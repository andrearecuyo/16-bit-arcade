import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Client, type Room } from "@colyseus/sdk";
import { CODE_RE, IN, Predictor, ROOM_FIGHT, ROOM_QUEUE, unpackFight, type SnapMsg } from "@p1/shared";
import { createServer } from "../src/app.ts";

const PORT = 27000 + (process.pid % 900), url = `http://localhost:${PORT}`;
const server = createServer({ gracefullyShutdown: false });
beforeAll(async () => { await server.listen(PORT); });
afterAll(async () => { await server.gracefullyShutdown(false); });

const until = async (ok: () => unknown, ms = 9000, what = "condition") => { const t = Date.now(); while (!ok()) { if (Date.now() - t > ms) throw new Error(`timed out: ${what}`); await new Promise((r) => setTimeout(r, 10)); } };
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
interface P { room: Room<any, any>; snaps: SnapMsg[]; st: () => any; fight: () => ReturnType<typeof unpackFight> }
const wrap = (room: Room<any, any>): P => { const snaps: SnapMsg[] = []; room.onMessage("snap", (m: SnapMsg) => { snaps.push(m); }); room.onMessage("ping", () => room.send("pong")); return { room, snaps, st: () => room.state, fight: () => unpackFight(snaps.at(-1)!.s) }; };
const pair = async () => { const a = wrap(await new Client(url).create(ROOM_FIGHT, { name: "ann" })); const b = wrap(await new Client(url).joinById(a.room.roomId, { name: "bob" })); await until(() => a.st()?.phase === "select" && b.st()?.phase === "select"); return [a, b] as const; };
const agree = async (a: P, b: P) => { await until(() => a.st().phase === "agree" && b.st().phase === "agree", 9000, "setup offered"); a.room.send("agree", { ok: true }); b.room.send("agree", { ok: true }); await until(() => a.st().phase === "starting" && b.st().phase === "starting", 9000, "both agreed"); };
const begin = async (a: P, b: P, x = "player1", y = "titan") => {
  a.room.send("select", { loadout: { archetype: x }, stage: "neon", ready: true }); b.room.send("select", { loadout: { archetype: y }, stage: "neon", ready: true });
  await agree(a, b); a.room.send("loaded"); b.room.send("loaded"); await until(() => a.st().phase === "fighting" && a.snaps.length && b.snaps.length);
};
const live = (p: P) => until(() => p.fight().phase === "fight", 6000, "round live");
const hold = async (p: P, bits: number, n: number, from: number) => { for (let i = 1; i <= n; i++) { p.room.send("in", { s: from + i, b: [bits] }); await wait(15); } return from + n; };

describe.concurrent("online", () => {
  it("private room: code, lobby, select, same stage, fight, forfeit", async () => {
    const [a, b] = await pair();
    expect(a.room.roomId).toMatch(CODE_RE); expect(a.st().isPrivate).toBe(true); expect(a.st().seats[1].name).toBe("bob");
    a.room.send("select", { loadout: { archetype: "shadow" }, stage: "dragon", ready: true }); await until(() => b.st().seats[0].ready); expect(b.st().phase).toBe("select");
    b.room.send("select", { loadout: { archetype: "shadow" }, stage: "dragon", ready: true }); await agree(a, b); expect([a.st().stage, b.st().stage]).toEqual(["dragon", "dragon"]);
    a.room.send("loaded"); b.room.send("loaded"); await until(() => a.st().phase === "fighting");
    await b.room.leave(); await until(() => a.st().phase === "finished"); expect(a.st().winner).toBe(0); expect(a.st().notice).toContain("LEFT"); await a.room.leave();
  }, 20000);
  it("nothing starts until both accept the same setup, and either side can reopen it", async () => {
    const [a, b] = await pair(), pick = (p: P, archetype: string, stage: string) => p.room.send("select", { loadout: { archetype }, stage, ready: true });
    a.room.send("agree", { ok: true }); pick(a, "zahara", "random"); pick(b, "marina", "petra"); await until(() => a.st().phase === "agree" && b.st().phase === "agree");
    expect([a.st().stage, b.st().stage]).toEqual(["petra", "petra"]); expect(a.st().time).toBe(b.st().time); expect(a.st().seats[0].agreed).toBe(false);
    a.room.send("agree", { ok: true }); a.room.send("select", { loadout: { archetype: "titan" }, ready: true }); a.room.send("loaded"); await until(() => b.st().seats[0].agreed); await wait(200); expect(b.st().phase).toBe("agree"); expect(b.st().seats[0].loadout).toContain("zahara");
    b.room.send("agree", { ok: false }); await until(() => a.st().phase === "select"); expect(a.st().notice).toContain("bob WANTS"); expect(a.st().seats[0].ready || a.st().seats[0].agreed).toBe(false);
    pick(a, "zero", "empire"); pick(b, "draeven", "empire"); await agree(a, b); expect(b.st().stage).toBe("empire"); expect(JSON.parse(b.st().seats[0].loadout).archetype).toBe("zero"); await a.room.leave(); await b.room.leave();
  }, 20000);
  it("wrong codes and third players are refused", async () => {
    await expect(new Client(url).joinById("ZZZZZZ", {})).rejects.toThrow();
    const [a, b] = await pair(); await expect(new Client(url).joinById(a.room.roomId, {})).rejects.toThrow(); await a.room.leave(); await b.room.leave();
  });
  it("private rooms never show up in public joins", async () => {
    const a = await new Client(url).create(ROOM_FIGHT, {}); const b = await new Client(url).joinOrCreate(ROOM_FIGHT, {}); expect(b.roomId).not.toBe(a.roomId); await a.leave(); await b.leave();
  });
  it("matchmaking pairs four strangers into two rooms", async () => {
    const got = await Promise.all([1, 2, 3, 4].map(async (n) => {
      const c = new Client(url), q = await c.joinOrCreate(ROOM_QUEUE, { name: `q${n}` }); q.onMessage("status", () => {});
      const seat: any = await new Promise((r) => q.onMessage("match", r)); const room = await c.consumeSeatReservation<any>(seat); room.onMessage("ping", () => {}); await q.leave(); await until(() => room.state?.phase === "select"); return room;
    }));
    const ids = got.map((r) => r.roomId); expect(new Set(ids).size).toBe(2); expect(got[0].state.isPrivate).toBe(false); expect(got[0].state.code).toBe("");
    await Promise.all(got.map((r) => r.leave()));
  });
  it("server owns movement, hits and health; both clients see the same thing", async () => {
    const [a, b] = await pair(); await begin(a, b); await live(a); const x0 = a.fight().p[0].x;
    // Cheating attempts: fake state messages, junk input, 32 inputs per packet.
    a.room.send("health", { hp: 999 }); a.room.send("in", { s: 1, b: [9999] }); a.room.send("in", "junk");
    for (let k = 0; k < 6; k++) a.room.send("in", { s: 32 * (k + 1), b: Array(32).fill(IN.RIGHT) });
    const t0 = a.fight().tick; await wait(250); const moved = a.fight().p[0].x - x0, ticks = a.fight().tick - t0 + 4; expect(moved).toBeGreaterThan(5); expect(moved).toBeLessThanOrEqual(ticks * 2.31);
    let seq = await hold(a, IN.RIGHT, 70, a.snaps.at(-1)!.a[0] + a.snaps.at(-1)!.q[0]);
    const hp = b.fight().p[1].hp; seq = await hold(a, IN.HP, 3, seq); seq = await hold(a, 0, 30, seq); await wait(80);
    expect(b.fight().p[1].hp).toBeLessThan(hp); expect(b.fight().p[1].hp).toBeGreaterThan(hp - 20); expect(a.fight().p[0].en).toBeGreaterThan(8);
    const n = Math.min(a.snaps.length, b.snaps.length); const ma = new Map(a.snaps.map((s) => [s.s[0], JSON.stringify(s.s)])); let same = 0; for (const s of b.snaps) if (ma.has(s.s[0])) { expect(JSON.stringify(s.s)).toBe(ma.get(s.s[0])); same++; } expect(same).toBeGreaterThan(n * 0.8);
    await a.room.leave(); await b.room.leave();
  }, 25000);
  it("a dropped player pauses the fight, reconnects, and play goes on", async () => {
    const [a, b] = await pair(); await begin(a, b); await live(a); await wait(1200);
    b.room.reconnection.minUptime = 0; b.room.reconnection.minDelay = 700; b.room.reconnection.delay = 700;
    const token = b.room.reconnectionToken; (b.room.connection.transport as any).ws.close(4010);
    await until(() => a.st().paused, 5000, "pause"); const tick = a.fight().tick; expect(a.st().seats[1].connected).toBe(false); await wait(200); expect(a.fight().tick).toBe(tick);
    await until(() => !a.st().paused, 8000, "resume"); expect(a.st().seats[1].connected).toBe(true); await wait(200); expect(a.fight().tick).toBeGreaterThan(tick);
    expect(token).toBeTruthy(); const pr = new Predictor(1); pr.receive(b.snaps.at(-1)!); expect(pr.auth!.tick).toBeGreaterThanOrEqual(tick);
    await a.room.leave(); await b.room.leave();
  }, 30000);
  it("a page refresh can take its seat back with the token", async () => {
    const [a, b] = await pair(); await begin(a, b); await live(a);
    const token = b.room.reconnectionToken; b.room.reconnection.enabled = false; (b.room.connection.transport as any).ws.close(4010); await until(() => a.st().paused);
    const back = wrap(await new Client(url).reconnect(token)); await until(() => back.snaps.length && !a.st().paused); expect(back.st().seats[1].sessionId).toBe(back.room.sessionId);
    await expect(new Client(url).reconnect(token)).rejects.toThrow(); await a.room.leave(); await back.room.leave();
  }, 30000);
});
