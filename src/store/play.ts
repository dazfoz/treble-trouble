import { signal } from '@preact/signals';
import type { Action, Fx, Hit } from '../engine/types';
import { Session } from '../engine/session';
import { BOTS, botThrow } from '../engine/bot';
import { pts } from '../engine/hits';
import { gameById } from '../games/registry';
import { history, live, players as roster, settings, tallies, blankTally, type Live, type Night } from './store';
import { clearCaller, riff, say, sfx, stopRiff, type Sfx } from '../audio/audio';
import { burst, shake } from '../ui/fx';
import { newTrophies } from './trophies';

export type Route =
  | { s: 'home' } | { s: 'setup'; id: string } | { s: 'play' } | { s: 'players' }
  | { s: 'player'; id: string } | { s: 'settings' } | { s: 'night' };
export const route = signal<Route>({ s: 'home' });
export const go = (r: Route) => { route.value = r; };

export interface Callout { id: number; text: string; k: string; big: boolean; colour: string }
export const callout = signal<Callout | null>(null);
/** Bumped after every change to the running game; components read it to redraw. */
export const tick = signal(0);
/** Player name to flash up when the oche changes hands. */
export const stepUp = signal<{ id: number; p: number } | null>(null);
export const showResults = signal(false);
export const autoLeft = signal<number | null>(null);
export const editing = signal<number | null>(null);

export let sess: Session | null = null;
export let cur: Live | null = null;

let ids = 0;
let botT: ReturnType<typeof setTimeout> | undefined, autoT: ReturnType<typeof setInterval> | undefined;
let winT: ReturnType<typeof setTimeout> | undefined;
let resT: ReturnType<typeof setTimeout> | undefined, callT: ReturnType<typeof setTimeout> | undefined;
const stopTimers = () => { clearTimeout(botT); clearInterval(autoT); clearTimeout(resT); clearTimeout(winT); autoLeft.value = null; };

export function startGame(l: Live) {
  const mod = gameById(l.game);
  if (!mod) { live.value = { v: null }; go({ s: 'home' }); return; }
  stopTimers(); clearCaller(); stopRiff();
  paused = false;
  stepUp.value = null;
  cur = l;
  sess = new Session(mod.def, l.players.map(p => p.name), l.opts, l.seed, l.first, l.log);
  callout.value = null; editing.value = null;
  showResults.value = sess.g.over;
  save(); go({ s: 'play' });
  tick.value++;
  if (!l.log.length) { if (!walkOn()) sfx('start'); flashStep(); say(`${l.players[sess.g.p].name} to the oche! Game on!`, true); }
  schedule();
}

function save() {
  if (cur && sess) { cur = { ...cur, log: sess.log.slice() }; live.value = { v: cur }; }
}
const isBot = (p: number) => cur?.players[p]?.bot;

function walkOn() {
  if (!sess || !cur || settings.value.walkOns === 'off' || !settings.value.sound || isBot(sess.g.p)) return false;
  if (settings.value.walkOns === 'first' && sess.g.round !== 1) return false;
  riff(cur.players[sess.g.p].riff); return true;
}

function flashStep() {
  if (!sess || !cur || cur.players.length < 2) return;
  stepUp.value = { id: ++ids, p: sess.g.p };
}

export function act(a: Action) {
  if (!sess || !cur) return;
  const s = sess, before = s.g.p, wasAwaiting = s.g.awaiting;
  if (!s.apply(a)) return;
  clearInterval(autoT); autoLeft.value = null; editing.value = null;
  if (a.t === 'd') dartSound(a.h);
  else if (a.t === 'n' && !s.g.over) sfx('next');
  playFx(s.takeFx());
  save();
  tick.value++;
  if (s.g.over) finish();
  else if (a.t === 'n' && (s.g.p !== before || wasAwaiting)) {
    flashStep(); walkOn();
    const f = s.def.prompt?.(s.s, s.g);
    if (s.g.n > 1) say(`${s.names[s.g.p]}, to the oche.${s.def.id.endsWith('01') && f?.startsWith('You need') ? ` ${f}` : ''}`);
  }
  schedule();
}

