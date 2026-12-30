import type { G, GameDef, Hit } from '../../engine/types';
import { S, neighbours, pts } from '../../engine/hits';

export interface Heist {
  bank: number[]; bag: number; alarms: number[]; base: number[]; rounds: number;
  /** ticks that replay the alarm and the banking animations, and what was last banked or lost */
  trip: number; paid: number; ev: number; lastBag: number;
  lost: number[]; best: number[]; nicked: number[]; trips: number[];
}
/** Alarms at the start of a turn, and how many more are set after each dart. */
export const BASE = 5, MORE = 5;
export const final = (s: Heist, g: G) => g.round >= s.rounds;
export const worth = (s: Heist, g: G) => s.bag * (final(s, g) ? 2 : 1);
/** What the next dart is worth: single, double, then treble loot. */
export const mult = (g: G) => Math.min(3, g.darts.length + 1);
function wire(have: number[], k: number, g: G): number[] {
  const pool = Array.from({ length: 20 }, (_, i) => i + 1).filter(n => !have.includes(n)), a = [...have];
  for (let i = 0; i < k && pool.length; i++) a.push(pool.splice(g.int(pool.length), 1)[0]);
  return a.sort((x, y) => x - y);
}
/** Rough worth of throwing the next dart at a single: what it should pay, less what a stray into an alarm would cost. */
function value(s: Heist, n: number, m: number) {
  const f = s.alarms.length / 20, [a, b] = neighbours(n), hot = [a, b].filter(x => s.alarms.includes(x)).length;
  const pay = 0.45 * n + 0.2 * [a, b].filter(x => !s.alarms.includes(x)).reduce((x, y) => x + y, 0) + 0.15 * (1 - f) * 10;
  return m * pay - s.bag * (0.2 * hot + 0.15 * f);
}
function target(s: Heist, m: number): number {
  let best = 0;
  for (let n = 1; n <= 20; n++) if (!s.alarms.includes(n) && (!best || value(s, n, m) > value(s, best, m))) best = n;
  return best;
}
const top = (s: Heist) => { const m = Math.max(...s.bank); return s.bank.flatMap((b, i) => b === m ? [i] : []); };

