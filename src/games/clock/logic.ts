import type { GameDef, G, Hit } from '../../engine/types';
import { IB } from '../../engine/hits';

export interface Clock { at: number[]; end: number; thrown: number[]; hits: number[] }
/** Targets are 1..20, then 21 stands for the bull. */
const RING = { any: '', doubles: 'D', trebles: 'T' } as Record<string, string>;
const isBull = (t: number) => t === 21;
export const targetName = (t: number, ring: string) => isBull(t) ? 'the bull' : ring === 'doubles' ? `double ${t}` : ring === 'trebles' ? `treble ${t}` : String(t);

function onTarget(h: Hit, t: number, ring: string) {
  if (isBull(t)) return h.n === 25 && (ring === 'any' || h.m === 2);
  return h.n === t && h.m > 0 && (ring === 'any' || (ring === 'doubles' ? h.m === 2 : h.m === 3));
}

export const clock: GameDef<Clock> = {
  id: 'clock', name: 'Round the Clock', tag: 'Hit 1 to 20 in order. First home wins.', group: 'classic', colour: 'teal', min: 1, max: 8, mins: '10 min',
  rules: {
    goal: 'Hit every number from 1 to 20 in order, before anyone else does.',
    turn: ['Aim for your number, which is lit on the board. Everyone starts on 1.', 'Hit it and you move straight on to the next number, even mid-turn.', 'Miss and you try again with your next dart.'],
    scoring: [['Your number', 'Move on one'], ['Any other number', 'Nothing happens']],
    win: 'The first player to finish the last number wins on the spot.',
    notes: [{ q: 'Do doubles and trebles count?', a: 'Yes, any part of the number counts. With skips turned on, a double moves you on two and a treble three, but you can never skip the last target.' }, { q: 'Which bull?', a: 'Either one. In the doubles and trebles games it has to be the inner bull.' }],
    tip: 'Aim for the fat outer part of the number. It’s the biggest target on the board.',
  },
  options: [
    { key: 'ring', label: 'What counts', def: 'any', choices: [{ v: 'any', label: 'Any hit' }, { v: 'doubles', label: 'Doubles only' }, { v: 'trebles', label: 'Trebles only' }] },
    { key: 'bull', label: 'Finish on the bull', def: 'no', choices: [{ v: 'no', label: 'No' }, { v: 'yes', label: 'Yes' }] },
    { key: 'skip', label: 'Doubles and trebles skip ahead', def: 'no', choices: [{ v: 'no', label: 'No' }, { v: 'yes', label: 'Yes' }], help: 'Only used when any hit counts.' },
  ],
  init: g => ({ at: Array(g.n).fill(1), end: g.opts.bull === 'yes' ? 21 : 20, thrown: Array(g.n).fill(0), hits: Array(g.n).fill(0) }),
  dart(s, h, g) {
    const p = g.p, ring = String(g.opts.ring);
    s.thrown[p]++;
    if (!onTarget(h, s.at[p], ring)) return;
    s.hits[p]++;
    if (s.at[p] === s.end) { s.at[p]++; g.fx({ k: 'win', text: 'Home!', say: `${g.names[p]} is round the clock!` }); g.win([p]); return; }
    const step = g.opts.skip === 'yes' && ring === 'any' && !isBull(s.at[p]) ? h.m : 1;
    s.at[p] = Math.min(s.end, s.at[p] + step);
    g.fx({ k: 'climb', text: step > 1 ? `Skip ${step}!` : undefined, say: targetName(s.at[p], ring) });
  },
  score: (s, p) => ({ main: s.at[p] > s.end ? 'Home' : isBull(s.at[p]) ? 'Bull' : s.at[p] }),
  prompt: (s, g) => `Hit ${targetName(s.at[g.p], String(g.opts.ring))}`,
  paint(s, g) { const t = s.at[g.p]; return { lit: [isBull(t) ? g.opts.ring === 'any' ? '25' : 'IB' : RING[g.opts.ring] + t] }; },
  aim(s, g: G) { const t = s.at[g.p]; return isBull(t) ? IB : { n: t, m: g.opts.ring === 'doubles' ? 2 : g.opts.ring === 'trebles' ? 3 : 1 }; },
  stats: (s, p) => ({ 'Hit rate %': s.thrown[p] ? s.hits[p] / s.thrown[p] * 100 : 0, 'Darts thrown': s.thrown[p] }),
};
