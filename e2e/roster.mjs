// Every fighter in a real practice fight: special and ultimate are used with the keyboard, on a different stage each time.  node e2e/roster.mjs [FIGHTER…] runs only those.
import { btn, check, launch, open, shot, URL_ } from "./lib.mjs";
const F = ["PLAYER 1", "KAGE", "TITAN", "PHOENIX", "FROST", "VOLT", "RYUJI", "SERAPHINA", "ZAHARA", "DRAEVEN", "MARINA", "ZERO"], S = ["DRAGON'S PASSAGE", "THE LOST KINGDOM", "ARENA OF CHAMPIONS", "CLOUD KINGDOM", "TEMPLE OF THE SUN", "MOONLIT SANCTUARY", "HEAVENLY SUMMIT", "FORGOTTEN EMPIRE", "SAKURA TEMPLE", "NEON DISTRICT", "DRAGON ARENA"], K = ["ORIGINAL", "ELITE", "LEGENDARY"];
const only = process.argv.slice(2);
const b = await launch(); let bad = 0;
const live = (p) => p.waitForFunction(() => window.__p1?.driver?.truth?.()?.phase === "fight" && window.__p1.driver.me === 0, null, { timeout: 30000 });
async function lane(n) {
  const p = await open(b, "T" + n);
  for (let i = n; i < F.length; i += 3) if (!only.length || only.includes(F[i])) try {
    await p.goto(URL_); await btn(p, "PRACTICE MODE").click(); const one = p.locator(".side.s0"); await p.getByRole("option", { name: F[i], exact: true }).click(); await one.getByRole("radiogroup", { name: "Costume" }).getByRole("radio", { name: K[i % 3], exact: true }).click(); await btn(p, "DUMMY").click(); await btn(p, "PLAYER 1 READY").click(); await p.getByRole("option", { name: F[(i + 5) % 12], exact: true }).click(); await btn(p, "OPPONENT READY").click(); await btn(p, S[i % S.length]).click(); await btn(p, "START FIGHT").click(); await live(p);
    await p.evaluate(() => { window.__acts = new Set(); window.__w = setInterval(() => window.__acts.add(window.__p1.driver.s.p[0].act), 8); }); await p.keyboard.press("h", { delay: 60 }); await p.waitForFunction(() => window.__acts.has("t1"), null, { timeout: 5000 }); await p.waitForFunction(() => window.__p1.driver.s.p[0].act === "idle", null, { timeout: 9000 });
    for (const [key, move] of [["Space", "sp"], ["o", "ult"]]) {
      await p.evaluate(() => { const s = window.__p1.driver.s; s.p[0].en = 100; s.p[0].x = 310; s.p[1].x = 385; s.p[1].hp = 150; window.__acts = new Set(); clearInterval(window.__w); window.__w = setInterval(() => window.__acts.add(window.__p1.driver.s.p[0].act), 8); }); await p.waitForTimeout(120); await p.keyboard.press(key, { delay: 60 });
      if (F[i] === "DRAEVEN" && move === "sp") await p.waitForTimeout(500); // a counter: it needs an attack, tested in the engine
      else await p.waitForFunction(() => window.__p1.driver.s.p[1].hp < 150, null, { timeout: 5000 });
      if (move === "ult") { await p.waitForTimeout(60); await shot(p, `ult-${String(i).padStart(2, "0")}`); }
      const acts = await p.evaluate(() => [...window.__acts]); if (!acts.includes(move)) throw new Error(`${move} never started`); await p.waitForFunction(() => window.__p1.driver.s.p[0].act === "idle" && window.__p1.driver.s.p[1].act === "idle", null, { timeout: 9000 });
    }
    check(!p.errors.length, `${F[i]} (${K[i % 3]}) on ${S[i % S.length]} ${p.errors.join(" | ")}`);
  } catch (e) { bad++; await shot(p, `roster-fail-${i}`); console.error(F[i], e.message.split("\n")[0], p.errors); }
}
await Promise.all([0, 1, 2].map(lane)); await b.close(); if (bad) process.exitCode = 1;
