import type { Voice } from "@p1/shared";
import { useSettings } from "./settings.ts";
/** All sound is synthesised: no audio files to load, license or ship. */
let ctx: AudioContext | null = null, sfx: GainNode, music: GainNode, air: GainNode, noise: AudioBuffer, song: string | null = null, timer = 0, step = 0, next = 0;
export function unlockAudio() {
  if (!ctx) {
    ctx = new AudioContext(); sfx = ctx.createGain(); music = ctx.createGain(); air = ctx.createGain(); const comp = ctx.createDynamicsCompressor(); sfx.connect(comp); music.connect(comp); air.connect(comp); comp.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const vol = () => { const s = useSettings.getState(); sfx.gain.value = s.sfx * 0.55; music.gain.value = s.music * 0.22; air.gain.value = s.sfx * 0.3; }; vol(); useSettings.subscribe(vol);
    document.addEventListener("visibilitychange", () => { document.hidden ? ctx!.suspend() : ctx!.resume(); });
  }
  if (ctx.state === "suspended" && !document.hidden) void ctx.resume();
}
const tone = (type: OscillatorType, f0: number, f1: number, dur: number, vol = 0.5, at = 0, out: AudioNode = sfx) => { if (!ctx) return; const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.02); };
const hiss = (freq: number, dur: number, vol = 0.5, at = 0, type: BiquadFilterType = "lowpass", out: AudioNode = sfx, to = freq) => { if (!ctx) return; const t = ctx.currentTime + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; s.loop = true; f.type = type; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(to, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(f).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + dur + 0.02); };
const SOUNDS = {
  move: () => tone("square", 520, 620, 0.05, 0.16), confirm: () => { tone("square", 520, 520, 0.07, 0.22); tone("square", 780, 780, 0.12, 0.22, 0.07); }, back: () => tone("square", 420, 260, 0.1, 0.2), error: () => { tone("square", 180, 160, 0.12, 0.25); tone("square", 150, 130, 0.16, 0.25, 0.12); },
  swing: () => hiss(1400, 0.09, 0.22, 0, "bandpass", sfx, 500), hit: () => { hiss(1800, 0.08, 0.8); tone("square", 190, 70, 0.09, 0.4); }, heavy: () => { hiss(1100, 0.17, 1); tone("square", 150, 40, 0.2, 0.6); tone("triangle", 90, 32, 0.25, 0.9); }, counter: () => { SOUNDS.heavy(); tone("sawtooth", 900, 300, 0.2, 0.25); },
  block: () => { hiss(3200, 0.05, 0.4, 0, "highpass"); tone("triangle", 420, 200, 0.07, 0.5); }, just: () => { tone("square", 1250, 1250, 0.06, 0.25); tone("square", 1870, 1870, 0.16, 0.25, 0.05); }, jump: () => tone("square", 210, 430, 0.1, 0.12), land: () => hiss(420, 0.07, 0.35), down: () => { hiss(300, 0.16, 0.9); tone("triangle", 80, 36, 0.16, 0.8); },
  charge: () => { tone("sawtooth", 130, 720, 0.34, 0.22); hiss(500, 0.34, 0.2, 0, "bandpass", sfx, 4200); }, shoot: () => { tone("sawtooth", 820, 120, 0.3, 0.32); hiss(2600, 0.25, 0.4, 0, "lowpass", sfx, 300); }, explode: () => { hiss(1500, 0.5, 1, 0, "lowpass", sfx, 90); tone("sawtooth", 210, 30, 0.42, 0.5); }, clash: () => { SOUNDS.explode(); tone("square", 1300, 200, 0.25, 0.25); },
  ult: () => { tone("sawtooth", 90, 1400, 0.5, 0.35); tone("square", 180, 2100, 0.5, 0.14); hiss(400, 0.5, 0.5, 0, "bandpass", sfx, 6000); [0, 1, 2].forEach((i) => tone("square", 784 * 1.26 ** i, 784 * 1.26 ** i, 0.16, 0.16, 0.1 + i * 0.07)); }, dash: () => { hiss(900, 0.22, 0.6, 0, "bandpass", sfx, 5600); tone("sawtooth", 300, 1200, 0.16, 0.2); }, parry: () => { tone("square", 1400, 1400, 0.07, 0.3); tone("triangle", 2100, 1050, 0.3, 0.4, 0.04); hiss(5000, 0.12, 0.4, 0, "highpass"); },
  vanish: () => hiss(5200, 0.24, 0.35, 0, "bandpass", sfx, 600), appear: () => { hiss(700, 0.14, 0.4, 0, "bandpass", sfx, 5200); tone("sawtooth", 260, 980, 0.12, 0.18); }, quake: () => { hiss(500, 0.55, 1, 0, "lowpass", sfx, 60); tone("triangle", 75, 25, 0.55, 1); }, rise: () => { hiss(900, 0.45, 0.6, 0, "bandpass", sfx, 3600); tone("sawtooth", 170, 640, 0.35, 0.24); }, dizzy: () => [0, 1, 2, 3].forEach((i) => tone("sine", 900 - i * 90, 700 - i * 90, 0.12, 0.25, i * 0.12)),
  ko: () => { if (place === "colosseum") hiss(900, 2.6, 0.9, 0.1, "bandpass", sfx, 1500); SOUNDS.heavy(); tone("sawtooth", 420, 28, 1.1, 0.45, 0.05); hiss(900, 0.9, 0.7, 0.05, "lowpass", sfx, 70); }, round: () => [392, 523].forEach((f, i) => tone("square", f, f, 0.16, 0.22, i * 0.15)), fight: () => [523, 659, 1046].forEach((f, i) => tone("square", f, f, i === 2 ? 0.35 : 0.09, 0.26, i * 0.08)), roundEnd: () => [523, 659, 784, 1046].forEach((f, i) => tone("square", f, f, 0.14, 0.2, i * 0.12)), matchEnd: () => [523, 523, 523, 698, 880, 1046].forEach((f, i) => tone("square", f, f, i > 4 ? 0.5 : 0.12, 0.24, i * 0.13)), timeup: () => tone("square", 300, 150, 0.5, 0.3),
};
/** Sounds of the newer mechanics, the same for everyone. */
const MECHANICS = {
  tech: () => {}, mech: () => [0, 1, 2].forEach((i) => tone("square", 330 * 1.5 ** i, 330 * 1.5 ** i, 0.09, 0.18, i * 0.05)), level: () => tone("square", 660, 1320, 0.09, 0.14),
  burst: () => { hiss(600, 0.5, 0.7, 0, "bandpass", sfx, 5000); [0, 4, 7, 12, 16].forEach((i, n) => tone("square", 392 * 2 ** (i / 12), 392 * 2 ** (i / 12), 0.22, 0.2, n * 0.045)); },
  chill: () => { tone("sine", 2400, 1700, 0.09, 0.2); tone("sine", 3100, 2600, 0.07, 0.14, 0.04); }, freeze: () => { hiss(7000, 0.4, 0.6, 0, "highpass"); [0, 1, 2, 3, 4].forEach((i) => tone("triangle", 2600 - i * 310, 2400 - i * 310, 0.14, 0.24, i * 0.035)); },
  grab: () => { hiss(600, 0.08, 0.8); tone("square", 110, 90, 0.08, 0.45); }, throw: () => { hiss(700, 0.3, 0.9, 0, "bandpass", sfx, 2600); tone("triangle", 120, 34, 0.3, 0.9, 0.12); hiss(300, 0.25, 1, 0.14); }, escape: () => { tone("square", 700, 1400, 0.08, 0.25); hiss(4000, 0.08, 0.4, 0, "highpass"); },
  erupt: () => { hiss(350, 0.35, 1, 0, "lowpass", sfx, 2400); tone("triangle", 60, 160, 0.2, 0.7); }, echo: () => { tone("sine", 880, 220, 0.3, 0.22); tone("sine", 892, 224, 0.3, 0.22, 0.06); }, shield: () => { tone("sine", 392, 392, 0.4, 0.3); tone("sine", 587, 587, 0.4, 0.22, 0.04); tone("sine", 784, 784, 0.45, 0.16, 0.08); },
  jam: () => { for (let i = 0; i < 6; i++) tone("square", i % 2 ? 190 : 1300, i % 2 ? 150 : 900, 0.04, 0.22, i * 0.045); }, heal: () => [0, 4, 7].forEach((i, n) => tone("sine", 523 * 2 ** (i / 12), 523 * 2 ** (i / 12), 0.16, 0.2, n * 0.07)),
  finish: () => { hiss(1500, 0.7, 1, 0, "lowpass", sfx, 60); tone("sawtooth", 260, 30, 0.7, 0.55); tone("triangle", 90, 28, 0.7, 1); }, beat: () => { hiss(2200, 0.07, 0.7); tone("square", 220, 80, 0.07, 0.35); },
};
const ALL = { ...SOUNDS, ...MECHANICS };
export type Sound = keyof typeof ALL;