export const heist: GameDef<Heist> = {
  id: 'heist', name: 'Bank Heist', tag: 'Fill the swag bag, then bank it or risk it.', group: 'party', colour: 'mustard', min: 1, max: 8, mins: '12 min',
  rules: {
    goal: 'Get away with the most loot. Fill your swag bag dart by dart and bank it before you trip an alarm.',
    turn: [
      'Four numbers are alarmed when you step up, the same four for everyone that round. They are red on the board and shown on the vault.',
      'Each dart that scores drops loot in your swag bag. The deeper you go the better it pays: your second dart counts double and your third counts treble.',
      'But after every dart four more numbers are alarmed, so the second dart faces 8 alarms and the third faces 12.',
      'After your first or second dart you can press “Bank it” to stash the bag and end your turn, or throw on. Hit an alarmed number and the bag is lost and your turn is over.',
    ],
    scoring: [
      ['A safe number', 'Its score goes in the bag: once for your first dart, twice for your second, three times for your third. Doubles and trebles count as usual on top'],
      ['An alarmed number, any ring', 'Alarm! The bag is lost and your turn ends'],
      ['Outer bull', '25 in the bag, and up to 25 is pinched from the richest rival’s bank'], ['Inner bull', '50 in the bag, and up to 50 is pinched from the richest rival’s bank'],
      ['Off the board', 'Nothing, and the bag is safe'],
    ],
    win: 'After the last round the player with the most in the bank wins. Players level on the same amount share the win.',
    notes: [
      { q: 'What happens if I throw all three darts safely?', a: 'The bag is banked for you. The same goes if you end your turn without pressing bank. Only an alarm loses it.' },
      { q: 'What is the big score?', a: 'In the last round every bag is worth double when it is banked. Nobody is out of it until the end.' },
      { q: 'Is the bull ever alarmed?', a: 'No, the bull is always safe, and its 25 or 50 is doubled or trebled for your second and third dart like any other loot. What you pinch is the plain 25 or 50. It comes straight out of a rival’s bank and is gone for good, even if you then lose the bag.' },
      { q: 'Who gets pinched from when rivals are level richest?', a: 'The one who throws soonest after you. A rival with nothing banked can’t be pinched from, and you still get your loot.' },
      { q: 'Do the extra alarms stay for the next player?', a: 'No. Each player starts their turn with just the round’s four alarms. The extra ones are picked at random as you throw, so they will be different for everyone.' },
      { q: 'What does the rounds option change?', a: 'How many turns everyone gets: 6, 8 or 10.' },
    ],
    tip: 'Look at the numbers either side of your target. A big number with an alarm next door is a trap once the bag is full.',
  },
  options: [{ key: 'rounds', label: 'Rounds', def: 8, choices: [{ v: 6, label: '6' }, { v: 8, label: '8' }, { v: 10, label: '10' }] }],
  init: g => {
    const z = () => Array(g.n).fill(0);
    const base = wire([], BASE, g);
    return { bank: z(), bag: 0, alarms: base, base, rounds: Number(g.opts.rounds) || 8, trip: 0, paid: 0, ev: 0, lastBag: 0, lost: z(), best: z(), nicked: z(), trips: z() };
  },
  turnStart(s) { s.bag = 0; s.alarms = s.base; },
  dart(s, h, g) {
    const p = g.p, m = g.darts.length, more = () => { if (m < g.dartsPerTurn) s.alarms = wire(s.alarms, MORE, g); };
    if (!h.m) { more(); return; }
    if (h.n === 25) {
      const v = 25 * h.m, rich = Math.max(...s.bank.filter((_, i) => i !== p), 0);
      s.bag += v * m; more();
      let q = -1;
      for (let k = 1; k < g.n && rich > 0; k++) if (s.bank[(p + k) % g.n] === rich) { q = (p + k) % g.n; break; }
      if (q < 0) { g.fx({ k: 'coin', say: `${v * m} in the bag` }); return; }
      const take = Math.min(v, s.bank[q]);
      s.bank[q] -= take; s.nicked[p] += take;
      g.fx({ k: 'great', p: q, text: 'Inside job!', say: `${take} pinched from ${g.names[q]}` });
      return;
    }
    if (s.alarms.includes(h.n)) {
      s.lost[p] += s.bag; s.trips[p]++; s.lastBag = s.bag; s.bag = 0; s.trip = ++s.ev;
      g.fx({ k: 'alarm', text: 'Alarm!', say: s.lastBag ? `Alarm! ${s.lastBag} lost` : 'Alarm!' });
      g.endTurn(); return;
    }
    s.bag += pts(h) * m; more();
    g.fx({ k: 'coin', text: pts(h) * m >= 60 ? `${pts(h) * m}!` : undefined });
  },
  turnEnd(s, g) {
    const p = g.p, v = worth(s, g);
    if (!v) return;
    s.bank[p] += v; s.best[p] = Math.max(s.best[p], v); s.lastBag = v; s.bag = 0; s.paid = ++s.ev;
    g.fx({ k: 'good', text: v >= 100 ? `${v} banked!` : undefined, say: `${v} banked` });
  },
  roundEnd(s, g) {
    if (!final(s, g)) { s.base = wire([], BASE, g); return; }
    const w = top(s);
    g.fx({ k: 'win', p: w[0], text: w.length > 1 ? 'Shared loot!' : 'Clean getaway!', say: w.length > 1 ? 'It’s a tie. The loot is shared.' : `${g.names[w[0]]} gets away with ${s.bank[w[0]]}!` });
    g.win(w);
  },
  score: (s, p) => ({ main: s.bank[p], sub: 'banked' }),
  prompt: (s, g) => s.bag ? `${worth(s, g)} in the bag. Bank or risk it?` : final(s, g) ? 'Last round: bags count double' : 'Fill the bag. Dodge the red',
  paint(s) {
    const tint: Record<string, string> = {};
    for (const n of s.alarms) tint[n] = '#ff3f4f';
    return { tint };
  },
  aim: (s, g) => S(target(s, mult(g))),
  choices: (s, g) => s.bag > 0 && g.darts.length > 0 && g.darts.length < g.dartsPerTurn ? [{ v: 'bank', label: `Bank it: ${worth(s, g)}` }] : [],
  choose(s, v, g) { if (v === 'bank') g.endTurn(); },
  botChoice(s, g) {
    // go on only while the next dart is expected to add clearly more than it risks
    const m = mult(g);
    return value(s, target(s, m), m) <= 6 ? 'bank' : null;
  },
  stats: (s, p) => ({ 'Loot banked': s.bank[p], 'Biggest bag banked': s.best[p], 'Pinched from rivals': s.nicked[p] }),
};
export const alarmed = (s: Heist, h: Hit) => h.m > 0 && s.alarms.includes(h.n);
