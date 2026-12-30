import type { G, GameDef } from '../../engine/types';
import { S, neighbours, ORDER } from '../../engine/hits';

/** k: 0 ordinary, 1 golden, 2 bandit */
export interface Mole { n: number; k: number }
export interface Moles {
  up: Mole[];
  /** moles whacked this turn, for the stage */
  bonk: { n: number; k: number; pts: number }[];
  pts: number[]; whacks: number[]; best: number[];
  turn: number;         // points this turn
  start: number[];      // everyone's points when the round began: decides who the bandit robs
  rounds: number;
}
const ROUNDS: Record<string, number[]> = { quick: [5, 6, 6, 5, 4, 4, 3, 3], normal: [8, 10, 10, 8, 7, 6, 5, 5], long: [12, 15, 15, 12, 10, 9, 8, 8] };
export const roundsFor = (n: number, len: string) => (ROUNDS[len] ?? ROUNDS.normal)[Math.max(0, Math.min(7, n - 1))];
const WORTH = [1, 3, 2];
export const isFinal = (s: Moles, g: G) => g.round >= s.rounds;

function spawn(s: Moles, g: G, k: number) {
  const taken = new Set([...s.up.map(m => m.n), ...s.bonk.map(b => b.n)]);
  const free = Array.from({ length: 20 }, (_, i) => i + 1).filter(n => !taken.has(n));
  if (free.length) s.up.push({ n: free[g.int(free.length)], k });
}
/** The rival who was in front when the round began; ties are settled at random. */
function leader(s: Moles, g: G) {
  const rivals = g.names.map((_, q) => q).filter(q => q !== g.p && s.start[q] > 0 && s.pts[q] > 0);
  if (!rivals.length) return -1;
  const top = Math.max(...rivals.map(q => s.start[q])), best = rivals.filter(q => s.start[q] === top);
  return best[g.int(best.length)];
}
function whack(s: Moles, m: Mole, ring: number, g: G, respawn: boolean) {
  const p = g.p, pts = WORTH[m.k] * ring * (isFinal(s, g) ? 2 : 1);
  s.up = s.up.filter(x => x !== m);
  s.bonk.push({ n: m.n, k: m.k, pts });
  s.pts[p] += pts; s.turn += pts; s.whacks[p]++;
  if (m.k === 2) {
    const q = leader(s, g);
    if (q >= 0) { s.pts[q] = Math.max(0, s.pts[q] - pts); g.fx({ k: 'zap', p: q, text: 'Stop, thief!', say: `${pts} nicked from ${g.names[q]}` }); }
    else g.fx({ k: 'zap' });
  } else if (m.k === 1) g.fx({ k: 'coin', text: 'Golden mole!', say: `Golden mole. ${pts} points` });
  else g.fx({ k: 'pop' });
  if (respawn) spawn(s, g, 0);
}