/** How a fighter's own material sounds as it fades out. */
const TAILS: Record<Voice["tail"], (v: Voice, k: number) => void> = {
  crackle: (v, k) => { for (let i = 0; i < 9 * k; i++) hiss(v.air * (0.6 + Math.random()), 0.02, 0.45, 0.04 + Math.random() * 0.28 * k, "highpass"); },
  boom: (v, k) => { tone("triangle", v.body * 1.6, v.body * 0.5, 0.3 * k, 0.8); hiss(v.air, 0.35 * k, 0.6, 0.02, "lowpass", sfx, 60); },
  chime: (v, k) => [0, 7, 12, 19].forEach((n, i) => tone("sine", v.pitch * 2 * 2 ** (n / 12), v.pitch * 2 * 2 ** (n / 12), 0.35 * k, 0.12, 0.05 + i * 0.05)),
  gust: (v, k) => hiss(v.air * 0.3, 0.45 * k, 0.55, 0, "bandpass", sfx, v.air),
  splash: (v, k) => { hiss(v.air * 2, 0.3 * k, 0.5, 0, "bandpass", sfx, 300); for (let i = 0; i < 5 * k; i++) tone("sine", 500 + Math.random() * 900, 1500 + Math.random() * 600, 0.05, 0.16, 0.08 + i * 0.05); },
  glitch: (v, k) => { for (let i = 0; i < 7 * k; i++) tone("square", v.pitch * (1 + Math.floor(Math.random() * 6)), v.pitch, 0.03, 0.2, i * 0.04); },
  growl: (v, k) => { tone("sawtooth", v.pitch, v.pitch * 0.55, 0.45 * k, 0.32); tone("sawtooth", v.pitch * 1.03, v.pitch * 0.6, 0.45 * k, 0.28); },
  whisper: (v, k) => hiss(v.air, 0.4 * k, 0.4, 0.03, "bandpass", sfx, v.air * 0.25),
};
const note = (v: Voice, semi: number) => v.pitch * 2 ** (semi / 12);
/** The same moment sounds different for every fighter: their wave, their pitch, their material. */
const OWN: Partial<Record<Sound, (v: Voice, n: number) => void>> = {
  swing: (v) => hiss(v.air * 0.55, 0.08, 0.24, 0, "bandpass", sfx, v.air * 0.2),
  hit: (v) => { hiss(v.air * 0.7, 0.07, 0.7); tone(v.wave, v.body * 2.6, v.body, 0.09, 0.45); },
  heavy: (v) => { hiss(v.air * 0.5, 0.16, 0.9); tone(v.wave, v.body * 2, v.body * 0.5, 0.2, 0.5); tone("triangle", v.body * 1.2, v.body * 0.4, 0.24, 0.8); TAILS[v.tail](v, 0.45); },
  tech: (v, n) => { const s = v.motif[n % v.motif.length]; tone(v.wave, note(v, s), note(v, s + 5), 0.11, 0.24); hiss(v.air, 0.14, 0.3, 0, "bandpass", sfx, v.air * 0.35); },
  charge: (v) => { v.motif.forEach((s, i) => tone(v.wave, note(v, s), note(v, s), 0.14, 0.2, i * 0.075)); hiss(v.air * 0.2, 0.36, 0.25, 0, "bandpass", sfx, v.air); },
  shoot: (v) => { tone(v.wave, note(v, 12), note(v, -5), 0.24, 0.3); TAILS[v.tail](v, 0.7); },
  explode: (v) => { SOUNDS.explode(); TAILS[v.tail](v, 1); },
  ult: (v) => { SOUNDS.ult(); v.motif.forEach((s, i) => { tone(v.wave, note(v, s), note(v, s), 0.3, 0.24, 0.12 + i * 0.13); tone(v.wave, note(v, s + 12), note(v, s + 12), 0.3, 0.1, 0.16 + i * 0.13); }); TAILS[v.tail](v, 1.6); },
  finish: (v) => { MECHANICS.finish(); TAILS[v.tail](v, 1.8); },
  beat: (v) => { hiss(v.air * 0.8, 0.07, 0.65); tone(v.wave, v.body * 3, v.body, 0.07, 0.35); },
  matchEnd: (v) => { [...v.motif, v.motif[v.motif.length - 1] + 12].forEach((s, i) => tone(v.wave, note(v, s), note(v, s), i > 3 ? 0.55 : 0.15, 0.22, 0.6 + i * 0.16)); SOUNDS.matchEnd(); },
};
/** SFXManager: one entry point for every effect sound. */
export const play = (s: Sound, voice?: Voice, n = 0) => { if (!ctx || ctx.state !== "running") return; const own = voice && OWN[s]; if (own) own(voice, Math.max(0, n)); else ALL[s](); };

