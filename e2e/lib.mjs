import { chromium } from "playwright-core";
export const URL_ = process.env.GAME_URL ?? "http://localhost:5173";
/** Uses the Edge or Chrome already on the machine. */
export async function launch() { for (const channel of ["msedge", "chrome"]) { try { return await chromium.launch({ channel, headless: process.env.HEADED !== "1", args: ["--enable-gpu", "--ignore-gpu-blocklist", "--enable-unsafe-swiftshader", "--disable-renderer-backgrounding", "--disable-background-timer-throttling"] }); } catch { /* try the next one */ } } throw new Error("Install Edge or Chrome to run the browser tests"); }
export async function open(browser, name, o = {}) { const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, ...o }), page = await ctx.newPage(); page.setDefaultTimeout(12000); page.errors = []; page.on("pageerror", (e) => page.errors.push(`${name}: ${e.message}`)); page.on("console", (m) => { if (m.type() === "error") page.errors.push(`${name}: ${m.text()}`); }); await page.addInitScript((n) => { localStorage.setItem("p1.guest", n); }, name); return page; }
export const btn = (p, name) => p.getByRole("button", { name, exact: true });
export const shot = (p, f) => (process.env.SHOTS ? p.screenshot({ path: `${process.env.SHOTS}/${f}.png` }) : null);
export const check = (ok, what) => { if (!ok) throw new Error("FAILED: " + what); console.log("ok  " + what); };
