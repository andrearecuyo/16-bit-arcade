// node e2e/stills.mjs <out folder> [stage[:time] ...] : paints stage stills straight from the game code
import { writeFileSync, mkdirSync } from "node:fs";
import { URL_, launch } from "./lib.mjs";
const [out = "stills", ...want] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const b = await launch(), p = await b.newPage(); p.on("pageerror", (e) => console.log("ERR", e.message)); await p.goto(URL_ + "/icon.svg");
await p.goto(URL_);
const list = await p.evaluate(async (want) => { const s = await import("/src/game/stages.ts"), { STAGES } = await import("/@id/@p1/shared"); const r = []; for (const w of want.length ? want : STAGES) { const [id, time] = w.split(":"), t = performance.now(); const u = s.stageThumb(id, time); r.push([w.replace(":", "-"), u, Math.round(performance.now() - t)]); } return r; }, want);
for (const [n, u, ms] of list) { writeFileSync(`${out}/${n}.png`, Buffer.from(u.split(",")[1], "base64")); console.log(n, ms, "ms"); }
await b.close();