export const moles: GameDef<Moles> = {
  id: 'moles', name: 'Whack-a-Mole', tag: 'Moles pop up on numbers. Bonk them.', group: 'party', colour: 'tangerine', min: 1, max: 8, mins: '10 min',
  rules: {
    goal: 'Whack more moles than anyone else by hitting the numbers they pop up on.',
    turn: [
      'When you step up, five moles pop up on five numbers: three ordinary ones, a golden one and a bandit. They’re lit on the board and shown in the garden.',
      'Hit a mole’s number to whack it. A double counts twice and a treble three times.',
      'Each time you whack one, an ordinary mole pops up somewhere new, so there are always five to aim at.',
      'When your turn ends the moles all scurry off and a fresh five pop up for the next player.',
    ],
    scoring: [
      ['Ordinary mole', '1 point'],
      ['Golden mole', '3 points'],
      ['Bandit mole', '2 points for you, and the rival who led at the start of the round loses 2'],
      ['Double or treble', 'Twice or three times the points, and the bandit steals twice or three times as much'],
      ['Outer bull', 'Whacks the best mole showing: golden, then bandit, then ordinary'],
      ['Inner bull', 'Mallet storm: whacks every mole showing'],
      ['A number with no mole', 'Nothing'],
    ],
    win: 'After the last round the most points wins. Players level on points share the win.',
    notes: [
      { q: 'How many rounds?', a: 'On your own 8, with 2 or 3 players 10, with 4 players 8, with 5 players 7, with 6 players 6, and with 7 or 8 players 5. Quick is a bit over half as many rounds and long is half as many again. The stage shows the round you’re on.' },
      { q: 'What happens in the last round?', a: 'It’s a gold rush. Every mole is worth double, and the bandit stays underground: a second golden mole pops up in its place. Nobody is out of it until the last dart.' },
      { q: 'Who does the bandit rob?', a: 'The rival who had the most points when the round began, never you. That way nobody is picked on just for throwing earlier in the round. If rivals were level it picks one at random. They can’t go below zero. In round one nobody has points yet, so the bandit is simply worth 2.' },
      { q: 'I hit a number where I’d already whacked a mole this turn.', a: 'Nothing happens. New moles never pop up in a hole you’ve already whacked this turn.' },
      { q: 'Is there a bandit when I play on my own?', a: 'No. You get four ordinary moles and a golden one.' },
    ],
    tip: 'Look for two moles side by side on the board. Aim between them and a wobbly dart still gets one.',
  },
  options: [{ key: 'len', label: 'Game length', def: 'normal', choices: [{ v: 'quick', label: 'Quick' }, { v: 'normal', label: 'Normal' }, { v: 'long', label: 'Long' }], help: 'How many rounds are played. Bigger groups get fewer rounds.' }],
  init: g => ({ up: [], bonk: [], pts: Array(g.n).fill(0), whacks: Array(g.n).fill(0), best: Array(g.n).fill(0), turn: 0, start: Array(g.n).fill(0), rounds: roundsFor(g.n, String(g.opts.len)) }),
  turnStart(s, g) {
    s.up = []; s.bonk = []; s.turn = 0;
    for (const k of [1, isFinal(s, g) ? 1 : g.n > 1 ? 2 : 0, 0, 0, 0]) spawn(s, g, k);
  },
  dart(s, h, g) {
    if (!h.m) return;
    if (h.n === 25) {
      if (h.m === 2) {
        const all = [...s.up];
        g.fx({ k: 'great', text: 'Mallet storm!', say: 'Mallet storm!' });
        for (const m of all) whack(s, m, 1, g, false);
        for (let i = 0; i < all.length; i++) spawn(s, g, 0);
      } else {
        const m = [1, 2, 0].map(k => s.up.find(x => x.k === k)).find(x => x);
        if (m) whack(s, m, 1, g, true);
      }
      return;
    }
    const m = s.up.find(x => x.n === h.n);
    if (m) whack(s, m, h.m, g, true);
  },
  turnEnd(s, g) {
    const p = g.p;
    if (s.turn > s.best[p]) s.best[p] = s.turn;
    if (s.turn >= 6) g.fx({ k: 'good', say: `${s.turn} points` });
  },
  roundEnd(s, g) {
    s.start = [...s.pts];
    if (g.round < s.rounds) return;
    const top = Math.max(...s.pts), w = s.pts.flatMap((v, i) => v === top ? [i] : []);
    g.fx({ k: 'win', p: w[0], text: w.length > 1 ? 'A tie!' : 'Top whacker!', say: w.length > 1 ? 'It’s a tie!' : `${g.names[w[0]]} wins with ${top} points` });
    g.win(w);
  },
  score: (s, p) => ({ main: s.pts[p], sub: s.pts[p] === 1 ? 'point' : 'points' }),
  prompt(s, g) {
    const ns = s.up.map(m => m.n).sort((a, b) => a - b), list = ns.length > 1 ? `${ns.slice(0, -1).join(', ')} or ${ns[ns.length - 1]}` : String(ns[0] ?? '');
    return isFinal(s, g) ? `Double points! ${ns.join(', ')}` : `Whack ${list}`;
  },
  paint: s => ({ lit: s.up.map(m => String(m.n)) }),
  aim(s) {
    const v = (n: number) => { const m = s.up.find(x => x.n === n); return m ? [1, 3, 2.5][m.k] : 0; };
    let best = s.up[0]?.n ?? 20, bv = -1;
    for (const n of ORDER) {
      const [a, b] = neighbours(n), x = v(n) + 0.25 * (v(a) + v(b));
      if (x > bv) { bv = x; best = n; }
    }
    return S(best);
  },
  stats: (s, p) => ({ Points: s.pts[p], 'Moles whacked': s.whacks[p], 'Best turn': s.best[p] }),
};