function dartSound(h: Hit) {
  const k: Sfx = !h.m ? 'miss' : h.n === 25 ? 'bull' : h.m === 3 ? 'treble' : h.m === 2 ? 'double' : 'dart';
  sfx(k);
}

const BIG = new Set(['win', 'legwin', 'bust', 'boom', 'great', 'out']);
function playFx(q: Fx[]) {
  let d = 60;
  for (const f of q) {
    const colour = cur!.players[f.p ?? 0]?.colour ?? '#ffc23d';
    setTimeout(() => {
      sfx(f.text === '180!' ? 'big180' : f.k);
      if (f.text) show(f.text, f.k, BIG.has(f.k) || f.text === '180!', colour);
      if (f.k === 'win' || f.k === 'legwin' || f.k === 'great') burst(f.text === '180!' || f.k === 'win' ? 160 : 70, colour);
      if (f.k === 'boom' || f.k === 'bust' || f.k === 'splat') shake();
    }, d);
    if (f.text) d += 550;
  }
  const s = q.filter(f => f.say).map(f => f.say).join('. ');
  if (s) say(s, q.some(f => f.k === 'great' || f.k === 'win' || f.k === 'legwin'));
}
function show(text: string, k: string, big: boolean, colour: string) {
  callout.value = { id: ++ids, text, k, big, colour };
  clearTimeout(callT);
  callT = setTimeout(() => { callout.value = null; }, big ? 1700 : 950);
}
export const dismissCallout = () => { callout.value = null; };

function finish() {
  const w = sess!.g.winners;
  const tune = w.length === 1 ? cur!.players[w[0]].riff : null, l = cur!.seed;
  if (tune !== null && settings.value.walkOns !== 'off') winT = setTimeout(() => { if (cur?.seed === l && sess?.g.over) riff(tune); }, 1700);
  resT = setTimeout(() => { showResults.value = true; }, settings.value.motion === 'calm' ? 700 : 2300);
}

/** Line up whatever happens next without a tap: a bot's dart, or passing the oche on. */
function schedule() {
  clearTimeout(botT); clearInterval(autoT); autoLeft.value = null;
  if (paused || !sess || sess.g.over || route.value.s !== 'play') return;
  const g = sess.g, bot = isBot(g.p);
  if (g.awaiting) {
    if (bot) botT = setTimeout(() => { if (!paused) act({ t: 'n', b: 1 }); }, 1500);
    else if (settings.value.auto) {
      autoLeft.value = settings.value.auto;
      autoT = setInterval(() => {
        if (editing.value !== null || paused) return;
        if ((autoLeft.value = (autoLeft.value ?? 1) - 1) <= 0) act({ t: 'n' });
      }, 1000);
    }
    return;
  }
  if (!bot) return;
  botT = setTimeout(() => {
    if (paused) return;
    const c = sess!.def.choices?.(sess!.s, g).length ? sess!.def.botChoice?.(sess!.s, g) : null;
    if (c) act({ t: 'c', v: c, b: 1 });
    else act({ t: 'd', h: botThrow(sess!.def.aim(sess!.s, g), BOTS.find(b => b.id === bot)?.sigma ?? 38), b: 1 });
  }, g.darts.length ? 950 : 1500);
}

let paused = false;
/** Hold bots and countdowns while a sheet such as the rules is open. */
export function pause(on: boolean) {
  paused = on;
  if (on) { clearTimeout(botT); clearInterval(autoT); autoLeft.value = null; }
  else schedule();
}

export function undo() {
  if (!sess?.undo()) return;
  stopTimers(); clearCaller(); stopRiff();
  showResults.value = false; callout.value = null; editing.value = null;
  sfx('undo'); save(); tick.value++; schedule();
}
export function fixDart(i: number, h: Hit) {
  if (!sess?.editDart(i, h)) return;
  stopTimers(); clearCaller(); stopRiff();
  editing.value = null; showResults.value = false;
  sfx('tap'); save(); tick.value++;
  if (sess.g.over) finish(); else schedule();
}