/** `pluck` is a second voice that answers the lead with broken chords (semitones above the bass). */
interface Song { pluck?: number[]; bpm: number; lead: (number | null)[]; bass: number[]; wave: OscillatorType; drums: string }
const N = (m: number) => 440 * 2 ** ((m - 69) / 12), _ = null;
const SONGS: Record<string, Song> = {
  menu: { bpm: 112, wave: "square", bass: [45, 45, 41, 43], drums: "k-h-s-h-k-k-s-hh", lead: [69, _, 72, _, 76, _, 74, 72, 74, _, 69, _, _, _, 67, _, 65, _, 69, _, 72, _, 74, _, 71, _, 67, _, _, _, _, _] },
  passage: { bpm: 124, wave: "triangle", bass: [38, 45, 41, 43], drums: "k--sk-k-k--sk-ss", pluck: [12, 19, 24, 26], lead: [74, _, 76, 79, _, 81, _, 79, 76, _, 74, _, 69, _, _, _, 72, _, 74, _, 76, 79, _, 76, 74, _, 72, 69, 67, _, 69, _] },
  petra: { bpm: 108, wave: "sawtooth", bass: [38, 38, 39, 38], drums: "k-hks-h-k-hks-hh", pluck: [12, 16, 19, 22], lead: [62, _, 63, 66, 67, _, 66, 63, 62, _, _, 63, 66, _, 63, _, 69, _, 67, 66, _, 63, 62, _, 63, 66, 63, _, 62, _, _, _] },
  colosseum: { bpm: 132, wave: "square", bass: [36, 36, 32, 34], drums: "k-kks-k-k-kks-ss", pluck: [12, 15, 19, 24], lead: [67, _, 67, 67, 72, _, _, 70, 67, _, 63, _, 65, _, 67, _, 68, _, 68, 67, 65, _, 63, _, 62, _, 65, _, 70, _, _, _] },
  cloud: { bpm: 104, wave: "triangle", bass: [45, 43, 41, 40], drums: "k--hs-h-k--hs-h-", pluck: [12, 19, 24, 27], lead: [76, _, _, 79, 81, _, 84, _, 81, 79, 76, _, 74, _, 76, _, 72, _, 74, 76, _, 79, _, 76, 74, 72, 69, _, 71, _, 69, _] },
  sun: { bpm: 118, wave: "square", bass: [40, 40, 43, 38], drums: "k-kh-ksk-k-kh-sk", pluck: [12, 15, 17, 22], lead: [64, _, 67, _, 69, 67, _, 64, 62, _, 64, _, _, 59, 62, _, 67, _, 69, 71, _, 69, 67, _, 62, 64, _, 67, 64, _, _, _] },
  moonlit: { bpm: 96, wave: "sine", bass: [38, 43, 38, 39], drums: "k--h--s-k-h---s-", pluck: [12, 16, 19, 23], lead: [74, _, 75, _, 78, _, _, 79, 81, _, 82, 81, 79, _, 78, _, 75, _, _, 78, 75, 74, _, _, 73, _, 74, _, 75, 73, 74, _] },
  summit: { bpm: 126, wave: "triangle", bass: [43, 40, 45, 38], drums: "k-hsk-h-ksh-kh-s", pluck: [12, 16, 19, 23], lead: [74, _, _, 76, _, 78, 79, _, 83, _, 81, _, _, 79, _, 78, 76, _, 79, _, 76, _, 74, 71, _, 72, _, 76, 74, _, _, _] },
  empire: { bpm: 100, wave: "sine", bass: [40, 45, 40, 47], drums: "k---s--hk-k-s---", pluck: [12, 13, 19, 24], lead: [76, _, 77, _, 81, _, 83, _, 81, 77, 76, _, _, _, 71, _, 72, _, 76, _, 77, 76, _, 72, 71, _, _, 69, 71, _, _, _] },
  sakura: { bpm: 128, wave: "triangle", bass: [38, 38, 34, 36], drums: "k-h-s-hkk-h-s-hh", lead: [74, _, 77, 79, 81, _, 79, 77, 74, _, 72, _, 74, _, _, _, 70, _, 74, 77, 79, _, 77, 74, 72, _, 69, _, 67, _, 69, _] },
  neon: { bpm: 140, wave: "sawtooth", bass: [40, 40, 36, 38], drums: "k-hhs-hhk-hks-hs", lead: [64, _, 64, 67, _, 71, _, 74, 76, _, 74, _, 71, _, 67, _, 60, _, 64, 67, _, 72, _, 71, 69, _, 66, _, 62, _, 66, 69] },
  dragon: { bpm: 120, wave: "square", bass: [36, 36, 37, 34], drums: "kkh-s-k-kkh-s-ss", lead: [60, _, _, 63, 61, _, 60, _, 67, _, _, 66, 63, _, 61, _, 61, _, _, 65, 63, _, 61, _, 58, _, 60, 61, 63, _, 60, _] },
};
export function playSong(name: string | null) {
  if (song === name && timer) return; song = name; clearInterval(timer); timer = 0; step = 0; if (!name) return; next = 0;
  timer = window.setInterval(() => {
    if (!ctx || ctx.state !== "running") return; const s = SONGS[name], dt = 60 / s.bpm / 4; if (next < ctx.currentTime) next = ctx.currentTime + 0.05;
    while (next < ctx.currentTime + 0.25) {
      const at = next - ctx.currentTime, i = step % 32, bar = Math.floor(step / 8) % 4, m = s.lead[i];
      if (m && Math.floor(step / 32) % 4 !== 3) { tone(s.wave, N(m), N(m), dt * 1.9, 0.26, at, music); tone("square", N(m + 12), N(m + 12), dt * 0.9, 0.06, at + dt * 1.5, music); }
      if (s.pluck && step % 2 === 1) { const q = N(s.bass[bar] + 12 + s.pluck[(step >> 1) % 4]); tone("triangle", q, q, dt * 3, 0.13, at, music); }
      const b = N(s.bass[bar] + (step % 4 === 2 ? 12 : 0)); if (step % 2 === 0) tone("triangle", b, b, dt * 1.7, 0.7, at, music);
      const d = s.drums[step % 16]; if (d === "k") tone("sine", 150, 40, 0.13, 1, at, music); if (d === "s") hiss(2400, 0.11, 0.5, at, "bandpass", music); if (d === "h") hiss(8000, 0.035, 0.22, at, "highpass", music);
      step++; next += dt;
    }
  }, 60);
}

