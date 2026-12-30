import { settings } from '../store/store';
import type { FxKind } from '../engine/types';

let ctx: AudioContext | null = null;
let out: GainNode;
let noiseBuf: AudioBuffer;

function build() {
  try {
    ctx = new AudioContext();
  } catch { ctx = null; return; }
  const comp = ctx.createDynamicsCompressor();
  out = ctx.createGain();
  out.gain.value = settings.value.volume;
  out.connect(comp).connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}

/** Call from any tap. Never awaited: resume() can hang in home-screen apps. */
export function wake() {
  if (!ctx) { build(); }
  primeVoice();
  const as = (navigator as any).audioSession;
  if (as) try { as.type = settings.value.ignoreMute ? 'playback' : 'ambient'; } catch { /* unsupported type */ }
  if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {});
}
/** For the "sound's gone quiet" button: iOS sometimes reports running while silent. */
export function rebuildAudio() { stopMusic(); stopRiff(); clearCaller(); ctx?.close().catch(() => {}); ctx = null; wake(); sfx('great'); }
export function setVolume(v: number) { if (ctx) out.gain.value = v; }

type Env = { a?: number; d: number; g?: number; at?: number; bus?: AudioNode; hold?: number };
function tone(f: number, e: Env & { type?: OscillatorType; to?: number; filter?: number }) {
  if (!ctx) return;
  const t = ctx.currentTime + (e.at ?? 0), o = ctx.createOscillator(), g = ctx.createGain();
  o.type = e.type ?? 'triangle';
  o.frequency.setValueAtTime(f, t);
  if (e.to) o.frequency.exponentialRampToValueAtTime(e.to, t + e.d);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(e.g ?? 0.3, t + (e.a ?? 0.005));
  if (e.hold && e.d * e.hold > (e.a ?? 0.005)) g.gain.linearRampToValueAtTime((e.g ?? 0.3) * 0.72, t + e.d * e.hold);
  g.gain.exponentialRampToValueAtTime(0.0001, t + e.d);
  if (e.filter) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = e.filter; o.connect(f).connect(g); } else o.connect(g);
  g.connect(e.bus ?? out); o.start(t); o.stop(t + e.d + 0.05);
}
function noise(e: Env & { f: number; q?: number; to?: number; type?: BiquadFilterType }) {
  if (!ctx) return;
  const t = ctx.currentTime + (e.at ?? 0), s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; s.loop = true;
  b.type = e.type ?? 'bandpass'; b.frequency.setValueAtTime(e.f, t); b.Q.value = e.q ?? 1;
  if (e.to) b.frequency.exponentialRampToValueAtTime(e.to, t + e.d);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(e.g ?? 0.3, t + (e.a ?? 0.005));
  g.gain.exponentialRampToValueAtTime(0.0001, t + e.d);
  s.connect(b).connect(g).connect(e.bus ?? out); s.start(t, Math.random()); s.stop(t + e.d + 0.05);
}
const seq = (fs: number[], step: number, o: Env & { type?: OscillatorType }) => fs.forEach((f, i) => f && tone(f, { ...o, at: (o.at ?? 0) + i * step }));

function crowd(d: number, g: number, at = 0) {
  noise({ f: 900, q: 0.6, d, g, a: d * 0.25, at });
  noise({ f: 1900, q: 1.2, d: d * 0.8, g: g * 0.5, a: d * 0.2, at });
  for (let i = 0; i < 4; i++) tone(1500 + Math.random() * 900, { type: 'sine', to: 2400 + Math.random() * 600, d: 0.35, g: g * 0.1, at: at + 0.15 + Math.random() * d * 0.5 });
}
const thud = () => { noise({ f: 420, q: 0.8, d: 0.07, g: 0.8, type: 'lowpass' }); tone(170, { to: 70, d: 0.09, g: 0.6, type: 'sine' }); };

