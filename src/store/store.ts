import { signal, effect } from '@preact/signals';
import type { Action } from '../engine/types';

export interface Player { id: string; name: string; colour: string; face: number; riff: number; photo?: string; bot?: string }
export interface Settings {
  sound: boolean; voice: boolean; music: boolean; ignoreMute: boolean;
  volume: number; input: 'board' | 'keys'; totals: boolean; auto: 0 | 3 | 6; motion: 'full' | 'calm'; voiceName: string;
  callerStyle: 'arena' | 'pub' | 'calm'; walkOns: 'first' | 'every' | 'off';
}
export interface Tally {
  games: number; wins: number; darts: number; points: number;
  segs: Record<string, number>; best: Record<string, number>; byGame: Record<string, [number, number]>;
  /** darts scored as a typed total, so we don't know where they landed */
  typed?: number;
  n180: number; n140: number; n100: number; trophies: Record<string, number>;
}
export interface Result {
  at: number; game: string; players: string[]; names: string[]; winners: number[]; scores: string[];
}
export interface Live {
  game: string; opts: Record<string, string | number>; seed: number; first: number;
  players: Player[]; log: Action[]; night?: Night; committed?: boolean;
}
export interface Night { games: string[]; i: number; points: number[]; players: string[] }

/** Cheerful, all readable with ink text, and distinct from one another across a room. */
export const COLOURS = ['#ff6f59', '#ffc23d', '#35c9a5', '#ff8fc0', '#62b6ff', '#b794ff', '#b5dd4c', '#ff9e45'];

const PRE = 'tt1:';
function saved<T extends object>(key: string, def: T) {
  let v = def;
  try {
    const raw = localStorage.getItem(PRE + key);
    if (raw) { const o = JSON.parse(raw); v = Array.isArray(def) ? o : { ...def, ...o }; }
  } catch { /* unreadable or blocked storage: start fresh */ }
  const s = signal<T>(v);
  effect(() => { try { localStorage.setItem(PRE + key, JSON.stringify(s.value)); } catch { /* full or blocked */ } });
  return s;
}

export const players = saved<Player[]>('players', []);
export const settings = saved<Settings>('settings', {
  sound: true, voice: true, music: false, ignoreMute: false, volume: 0.8, input: 'board', totals: false, auto: 3, motion: 'full', voiceName: '', callerStyle: 'arena', walkOns: 'first',
});
export const tallies = saved<Record<string, Tally>>('tallies', {});
export const history = saved<Result[]>('history', []);
export const live = saved<{ v: Live | null }>('live', { v: null });
export const lastSetup = saved<{ ids: string[]; opts: Record<string, Record<string, string | number>> }>('setup', { ids: [], opts: {} });
export const favs = saved<string[]>('favs', []);

export const blankTally = (): Tally => ({
  games: 0, wins: 0, darts: 0, points: 0, segs: {}, best: {}, byGame: {}, n180: 0, n140: 0, n100: 0, trophies: {},
});

const KEYS = ['players', 'settings', 'tallies', 'history', 'setup', 'favs'];
export function exportData() {
  const o: Record<string, unknown> = { app: 'treble-trouble', v: 1 };
  for (const k of KEYS) o[k] = JSON.parse(localStorage.getItem(PRE + k) ?? 'null');
  return JSON.stringify(o);
}
/** Throws with a readable message if the file isn't one of ours. */
export function importData(text: string) {
  let o: any;
  try { o = JSON.parse(text); } catch { throw new Error('That file isn’t a Treble Trouble backup.'); }
  if (o?.app !== 'treble-trouble' || !Array.isArray(o.players)) throw new Error('That file isn’t a Treble Trouble backup.');
  players.value = o.players;
  if (o.settings) settings.value = { ...settings.value, ...o.settings };
  if (o.tallies) tallies.value = o.tallies;
  if (Array.isArray(o.history)) history.value = o.history;
  if (o.setup) lastSetup.value = o.setup;
  if (Array.isArray(o.favs)) favs.value = o.favs;
}
export const uid = () => Math.random().toString(36).slice(2, 10);
