import { IN } from "@p1/shared";
const MAP: Record<string, number> = { KeyA: IN.LEFT, KeyD: IN.RIGHT, KeyW: IN.UP, KeyS: IN.DOWN, ArrowLeft: IN.LEFT, ArrowRight: IN.RIGHT, ArrowUp: IN.UP, ArrowDown: IN.DOWN, KeyJ: IN.LP, KeyK: IN.HP, KeyU: IN.LK, KeyI: IN.HK, KeyL: IN.BLOCK, KeyH: IN.SKILL, Semicolon: IN.SKILL, Space: IN.SPECIAL, KeyO: IN.ULT, Enter: IN.ULT };
/** Keyboard, touch and gamepad merged into one bitmask. Presses shorter than a tick are latched so they are never lost. */
class Input {
  private keys = new Set<string>(); private touch = 0; private latch = 0; enabled = false;
  constructor() {
    addEventListener("keydown", (e) => { if (!this.enabled || !(e.code in MAP) || e.ctrlKey || e.metaKey) return; if ((e.target as HTMLElement)?.tagName === "INPUT") return; e.preventDefault(); if (!e.repeat) { this.keys.add(e.code); this.latch |= MAP[e.code]; } });
    addEventListener("keyup", (e) => { this.keys.delete(e.code); });
    addEventListener("blur", () => this.clear()); document.addEventListener("visibilitychange", () => document.hidden && this.clear());
  }
  setTouch(bits: number) { this.latch |= bits & ~this.touch; this.touch = bits; }
  clear() { this.keys.clear(); this.touch = 0; this.latch = 0; }
  read(): number {
    if (!this.enabled) { this.latch = 0; return 0; }
    let b = this.latch | this.touch; for (const k of this.keys) b |= MAP[k];
    const g = navigator.getGamepads?.().find((p) => p?.connected);
    if (g) { const x = g.axes[0] ?? 0, y = g.axes[1] ?? 0, on = (i: number) => g.buttons[i]?.pressed; if (x < -0.45 || on(14)) b |= IN.LEFT; if (x > 0.45 || on(15)) b |= IN.RIGHT; if (y < -0.55 || on(12)) b |= IN.UP; if (y > 0.5 || on(13)) b |= IN.DOWN; if (on(2)) b |= IN.LP; if (on(3)) b |= IN.HP; if (on(0)) b |= IN.LK; if (on(1)) b |= IN.HK; if (on(6)) b |= IN.BLOCK; if (on(4)) b |= IN.SKILL; if (on(5)) b |= IN.SPECIAL; if (on(7)) b |= IN.ULT; }
    this.latch = 0;
    if ((b & 3) === 3) b &= ~3; return b;
  }
}
export const input = new Input();
