// pnpm --filter @p1/shared balance [matches per pairing] : every fighter against every other, computer v computer.
// Prints win rates and which moves do the damage. Runs in parallel on worker threads.
import { availableParallelism } from "node:os";
import { fork } from "node:child_process";
import { fileURLToPath } from "node:url";
import { ARCHETYPES, Cpu, FIGHTERS, createFight, stepFight } from "../src/index.ts";
type Out = { w: Record<string, number>; pair: Record<string, number>; by: Record<string, number>; ticks: number; n: number };
const K = Number(process.argv[2] ?? 12), part = process.env.PART;
const pairs = ARCHETYPES.flatMap((a) => ARCHETYPES.filter((b) => b !== a).map((b) => [a, b] as const));
if (part) {
  const [i, of] = part.split("/").map(Number), o: Out = { w: {}, pair: {}, by: {}, ticks: 0, n: 0 }, add = (r: Record<string, number>, k: string, v = 1) => { r[k] = (r[k] ?? 0) + v; };
  pairs.forEach(([a, b], n) => { if (n % of !== i) return; for (let k = 0; k < K; k++) {
    const s = createFight(a, b), c = [new Cpu(0, "hard", 3 + k * 17), new Cpu(1, "hard", 9 + k * 31)]; let t = 0;
    while (s.phase !== "over" && t++ < 40000) { const ev: Parameters<typeof stepFight>[2] = [], hp = [s.p[0].hp, s.p[1].hp], act = [s.p[0].act, s.p[1].act]; stepFight(s, [c[0].next(s), c[1].next(s)], ev); for (const e of ev!) if ((e.type === "hit" || e.type === "heavy") && e.p >= 0) add(o.by, `${s.p[e.p].kind}:${e.id >= 100000 ? "shot" : act[e.p]}`, Math.max(0, hp[1 - e.p] - s.p[1 - e.p].hp)); }
    o.ticks += t; o.n++; if (s.winner >= 0) { const [x, y] = s.winner ? [b, a] : [a, b]; add(o.w, x); add(o.pair, `${x}>${y}`); } else { add(o.w, a, 0.5); add(o.w, b, 0.5); }
  } });
  process.send!(o);
} else {
  const n = Math.max(2, Math.min(8, availableParallelism() - 2));
  const outs = await Promise.all(Array.from({ length: n }, (_, i) => new Promise<Out>((ok, no) => { const c = fork(fileURLToPath(import.meta.url), process.argv.slice(2), { env: { ...process.env, PART: `${i}/${n}` } }); c.on("message", (m) => ok(m as Out)); c.on("error", no); c.on("exit", (code) => { if (code) no(new Error("exit " + code)); }); })));
  const sum = (k: "w" | "pair" | "by") => outs.reduce<Record<string, number>>((r, o) => { for (const [a, v] of Object.entries(o[k])) r[a] = (r[a] ?? 0) + v; return r; }, {}), w = sum("w"), pair = sum("pair"), by = sum("by"), games = K * 2 * (ARCHETYPES.length - 1);
  for (const a of ARCHETYPES) {
    const vs = ARCHETYPES.filter((b) => b !== a).map((b) => [b, (pair[`${a}>${b}`] ?? 0) / (2 * K)] as const).sort((x, y) => x[1] - y[1]);
    console.log(a.padEnd(10), `${Math.round((100 * (w[a] ?? 0)) / games)}%`.padEnd(5), `hp ${FIGHTERS[a].hp}`, `worst ${vs[0][0]} ${Math.round(vs[0][1] * 100)}%`, `best ${vs.at(-1)![0]} ${Math.round(vs.at(-1)![1] * 100)}%`, "|", Object.entries(by).filter(([k]) => k.startsWith(a + ":")).sort((x, y) => y[1] - x[1]).slice(0, 7).map(([k, v]) => `${k.split(":")[1]} ${Math.round(v / games)}`).join(" "));
  }
  console.log("average match", Math.round(outs.reduce((x, o) => x + o.ticks, 0) / outs.reduce((x, o) => x + o.n, 0) / 60), "s");
}