// ---------- ambience ----------
type Bed = [type: BiquadFilterType, freq: number, q: number, vol: number, sway: number, rate: number];
/** Each place is one or two beds of filtered noise that rise and fall, plus small sounds now and then. */
const chirp = (f: number, n = 3) => { for (let i = 0; i < n; i++) tone("sine", f * (1 + Math.random() * 0.2), f * 0.8, 0.07, 0.16, i * 0.11, air); };
const WIND: Bed = ["bandpass", 420, 0.8, 0.5, 260, 0.11], WATER: Bed = ["highpass", 1800, 0.3, 0.1, 500, 0.21];
const PLACES: Record<string, { beds: Bed[]; now?: () => void; every?: number }> = {
  passage: { beds: [WIND], now: () => tone("sine", 1500, 900, 0.5, 0.1, 0, air), every: 9000 }, petra: { beds: [["bandpass", 700, 0.6, 0.6, 480, 0.16]] },
  colosseum: { beds: [["bandpass", 760, 0.7, 0.75, 240, 0.27], ["bandpass", 1500, 1.4, 0.3, 500, 0.4]], now: () => { hiss(1100, 1.5, 0.5, 0, "bandpass", air, 1700); tone("triangle", 65, 50, 0.3, 0.5, 0, air); }, every: 5200 },
  cloud: { beds: [["bandpass", 340, 0.7, 0.4, 200, 0.09], WATER], now: () => chirp(2100, 2), every: 6200 }, sun: { beds: [["highpass", 4200, 0.4, 0.07, 900, 0.5]], now: () => chirp(1500 + Math.random() * 1700, 2 + Math.floor(Math.random() * 3)), every: 1900 },
  moonlit: { beds: [WATER], now: () => { for (let i = 0; i < 5; i++) tone("sine", 4100, 4000, 0.04, 0.07, i * 0.07, air); }, every: 1500 }, summit: { beds: [["bandpass", 480, 0.7, 0.5, 280, 0.13]], now: () => chirp(1300, 2), every: 8000 },
  empire: { beds: [WATER, ["highpass", 5000, 0.5, 0.05, 700, 0.6]], now: () => { if (Math.random() > 0.5) chirp(2300, 3); else tone("square", 210, 170, 0.12, 0.09, 0, air); }, every: 2100 },
  sakura: { beds: [["bandpass", 380, 0.7, 0.3, 160, 0.1]], now: () => chirp(2600, 2), every: 5600 }, neon: { beds: [["highpass", 2400, 0.3, 0.16, 600, 0.3], ["lowpass", 120, 1, 0.6, 30, 0.1]] }, dragon: { beds: [["lowpass", 180, 1, 0.9, 60, 0.17]], now: () => hiss(1600, 0.06, 0.35, 0, "highpass", air), every: 700 },
};
let place: string | null = null, stopAir: (() => void) | null = null;
export function playPlace(name: string | null) {
  if (place === name && stopAir) return; stopAir?.(); stopAir = null; place = name; const p = name ? PLACES[name] : null; if (!p || !ctx) return;
  const c = ctx, off = p.beds.map(([type, f, q, vol, sway, rate]) => { const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain(); s.buffer = noise; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.setValueAtTime(0.001, c.currentTime); g.gain.linearRampToValueAtTime(vol, c.currentTime + 1.5); l.frequency.value = rate; lg.gain.value = sway; l.connect(lg).connect(fl.frequency); s.connect(fl).connect(g).connect(air); s.start(); l.start(); return () => { g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(0, c.currentTime, 0.15); s.stop(c.currentTime + 0.8); l.stop(c.currentTime + 0.8); }; });
  const t = p.now ? window.setInterval(() => { if (c.state === "running" && Math.random() < 0.75) p.now!(); }, p.every) : 0; stopAir = () => { clearInterval(t); off.forEach((x) => x()); };
}
