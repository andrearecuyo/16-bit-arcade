import { afterAll, beforeAll, expect, it } from "vitest";
import { Client } from "@colyseus/sdk";
import { Cpu, Predictor, ROOM_FIGHT, type SnapMsg } from "@p1/shared";
import { createServer } from "../src/app.ts";

const PORT = 28000 + (process.pid % 900), url = `http://localhost:${PORT}`;
const server = createServer({ gracefullyShutdown: false });
beforeAll(async () => { await server.listen(PORT); });
afterAll(async () => { await server.gracefullyShutdown(false); });

it("two predicting clients play a whole best-of-three, agree on the winner, then rematch", async () => {
  const until = async (ok: () => unknown, ms: number) => { const t = Date.now(); while (!ok()) { if (Date.now() - t > ms) throw new Error("timed out"); await new Promise((r) => setTimeout(r, 20)); } };
  const a: any = await new Client(url).create(ROOM_FIGHT, { name: "a" }), b: any = await new Client(url).joinById(a.roomId, { name: "b" });
  const timers: NodeJS.Timeout[] = [];
  const pr = [a, b].map((r, i) => {
    const p = new Predictor(i as 0 | 1), cpu = new Cpu(i as 0 | 1, i ? "easy" : "hard", 40 + i);
    r.onMessage("snap", (m: SnapMsg) => p.receive(m)); r.onMessage("ping", () => r.send("pong"));
    timers.push(setInterval(() => { if (!p.now || r.state.phase !== "fighting") return; const bits = cpu.next(p.now); r.send("in", { s: p.local(bits), b: [bits] }); }, 16)); return p;
  });
  await until(() => a.state?.phase === "select" && b.state?.phase === "select", 3000);
  for (const r of [a, b]) r.send("select", { loadout: { archetype: r === a ? "titan" : "shadow" }, ready: true });
  await until(() => a.state.phase === "agree" && b.state.phase === "agree", 3000); a.send("agree", { ok: true }); b.send("agree", { ok: true });
  await until(() => a.state.phase === "starting", 3000); a.send("loaded"); b.send("loaded");
  await until(() => a.state.phase === "finished" && b.state.phase === "finished", 220000);
  expect(a.state.winner).toBe(b.state.winner); expect(pr[0].auth).toEqual(pr[1].auth); expect(Math.max(...pr[0].auth!.p.map((f) => f.wins))).toBe(2); expect(pr[0].auth!.winner).toBe(a.state.winner);
  console.log(`match: ${pr[0].auth!.tick} ticks, rollbacks ${pr.map((p) => p.rollbacks)}`);
  a.send("rematch"); await until(() => b.state.seats[0].rematch, 2000); expect(b.state.phase).toBe("finished"); b.send("rematch"); await until(() => a.state.phase === "starting", 2000); expect(a.state.matchNo).toBe(2);
  timers.forEach(clearInterval); await a.leave(); await b.leave();
}, 240000);