/** What each player earned in the finished game, before it is saved. */
export function earned(): { p: number; id: string }[] {
  if (!sess || !cur || !sess.g.over || cur.committed) return [];
  return cur.players.flatMap((pl, p) => pl.bot ? [] : newTrophies(sess!, p, tallies.value[pl.id] ?? blankTally(), !!cur!.players.find(q => q.bot === 'b5')).map(id => ({ p, id })));
}

/** Save the finished game into history and player stats. */
export function commit() {
  if (!sess || !cur || !sess.g.over || cur.committed) return;
  const g = sess.g, s = sess, l = cur;
  const won = earned();
  const all = { ...tallies.value };
  l.players.forEach((pl, p) => {
    if (pl.bot || !roster.value.some(r => r.id === pl.id)) return;
    const t = structuredClone(all[pl.id] ?? blankTally()), w = g.winners.includes(p);
    t.games++; if (w) t.wins++;
    const [bp, bw] = t.byGame[l.game] ?? [0, 0];
    t.byGame[l.game] = [bp + 1, bw + (w ? 1 : 0)];
    for (const h of s.thrown[p]) {
      t.darts++; t.points += pts(h);
      const k = h.m ? 'SDT'[h.m - 1] + h.n : 'M';
      t.segs[k] = (t.segs[k] ?? 0) + 1;
    }
    for (const u of s.turns) if (u.p === p && (u.typed !== undefined || u.darts.length === 3)) {
      if (u.typed !== undefined) { t.darts += 3; t.typed = (t.typed ?? 0) + 3; t.points += u.typed; }
      const v = u.typed ?? u.darts.reduce((a, h) => a + pts(h), 0);
      if (v === 180) t.n180++; else if (v >= 140) t.n140++; else if (v >= 100) t.n100++;
    }
    for (const [k, v] of Object.entries(s.def.stats?.(s.s, p, g) ?? {})) {
      const key = `${l.game}|${k}`;
      if (Number.isFinite(v)) t.best[key] = Math.max(t.best[key] ?? -Infinity, v);
    }
    for (const e of won) if (e.p === p) t.trophies[e.id] ??= Date.now();
    all[pl.id] = t;
  });
  tallies.value = all;
  history.value = [{
    at: Date.now(), game: l.game, players: l.players.map(p => p.id), names: l.players.map(p => p.name),
    winners: [...g.winners], scores: l.players.map((_, p) => String(s.def.score(s.s, p, g).main)),
  }, ...history.value].slice(0, 200);
  cur = { ...l, committed: true }; save();
}

export function leave() {
  stopTimers(); clearCaller(); stopRiff(); live.value = { v: null }; sess = null; cur = null;
  showResults.value = false; callout.value = null; go({ s: 'home' });
}
/** Step out but keep the game so it can be resumed. */
export function park() { stopTimers(); clearCaller(); stopRiff(); go({ s: 'home' }); }

export const newSeed = () => (Math.random() * 2 ** 31) | 0;

export function rematch() {
  if (!sess?.g.over || !cur) return;
  const l = cur; commit();
  startGame({ ...l, committed: false, log: [], seed: newSeed(), first: (l.first + 1) % l.players.length });
}
/** Party night: bank the point, then on to the next game (or the final table). */
export function nightNext(): Night {
  const l = cur!, n = l.night!, w = sess!.g.winners;
  if (!sess?.g.over || n.i >= n.games.length) return n;
  commit();
  const points = n.points.map((v, p) => v + (w.includes(p) ? 1 : 0));
  const night = { ...n, points, i: n.i + 1 };
  if (night.i < night.games.length) {
    const def = gameById(night.games[night.i])!.def;
    startGame({ game: def.id, opts: Object.fromEntries((def.options ?? []).map(o => [o.key, o.def])), seed: newSeed(), first: night.i % l.players.length, players: l.players, log: [], night });
  } else {
    cur = { ...cur!, night }; save(); tick.value++;
  }
  return night;
}
