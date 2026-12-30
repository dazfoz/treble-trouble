import type { G, GameDef, Hit } from '../../engine/types';
import { D, IB, OB, S, T, pts } from '../../engine/hits';

/** start: the thrower's total when they stepped up. `hit[p]` counts times p was sent back, to replay the bonk. */
export interface Gotcha { pts: number[]; start: number; got: number[]; hit: number[]; best: number[]; bonks: number }
export const CAP = 30;
export const target = (g: G) => Number(g.opts.target) || 301;
/** One dart worth exactly d, if there is one. Singles first, as they are easiest. */
export function oneDart(d: number): Hit | null {
  return d < 1 ? null : d <= 20 ? S(d) : d === 25 ? OB : d === 50 ? IB : d % 2 === 0 && d <= 40 ? D(d / 2) : d % 3 === 0 && d <= 60 ? T(d / 3) : null;
}
/** Every bed worth exactly d. */
export function beds(d: number): string[] {
  const r: string[] = [];
  if (d >= 1 && d <= 20) r.push('S' + d);
  if (d % 2 === 0 && d >= 2 && d <= 40) r.push('D' + d / 2);
  if (d % 3 === 0 && d >= 3 && d <= 60) r.push('T' + d / 3);
  if (d === 25) r.push('OB');
  if (d === 50) r.push('IB');
  return r;
}
/** Rivals the thrower could land on with one dart: highest total first. */
export function chances(s: Gotcha, g: G) {
  const me = s.pts[g.p];
  return g.names.map((_, q) => ({ q, d: s.pts[q] - me })).filter(x => x.q !== g.p && s.pts[x.q] > 0 && beds(x.d).length > 0).sort((a, b) => b.d - a.d);
}

export const gotcha: GameDef<Gotcha> = {
  id: 'gotcha', name: 'Gotcha!', tag: 'Count up to 301. Land on a rival to zero them.', group: 'classic', colour: 'pink', min: 2, max: 8, mins: '15 min',
  rules: {
    goal: 'Count up from nothing to exactly 301, and send rivals back to zero by landing on their score.',
    turn: [
      'Throw three darts. Each one is added to your total straight away.',
      'If a dart brings your total level with another player’s total, gotcha! They go back to zero.',
      'You must finish on exactly 301. If a dart takes you past it you are bust: your total goes back to what it was at the start of the turn and the turn ends.',
    ],
    scoring: [
      ['Any dart', 'Added to your total: singles, doubles, trebles and bulls at face value'],
      ['Landing exactly on a rival’s total', 'They drop to zero'],
      ['Going past the target', 'Bust. Back to your total at the start of the turn'],
      ['Landing exactly on the target', 'You win'],
    ],
    win: `The first player to land exactly on the target wins on the spot. If nobody has after ${CAP} rounds, the highest total wins and equal totals share it.`,
    notes: [
      { q: 'When is a gotcha checked?', a: 'After every dart, not just at the end of the turn. You can land on one rival with your first dart and another with your third.' },
      { q: 'I got someone and then went bust. Do they get their points back?', a: 'No. Their score stays at zero. Only your own total is put back.' },
      { q: 'Can I be caught while I’m on zero?', a: 'No. There is nothing to lose, so a player on zero is safe.' },
      { q: 'I busted back to a total that matches someone else. Is that a gotcha?', a: 'No. Only a dart that scores can catch someone.' },
      { q: 'Do I need a double to finish?', a: 'No. Any dart that lands you exactly on the target wins.' },
      { q: 'What does the target option change?', a: 'Only how far you count: 201 for a quick game, 501 for a long one.' },
    ],
    tip: 'Watch the gap to the player just ahead of you. If it’s a number you can hit, it’s worth more than a treble 20.',
  },
  options: [{ key: 'target', label: 'Count up to', def: 301, choices: [{ v: 201, label: '201' }, { v: 301, label: '301' }, { v: 501, label: '501' }] }],
  init: g => ({ pts: Array(g.n).fill(0), start: 0, got: Array(g.n).fill(0), hit: Array(g.n).fill(0), best: Array(g.n).fill(0), bonks: 0 }),
  turnStart(s, g) { s.start = s.pts[g.p]; },
  dart(s, h, g) {
    const p = g.p, t = s.pts[p] + pts(h);
    if (!h.m) return;
    if (t > target(g)) { s.pts[p] = s.start; g.fx({ k: 'bust', text: 'Bust!', say: 'Too many. Bust' }); g.endTurn(); return; }
    s.pts[p] = t; s.best[p] = Math.max(s.best[p], t - s.start);
    if (t === target(g)) { g.fx({ k: 'win', text: `${t}!`, say: `${t}! ${g.names[p]} wins` }); g.win([p]); return; }
    const caught = g.names.flatMap((_, q) => q !== p && s.pts[q] === t ? [q] : []);
    for (const q of caught) { s.pts[q] = 0; s.hit[q]++; s.got[p]++; s.bonks++; g.fx({ k: 'zap', p: q }); }
    if (caught.length) g.fx({ k: 'boom', text: 'Gotcha!', say: `Gotcha! ${caught.map(q => g.names[q]).join(' and ')} ${caught.length > 1 ? 'go' : 'goes'} back to zero` });
  },
  roundEnd(s, g) {
    if (g.round < CAP) return;
    const best = Math.max(...s.pts), w = s.pts.flatMap((v, p) => v === best ? [p] : []);
    g.fx({ k: 'win', p: w[0], text: w.length > 1 ? 'Shared win!' : `${g.names[w[0]]} wins!`, say: w.length > 1 ? 'Time’s up. It’s a tie' : `Time’s up. ${g.names[w[0]]} wins with ${best}` });
    g.win(w);
  },
  score: (s, p, g) => ({ main: s.pts[p], sub: `${target(g) - s.pts[p]} to go` }),
  prompt(s, g) {
    const left = target(g) - s.pts[g.p], c = chances(s, g)[0];
    if (oneDart(left)) return `Hit exactly ${left} to win!`;
    if (c) return `${c.d} sends ${g.names[c.q].slice(0, 12)} to zero`;
    return left < 60 ? `${left} to go. Don’t go over` : `${left} to go. Score big`;
  },
  paint(s, g) {
    const left = target(g) - s.pts[g.p], own: Record<string, number> = {};
    for (const c of chances(s, g).reverse()) for (const k of beds(c.d)) own[k] = c.q;
    return { hint: true, own, lit: [...beds(left), ...Object.keys(own)] };
  },
  aim(s, g) {
    const left = target(g) - s.pts[g.p], fin = oneDart(left), c = chances(s, g)[0];
    if (fin) return fin;
    if (c) return oneDart(c.d)!;
    if (left > 80) return T(20);
    if (left > 40) return S(20);
    return S(Math.max(1, left - 20));
  },
  stats: (s, p) => ({ Score: s.pts[p], Gotchas: s.got[p], 'Best turn': s.best[p] }),
};
