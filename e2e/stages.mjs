// Every stage online: two browsers agree on it, load it, and see the same place, time of day and fight.
import { btn, check, launch, open, shot, URL_ } from "./lib.mjs";
const S = [["DRAGON'S PASSAGE", "passage"], ["THE LOST KINGDOM", "petra"], ["ARENA OF CHAMPIONS", "colosseum"], ["CLOUD KINGDOM", "cloud"], ["TEMPLE OF THE SUN", "sun"], ["MOONLIT SANCTUARY", "moonlit"], ["HEAVENLY SUMMIT", "summit"], ["FORGOTTEN EMPIRE", "empire"], ["SAKURA TEMPLE", "sakura"], ["NEON DISTRICT", "neon"], ["DRAGON ARENA", "dragon"]], F = ["FROST", "VOLT", "RYUJI", "SERAPHINA", "ZAHARA", "DRAEVEN", "MARINA", "ZERO", "PHOENIX", "KAGE", "TITAN"];
const b = await launch(); let bad = 0;
async function lane(n) {
  const A = await open(b, "A" + n), B = await open(b, "B" + n), both = [A, B];
  for (let i = n; i < S.length; i += 2) try {
    await A.goto(URL_); await btn(A, "PRIVATE MATCH").click(); await btn(A, "CREATE ROOM").click(); const code = (await A.locator(".code").textContent()).trim(); await B.goto(`${URL_}/?room=${code}`); await btn(B, "JOIN").click(); await A.getByText("CHARACTER SELECTION").waitFor();
    await A.getByRole("option", { name: F[i], exact: true }).click(); await btn(A, S[i][0]).click(); await btn(A, "READY").click(); await btn(B, "READY").click(); for (const p of both) await btn(p, "ACCEPT MATCH").click();
    await Promise.all(both.map((p) => p.waitForFunction(() => window.__p1?.driver?.truth?.()?.phase === "fight" && "pred" in window.__p1.driver, null, { timeout: 40000 })));
    const see = await Promise.all(both.map((p) => p.evaluate(() => [window.__p1.driver.stage, window.__p1.driver.time, window.__p1.driver.loadouts.map((l) => l.archetype)].join()))); check(see[0] === see[1] && see[0].startsWith(S[i][1]), "both see " + see[0]);
    await A.keyboard.down("d"); await B.waitForFunction(() => window.__p1.driver.truth().p[0].x > 320, null, { timeout: 6000 }); await A.keyboard.up("d"); await shot(B, "stage-" + S[i][1]); await A.keyboard.press("Escape"); await btn(A, "FORFEIT").click(); await B.getByText("YOU WIN").waitFor(); const errs = both.flatMap((p) => p.errors); check(!errs.length, "no browser errors " + errs.join(" | ")); await btn(B, "LEAVE").click();
  } catch (e) { bad++; await shot(A, `stages-fail-${i}`); console.error(S[i][0], e.message.split("\n")[0], both.flatMap((p) => p.errors)); }
}
await Promise.all([0, 1].map(lane)); await b.close(); if (bad) process.exitCode = 1;