export type Sfx = FxKind | 'dart' | 'double' | 'treble' | 'bull' | 'miss' | 'tap' | 'next' | 'undo' | 'big180' | 'start';
const BANK: Record<Sfx, () => void> = {
  dart: thud,
  double: () => { thud(); seq([660, 880], 0.06, { d: 0.16, g: 0.16 }); },
  treble: () => { thud(); seq([660, 830, 990], 0.055, { d: 0.18, g: 0.18 }); },
  bull: () => { thud(); seq([523, 784, 1046], 0.06, { d: 0.35, g: 0.2, type: 'square' }); },
  miss: () => { noise({ f: 1800, q: 3, d: 0.05, g: 0.35 }); tone(240, { to: 110, d: 0.25, g: 0.2 }); },
  tap: () => tone(520, { d: 0.05, g: 0.1 }),
  next: () => { noise({ f: 500, to: 2600, d: 0.22, g: 0.12, q: 1.5, a: 0.08 }); },
  undo: () => seq([520, 390], 0.06, { d: 0.09, g: 0.14 }),
  start: () => { seq([392, 392, 523, 659, 784], 0.1, { d: 0.22, g: 0.18, type: 'square' }); crowd(1.4, 0.12, 0.3); },
  good: () => seq([587, 784], 0.08, { d: 0.2, g: 0.2 }),
  great: () => { seq([523, 659, 784, 1046], 0.08, { d: 0.3, g: 0.2, type: 'square' }); crowd(1.2, 0.14); },
  big180: () => { seq([392, 523, 659, 784, 1046, 1318], 0.09, { d: 0.5, g: 0.2, type: 'square' }); crowd(2.8, 0.32); },
  bad: () => seq([330, 262], 0.12, { d: 0.2, g: 0.2 }),
  bust: () => { [233, 220, 207].forEach((f, i) => tone(f, { type: 'sawtooth', d: 0.26, g: 0.17, at: i * 0.24 })); tone(196, { type: 'sawtooth', to: 130, d: 0.9, g: 0.18, at: 0.72 }); },
  legwin: () => { seq([523, 659, 784, 659, 784], 0.1, { d: 0.28, g: 0.18, type: 'square' }); crowd(1.8, 0.22); },
  win: () => { seq([523, 523, 523, 698, 880, 784, 880, 1046], 0.13, { d: 0.4, g: 0.18, type: 'square' }); seq([131, 0, 131, 175, 220, 196, 220, 262], 0.13, { d: 0.3, g: 0.25 }); crowd(3.5, 0.34, 0.2); },
  boom: () => { noise({ f: 900, to: 60, d: 1.1, g: 1, type: 'lowpass' }); tone(110, { to: 30, d: 0.8, g: 0.7, type: 'sine' }); },
  coin: () => seq([988, 1319], 0.07, { d: 0.35, g: 0.14, type: 'square' }),
  climb: () => seq([392, 440, 494, 523, 587, 659, 740, 784], 0.055, { d: 0.12, g: 0.18 }),
  slide: () => tone(880, { to: 150, d: 0.75, g: 0.25 }),
  splat: () => { noise({ f: 700, to: 180, d: 0.25, g: 0.7, q: 2 }); tone(150, { to: 60, d: 0.2, g: 0.4 }); },
  gallop: () => [0, 0.09, 0.24, 0.33, 0.48, 0.57].forEach(at => { tone(420, { to: 200, d: 0.05, g: 0.3, at }); noise({ f: 1100, d: 0.03, g: 0.25, at, q: 3 }); }),
  tick: () => { tone(1500, { d: 0.03, g: 0.2, type: 'square' }); tone(1100, { d: 0.03, g: 0.2, at: 0.25, type: 'square' }); },
  out: () => { seq([392, 370, 349, 330], 0.13, { d: 0.22, g: 0.2, type: 'sawtooth' }); },
  heal: () => seq([523, 784, 1046], 0.09, { d: 0.4, g: 0.16, type: 'sine' }),
  claim: () => { tone(300, { to: 900, d: 0.14, g: 0.25 }); tone(1100, { d: 0.12, g: 0.12, at: 0.12 }); },
  pop: () => { noise({ f: 2400, d: 0.05, g: 0.6, q: 0.7 }); tone(700, { to: 1500, d: 0.07, g: 0.2 }); },
  alarm: () => seq([880, 660, 880, 660], 0.14, { d: 0.13, g: 0.16, type: 'square' }),
  splash: () => noise({ f: 1400, to: 400, d: 0.6, g: 0.5, q: 0.8, a: 0.03 }),
  zap: () => tone(1800, { to: 160, d: 0.22, g: 0.2, type: 'sawtooth' }),
};
export function sfx(k: Sfx) { if (settings.value.sound && ctx) BANK[k]?.(); }

