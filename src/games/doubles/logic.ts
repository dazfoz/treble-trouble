import type { G, GameDef, Hit } from '../../engine/types';
import { D, IB } from '../../engine/hits';

/** hits[p][i]: darts in target i (0..19 = D1..D20, 20 = inner bull); -1 until that target has been thrown at. */
export interface Doubles { hits: number[][]; tot: number[]; thrown: number[] }
export const ROUNDS = 21;
export const bed = (round: number): Hit => round > 20 ? IB : D(round);
export const bedName = (round: number) => round > 20 ? 'Bull' : 'D' + round;
const onIt = (h: Hit, round: number) => h.m === 2 && h.n === (round > 20 ? 25 : round);
const rnd = (g: G) => Math.min(ROUNDS, g.round);
export const cleared = (s: Doubles, p: number) => s.hits[p].filter(v => v > 0).length;

export const doubles: GameDef<Doubles> = {
  id: 'doubles', name: 'Doubles Round the Board', tag: 'Every double in turn. Find your weak ones.', group: 'practice', colour: 'teal', min: 1, max: 8, mins: '10 min',
  rules: {
    goal: 'Throw three darts at every double from 1 to 20 and then the bull, and hit as many as you can.',
    turn: [
      'Each round has one target for everybody: double 1 in round one, double 2 in round two, up to double 20. Round 21 is the inner bull.',
      'Throw all three darts at the target. Every dart that lands in it counts as one hit.',
      'Then you move on to the next double, whether you hit it or not.',
      'The ring on screen fills in as you go: green with the number of hits, red for a double you missed with all three.',
    ],
    scoring: [
      ['The round’s double', 'One hit'],
      ['Inner bull, in round 21', 'One hit'],
      ['Anything else', 'Nothing. Singles, trebles and other doubles don’t count'],
    ],
    win: 'After the bull round, the player with the most hits out of 63 darts wins, and equal totals share it. On your own you are playing for your best total.',
    notes: [
      { q: 'I hit double 16 while aiming at double 8. Does it count?', a: 'No. Only the double for that round counts.' },
      { q: 'Does the outer bull count in the last round?', a: 'No. It has to be the inner bull.' },
      { q: 'What is the ring for?', a: 'It is your own map of the doubles. Red beds are the ones to go and practise.' },
      { q: 'What is a good score?', a: 'Ten hits is steady pub standard. Twenty or more and you should be playing for the team.' },
    ],
    tip: 'Notice which side of the board your red beds are on. Most players have a weak side.',
  },
  init: g => ({ hits: Array.from({ length: g.n }, () => Array(ROUNDS).fill(-1)), tot: Array(g.n).fill(0), thrown: Array(g.n).fill(0) }),
  turnStart(s, g) { s.hits[g.p][rnd(g) - 1] = 0; },
  dart(s, h, g) {
    const p = g.p, r = rnd(g);
    s.thrown[p]++;
    if (!onIt(h, r)) return;
    s.tot[p]++;
    const k = ++s.hits[p][r - 1];
    g.fx(k === 3 ? { k: 'great', text: 'All three!', say: 'All three!' } : { k: 'good', say: r > 20 ? 'Bullseye!' : k === 2 ? 'And again' : undefined });
  },
  turnEnd(s, g) { if (!s.hits[g.p][rnd(g) - 1]) g.fx({ k: 'bad' }); },
  roundEnd(s, g) {
    if (g.round < ROUNDS) return;
    const best = Math.max(...s.tot), w = s.tot.flatMap((v, p) => v === best ? [p] : []);
    g.fx({ k: 'win', p: w[0], text: g.n === 1 ? `${best} hits!` : w.length > 1 ? 'Shared win!' : `${g.names[w[0]]} wins!`, say: g.n === 1 ? `All done. ${best} hits` : w.length > 1 ? `It’s a tie on ${best}` : `${g.names[w[0]]} wins with ${best} hits` });
    g.win(w);
  },
  score: (s, p) => ({ main: s.tot[p], sub: `from ${s.thrown[p]} darts` }),
  prompt: (_s, g) => g.round > 20 ? 'Three darts at the bullseye' : `Three darts at double ${g.round}`,
  paint: (_s, g) => ({ lit: [g.round > 20 ? 'IB' : 'D' + g.round] }),
  aim: (_s, g) => bed(rnd(g)),
  stats: (s, p) => ({ 'Doubles hit': s.tot[p], 'Hit rate %': s.thrown[p] ? s.tot[p] / s.thrown[p] * 100 : 0, 'Different doubles': cleared(s, p) }),
};
