// Visits every screen, fights each stage in practice, builds a fighter from an uploaded picture.
import { btn, check, launch, open, shot, URL_ } from "./lib.mjs";
const b = await launch(), p = await open(b, "ANN"), errs = p.errors;
try {
  await p.goto(URL_); await btn(p, "PLAY ONLINE").waitFor(); await p.waitForTimeout(4500); await shot(p, "menu");
  for (const [n, f] of [["HOW TO PLAY", "howto"], ["SETTINGS", "settings"], ["CHARACTER SELECT", "select"]]) { await btn(p, n).click(); await p.getByRole("heading", { level: 1, name: n }).waitFor(); await p.waitForTimeout(300); await shot(p, f); await btn(p, "◀ BACK").click(); }
  await btn(p, "CHARACTER CREATOR").click(); await p.locator('input[type=file]').first().setInputFiles("docs/reference/player1.webp"); await p.locator(".portrait img").waitFor(); await p.getByLabel("NAME", { exact: true }).fill("Test Hero"); await btn(p, "+ COPY AS NEW").click(); await btn(p, "OUTFIT").or(p.getByRole("tab", { name: "OUTFIT" })).first().click(); await btn(p, "HOODED").click(); await btn(p, "SAVE FIGHTER").click(); await p.getByText("Ready in character select").waitFor(); await shot(p, "creator");
  await p.reload(); await btn(p, "CHARACTER SELECT").click(); await p.getByRole("option", { name: "TEST HERO" }).click(); check(await btn(p, "COSTUME 2").isVisible(), "saved fighter and costumes survive a reload"); await btn(p, "◀ BACK").click();
  for (const [i, st] of ["SAKURA TEMPLE", "NEON DISTRICT", "DRAGON ARENA"].entries()) {
    await btn(p, "PRACTICE MODE").click(); await p.getByRole("option", { name: "PLAYER 1" }).first().click(); await btn(p, "EASY").click(); await btn(p, st).click(); await btn(p, "START FIGHT").click(); await p.waitForFunction(() => window.__p1?.driver?.truth?.()?.phase === "fight" && window.__p1.driver.me === 0, null, { timeout: 20000 });
    await p.evaluate(() => { window.__p1.driver.s.p[0].en = 100; }); await p.waitForTimeout(150); if (i === 0) await shot(p, "stage-ready"); await p.keyboard.down("Space"); await p.waitForTimeout(60); await p.keyboard.up("Space"); await p.waitForFunction(() => window.__p1.driver.view().shots.length > 0 || window.__p1.driver.view().p[0].en < 60, null, { timeout: 4000 }); await p.waitForTimeout(90); await shot(p, "stage" + i);
    const before = await p.evaluate(() => window.__p1.driver.view().p[0].x); await p.keyboard.down("a"); await p.waitForTimeout(500); await p.keyboard.up("a"); if (i === 0) check((await p.evaluate(() => window.__p1.driver.view().p[0].x)) !== before, "keyboard moves the fighter"); await p.keyboard.press("Escape"); await btn(p, "QUIT").click(); await btn(p, "◀ BACK").click();
  }
  check(errs.length === 0, "no browser errors " + errs.join(" | "));
} catch (e) { await shot(p, "fail"); console.error(e.message, errs); process.exitCode = 1; } finally { await b.close(); }