/* --- Original walk-on themes, arranged for the bar rather than arcade bleeps. --- */
interface Riff { name: string; bpm: number; n: number[]; lead: OscillatorType; minor: boolean; groove: 'funk' | 'rock' | 'dance' | 'march' | 'swing' }
export const RIFFS: Riff[] = [
  { name: 'Strut', bpm: 108, n: [262, 0, 262, 311, 0, 349, 370, 392], lead: 'sawtooth', minor: true, groove: 'funk' },
  { name: 'Fanfare', bpm: 124, n: [392, 392, 392, 523, 0, 392, 523, 659], lead: 'sawtooth', minor: false, groove: 'march' },
  { name: 'Disco', bpm: 126, n: [440, 880, 440, 880, 392, 784, 349, 698], lead: 'triangle', minor: false, groove: 'dance' },
  { name: 'Knees-up', bpm: 132, n: [523, 659, 784, 659, 880, 784, 659, 523], lead: 'triangle', minor: false, groove: 'swing' },
  { name: 'Villain', bpm: 94, n: [147, 0, 147, 156, 147, 0, 208, 196], lead: 'sawtooth', minor: true, groove: 'rock' },
  { name: 'Arcade', bpm: 150, n: [523, 784, 1046, 784, 1175, 1046, 1568, 0], lead: 'square', minor: false, groove: 'dance' },
  { name: 'Western', bpm: 117, n: [587, 784, 587, 784, 587, 0, 466, 523], lead: 'triangle', minor: false, groove: 'swing' },
  { name: 'Moonwalk', bpm: 110, n: [220, 262, 294, 330, 294, 262, 220, 196], lead: 'triangle', minor: true, groove: 'funk' },
];
let riffBus: GainNode | null = null, riffEnd: ReturnType<typeof setTimeout> | undefined;
let callerAudible = false;
function duckRiff(on: boolean) {
  callerAudible = on;
  if (!ctx || !riffBus) return;
  riffBus.gain.setTargetAtTime(on ? 0.27 : 0.82, ctx.currentTime, 0.06);
}
export function stopRiff() {
  clearTimeout(riffEnd);
  if (riffBus) {
    const old = riffBus; riffBus = null;
    if (ctx) old.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.025);
    setTimeout(() => { try { old.disconnect(); } catch { /* already closed */ } }, 100);
  }
}
function bassPitch(f: number) { while (f > 125) f /= 2; while (f < 55) f *= 2; return f; }
export function riff(i: number) {
  if (!settings.value.sound || !ctx) return;
  const r = RIFFS[Number.isInteger(i) && i >= 0 ? i % RIFFS.length : 0], st = 30 / r.bpm;
  stopRiff();
  const bus = ctx.createGain(); riffBus = bus; bus.gain.value = callerAudible ? 0.27 : 0.82; bus.connect(out);
  const root = bassPitch(r.n.find(Boolean) ?? 262), swing = r.groove === 'swing' || r.groove === 'funk';
  const chords = [1, 2 ** ((r.minor ? 3 : 4) / 12), 2 ** (7 / 12)];
  for (let k = 0; k < 16; k++) {
    const at = 0.04 + k * st + (swing && k % 2 ? st * 0.16 : 0), note = r.n[k % 8];
    if (note) {
      tone(note, { at, d: st * 0.97, g: 0.19, a: 0.014, hold: 0.55, type: r.lead, filter: r.groove === 'rock' ? 2100 : 3200, bus });
      tone(note * (k >= 8 ? 1.5 : 1.003), { at: at + 0.012, d: st * 0.72, g: 0.035, type: 'triangle', bus });
    }
    if (r.groove === 'dance' ? k % 2 === 0 : [0, 3, 4, 7].includes(k % 8)) {
      tone(115, { at, to: 46, d: 0.14, g: 0.34, type: 'sine', bus });
      const low = bassPitch(note || root);
      tone(low, { at, d: st * 1.4, g: 0.19, hold: 0.4, type: 'triangle', bus });
      tone(low * 2, { at, d: st * 0.9, g: 0.055, hold: 0.26, type: 'triangle', bus });
    }
    if (k % 4 === 2 || (r.groove === 'march' && k % 8 === 7)) {
      noise({ at, f: 1550, q: 0.6, d: 0.13, g: 0.14, bus });
      tone(180, { at, to: 110, d: 0.065, g: 0.07, bus });
    }
    noise({ at, f: 7500, type: 'highpass', d: k % 2 ? 0.09 : 0.035, g: k % 2 ? 0.035 : 0.025, bus });
    if ([1, 6, 9, 14].includes(k)) for (const m of chords) tone(root * 4 * m, { at, d: st * 0.87, g: 0.042, a: 0.016, hold: 0.43, type: r.groove === 'rock' ? 'sawtooth' : 'triangle', filter: 1900, bus });
  }
  const endAt = 16 * st + 0.04;
  for (const m of chords) tone(root * 4 * m, { at: endAt, d: 0.65, g: 0.08, a: 0.025, hold: 0.4, type: r.lead, filter: 2400, bus });
  tone(root, { at: endAt, d: 0.5, g: 0.17, type: 'triangle', bus });
  riffEnd = setTimeout(() => { if (riffBus === bus) { riffBus = null; bus.disconnect(); } }, (endAt + 0.85) * 1000);
}

