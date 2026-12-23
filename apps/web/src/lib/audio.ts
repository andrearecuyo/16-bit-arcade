import { useSettings } from "./settings.ts";
/** All sound is synthesised: no audio files to load, license or ship. */
let ctx: AudioContext | null = null, sfx: GainNode, music: GainNode, noise: AudioBuffer, song: string | null = null, timer = 0, step = 0, next = 0;
export function unlockAudio() {
  if (!ctx) {
    ctx = new AudioContext(); sfx = ctx.createGain(); music = ctx.createGain(); const comp = ctx.createDynamicsCompressor(); sfx.connect(comp); music.connect(comp); comp.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const vol = () => { const s = useSettings.getState(); sfx.gain.value = s.sfx * 0.55; music.gain.value = s.music * 0.22; }; vol(); useSettings.subscribe(vol);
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
  vanish: () => hiss(5200, 0.24, 0.35, 0, "bandpass", sfx, 600), appear: () => { hiss(700, 0.14, 0.4, 0, "bandpass", sfx, 5200); tone("sawtooth", 260, 980, 0.12, 0.18); }, quake: () => { hiss(500, 0.55, 1, 0, "lowpass", sfx, 60); tone("triangle", 75, 25, 0.55, 1); }, rise: () => { hiss(900, 0.45, 0.6, 0, "bandpass", sfx, 3600); tone("sawtooth", 170, 640, 0.35, 0.24); }, dizzy: () => [0, 1, 2, 3].forEach((i) => tone("sine", 900 - i * 90, 700 - i * 90, 0.12, 0.25, i * 0.12)),
  ko: () => { SOUNDS.heavy(); tone("sawtooth", 420, 28, 1.1, 0.45, 0.05); hiss(900, 0.9, 0.7, 0.05, "lowpass", sfx, 70); }, round: () => [392, 523].forEach((f, i) => tone("square", f, f, 0.16, 0.22, i * 0.15)), fight: () => [523, 659, 1046].forEach((f, i) => tone("square", f, f, i === 2 ? 0.35 : 0.09, 0.26, i * 0.08)), roundEnd: () => [523, 659, 784, 1046].forEach((f, i) => tone("square", f, f, 0.14, 0.2, i * 0.12)), matchEnd: () => [523, 523, 523, 698, 880, 1046].forEach((f, i) => tone("square", f, f, i > 4 ? 0.5 : 0.12, 0.24, i * 0.13)), timeup: () => tone("square", 300, 150, 0.5, 0.3),
};
export type Sound = keyof typeof SOUNDS;
export const play = (s: Sound) => { if (ctx && ctx.state === "running") SOUNDS[s](); };

interface Song { bpm: number; lead: (number | null)[]; bass: number[]; wave: OscillatorType; drums: string }
const N = (m: number) => 440 * 2 ** ((m - 69) / 12), _ = null;
const SONGS: Record<string, Song> = {
  menu: { bpm: 112, wave: "square", bass: [45, 45, 41, 43], drums: "k-h-s-h-k-k-s-hh", lead: [69, _, 72, _, 76, _, 74, 72, 74, _, 69, _, _, _, 67, _, 65, _, 69, _, 72, _, 74, _, 71, _, 67, _, _, _, _, _] },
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
      const b = N(s.bass[bar] + (step % 4 === 2 ? 12 : 0)); if (step % 2 === 0) tone("triangle", b, b, dt * 1.7, 0.7, at, music);
      const d = s.drums[step % 16]; if (d === "k") tone("sine", 150, 40, 0.13, 1, at, music); if (d === "s") hiss(2400, 0.11, 0.5, at, "bandpass", music); if (d === "h") hiss(8000, 0.035, 0.22, at, "highpass", music);
      step++; next += dt;
    }
  }, 60);
}