/* --- Background funk: a two-bar bass, hats and a rhodes stab, scheduled ahead --- */
let timer: ReturnType<typeof setInterval> | undefined, step = 0, nextAt = 0;
const BASS = [82, 0, 0, 82, 0, 98, 0, 110, 0, 0, 123, 0, 110, 0, 98, 0, 82, 0, 0, 82, 0, 147, 0, 123, 0, 110, 0, 98, 0, 92, 87, 0];
export function startMusic() {
  if (timer || !ctx || !settings.value.music) return;
  nextAt = ctx.currentTime + 0.1; step = 0;
  timer = setInterval(() => {
    if (!ctx || ctx.state !== 'running') return;
    if (nextAt < ctx.currentTime) nextAt = ctx.currentTime + 0.05;
    while (nextAt < ctx.currentTime + 0.25) {
      const at = nextAt - ctx.currentTime, i = step % 32, b = BASS[i];
      if (b) tone(b, { at, d: 0.2, g: 0.16, type: 'triangle' });
      noise({ f: 7000, type: 'highpass', at, d: i % 4 === 2 ? 0.1 : 0.03, g: i % 2 ? 0.015 : 0.035 });
      if (i % 8 === 0) tone(120, { to: 45, at, d: 0.12, g: 0.25, type: 'sine' });
      if (i % 8 === 4) noise({ f: 1700, at, d: 0.12, g: 0.09, q: 0.7 });
      if (i === 6 || i === 22 || i === 27) [330, 392, 494, 587].forEach(f => tone(f, { at, d: 0.16, g: 0.025, type: 'square' }));
      nextAt += 60 / 104 / 4 * (step % 2 ? 0.88 : 1.12); step++;
    }
  }, 80);
}
export function stopMusic() { clearInterval(timer); timer = undefined; }

/* --- Caller: prefer downloaded English voices, offer delivery styles, protect big calls. --- */
let primed = false;
export function voices(): SpeechSynthesisVoice[] {
  return typeof speechSynthesis === 'undefined' ? [] : speechSynthesis.getVoices().filter(v => v.lang.toLowerCase().startsWith('en'));
}
export function pickVoice(vs: SpeechSynthesisVoice[], selected: string): SpeechSynthesisVoice | null {
  return vs.find(v => v.voiceURI === selected || v.name === selected) ?? [...vs].sort((a, b) => voiceScore(b) - voiceScore(a))[0] ?? null;
}
function voiceScore(v: SpeechSynthesisVoice) {
  return (v.localService ? 100 : 0) + (v.lang.toLowerCase() === 'en-gb' ? 40 : 0)
    + (/premium|enhanced|natural/i.test(v.name) ? 20 : 0) + (/daniel|arthur|george|ryan/i.test(v.name) ? 10 : 0);
}
export function callerDelivery(style: string, hype: boolean) {
  if (style === 'calm') return { rate: 0.98, pitch: 1.0 };
  if (style === 'pub') return { rate: hype ? 0.9 : 1.02, pitch: hype ? 1.08 : 1.0 };
  return { rate: hype ? 0.81 : 1.02, pitch: hype ? 0.83 : 0.97 };
}
function primeVoice() {
  if (primed || typeof speechSynthesis === 'undefined') return;
  primed = true;
  const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u);
}
let sayTimer: ReturnType<typeof setTimeout> | undefined, fallback: ReturnType<typeof setTimeout> | undefined;
let callId = 0, important = false, queued = '';
export function clearCaller() {
  ++callId; clearTimeout(sayTimer); clearTimeout(fallback); important = false; queued = ''; duckRiff(false);
  if (typeof speechSynthesis !== 'undefined' && (speechSynthesis.speaking || speechSynthesis.pending)) speechSynthesis.cancel();
}
/** Routine scores may be replaced, but the next-player call waits for big results. */
export function say(text: string, hype = false) {
  if (!settings.value.voice || typeof speechSynthesis === 'undefined' || !text.trim()) return;
  if (important && !hype) { queued = text; return; }
  const id = ++callId; clearTimeout(sayTimer); clearTimeout(fallback); queued = ''; important = hype;
  const busy = speechSynthesis.speaking || speechSynthesis.pending;
  if (busy) speechSynthesis.cancel();
  const done = () => {
    if (id !== callId) return;
    ++callId; clearTimeout(fallback); important = false; duckRiff(false);
    const next = queued; queued = ''; if (next) say(next);
  };
  // Safari may drop speech dispatched immediately after cancel().
  sayTimer = setTimeout(() => {
    if (id !== callId || !settings.value.voice) { done(); return; }
    const u = new SpeechSynthesisUtterance(text), v = pickVoice(voices(), settings.value.voiceName);
    if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-GB';
    Object.assign(u, callerDelivery(settings.value.callerStyle, hype)); u.volume = settings.value.volume;
    u.onend = done; u.onerror = done; duckRiff(true);
    fallback = setTimeout(done, Math.max(2500, Math.min(12000, text.length * 120 + 1000)));
    try { speechSynthesis.speak(u); } catch { done(); }
  }, busy ? 140 : 0);
}
