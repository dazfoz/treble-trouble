import type { G, GameDef } from '../../engine/types';
import { S, neighbours, ORDER } from '../../engine/hits';

/** Arrays are indexed by board number, 1 to 20; index 0 is unused. */
export interface Turf {
  own: number[];        // owner, or -1 for free land
  fence: boolean[];
  lock: boolean[];
  stamp: number[];      // bumped whenever a number changes, to replay its animation
  how: string[];        // what last happened there: claim, steal, fence, smash, lock
  rounds: number;       // the round after which the whistle blows: a secret until then
  about: number;        // the middle of the three rounds it could be
  pts: number[];        // banked points
  banks: number[];      // how many times each player has banked
  banked: number;       // what the current player banked on stepping up
  steals: number[]; locks: number[];
  ticks: number;
}
const ROUNDS: Record<string, number[]> = { quick: [6, 6, 5, 4, 3, 3, 3], normal: [10, 10, 8, 6, 5, 5, 5], long: [15, 15, 12, 9, 8, 8, 8] };
export const roundsFor = (n: number, len: string) => (ROUNDS[len] ?? ROUNDS.normal)[Math.max(0, Math.min(6, n - 2))];
const NUMS = Array.from({ length: 20 }, (_, i) => i + 1);
export const count = (s: Turf, p: number) => NUMS.filter(n => s.own[n] === p).length;

/** A player's standing for picking out the leader: banked points, plus the numbers a player who hasn't yet stepped up this round is about to bank. */
export const standing = (s: Turf, q: number) => s.pts[q] + (s.banks[q] < Math.max(...s.banks) ? count(s, q) : 0);

function touch(s: Turf, n: number, how: string) { s.stamp[n] = ++s.ticks; s.how[n] = how; }

/** A bull grabs a random unlocked number from the best-off rival who has one. */
function grab(s: Turf, g: G): boolean {
  const p = g.p;
  const open = (q: number) => NUMS.filter(n => s.own[n] === q && !s.lock[n]);
  const rivals = g.names.map((_, q) => q).filter(q => q !== p && open(q).length);
  if (!rivals.length) {
    const free = NUMS.filter(n => s.own[n] < 0);
    if (!free.length) return false;
    const n = free[g.int(free.length)];
    s.own[n] = p; s.fence[n] = false; touch(s, n, 'claim');
    return true;
  }
  const rank = (q: number) => standing(s, q) * 100 + count(s, q), top = Math.max(...rivals.map(rank));
  const best = rivals.filter(q => rank(q) === top), q = best[g.int(best.length)];
  const land = open(q), n = land[g.int(land.length)];
  s.own[n] = p; s.fence[n] = false; s.steals[p]++; touch(s, n, 'steal');
  return true;
}

function finish(s: Turf, g: G) {
  const all = g.names.map((_, p) => p);
  const top = Math.max(...s.pts);
  let w = all.filter(p => s.pts[p] === top);
  const most = Math.max(...w.map(p => count(s, p)));
  w = w.filter(p => count(s, p) === most);
  g.fx({ k: 'win', p: w[0], text: w.length > 1 ? 'A tie!' : 'Turf king!', say: w.length > 1 ? 'It’s a tie!' : `${g.names[w[0]]} rules the board with ${top} points` });
  g.win(w);
}

export const turf: GameDef<Turf> = {
  id: 'turf', name: 'Turf War', tag: 'Grab numbers, nick your mates’, lock them up.', group: 'party', colour: 'lime', min: 2, max: 8, mins: '10 min',
  rules: {
    goal: 'Grab the board’s 20 numbers and hang on to them. Every number you’re still holding when your turn comes round banks you a point.',
    turn: [
      'When you step up, you bank 1 point for each number in your colour. Then throw three darts.',
      'Hit a free number and it’s yours. Hit a rival’s number and you take it off them.',
      'Hit a number you already own to put a fence round it. A fence soaks up one hit before the number can be taken.',
      'Hit a treble to take the number and lock it. A locked number can’t be touched for the rest of the game.',
    ],
    scoring: [
      ['Single on a free number', 'You claim it'],
      ['Single on a rival’s number', 'You take it, or knock down the fence if it has one'],
      ['Single on your own number', 'You fence it'],
      ['Double', 'Counts as two singles: claim and fence, or smash a fence and take the number'],
      ['Treble', 'You take the number and lock it for good, fence or no fence'],
      ['Outer bull', 'Land grab: you take one unlocked number, picked at random, from the rival with the most points'],
      ['Inner bull', 'Two land grabs'],
      ['A locked number', 'Nothing, whoever owns it'],
    ],
    win: 'The final whistle blows at the end of a round, and nobody knows which one: with four players it comes after round 7, 8 or 9. When it blows the most points wins. If that’s level, whoever holds more numbers wins; if that’s level too, they share it.',
    notes: [
      { q: 'How many rounds?', a: 'About 10 with 2 or 3 players, 8 with 4 players, 6 with 5 players, and 5 with 6 or more. The whistle goes one round early, on time or one round late, picked in secret at the start. Quick is about 6, 5, 4 and 3 rounds for those player counts, and long about 15, 12, 9 and 8.' },
      { q: 'Why bank points instead of counting numbers at the end?', a: 'So that going last isn’t a free win. A number only pays out once it has survived everyone else’s turn, so every round matters, not only the last one.' },
      { q: 'Why is the last round a secret?', a: 'If you knew it was the last round, your darts couldn’t earn you anything and you’d only throw to spoil. This way every turn is worth playing properly, and everyone gets the same number of turns.' },
      { q: 'Do I bank anything when the whistle blows?', a: 'No. Points are only banked when you step up to throw. What you hold at the whistle only matters for splitting a tie.' },
      { q: 'How do I read the board?', a: 'Each number is filled with its owner’s colour. A cream outer ring means it’s fenced. A dark outer ring and treble ring mean it’s locked. Numbers still in the ordinary board colours are free.' },
      { q: 'Who does a bull steal from?', a: 'The rival with the most points who has at least one unlocked number. To be fair to players who haven’t had their turn yet this round, the numbers they’re about to bank are counted as points. If rivals are level it’s the one holding more numbers, and after that it’s picked at random. The number comes over without its fence. If no rival has anything unlocked, you get a free number instead, if there is one.' },
      { q: 'What does a double do on my own number?', a: 'It fences it, the same as a single. A number can only have one fence.' },
      { q: 'Can I lock a number I already own?', a: 'Yes. Any treble on a number that isn’t locked takes it and locks it, whoever had it before.' },
      { q: 'What if every number gets locked?', a: 'Nothing can change any more, so the game ends at once and everyone is paid for the turns they would still have had.' },
    ],
    tip: 'Fence the numbers next to each other. Near misses then land on your own turf and do some good.',
  },
  options: [{ key: 'len', label: 'Game length', def: 'normal', choices: [{ v: 'quick', label: 'Quick' }, { v: 'normal', label: 'Normal' }, { v: 'long', label: 'Long' }], help: 'Roughly how many rounds before the whistle. Smaller groups get more rounds.' }],
  init: g => ({
    own: Array(21).fill(-1), fence: Array(21).fill(false), lock: Array(21).fill(false), stamp: Array(21).fill(0), how: Array(21).fill(''),
    rounds: roundsFor(g.n, String(g.opts.len)) - 1 + g.int(3), about: roundsFor(g.n, String(g.opts.len)), pts: Array(g.n).fill(0), banks: Array(g.n).fill(0), banked: 0, steals: Array(g.n).fill(0), locks: Array(g.n).fill(0), ticks: 0,
  }),
  turnStart(s, g) {
    s.banked = count(s, g.p); s.pts[g.p] += s.banked; s.banks[g.p]++;
    if (s.banked) g.fx({ k: 'coin' });
  },
  dart(s, h, g) {
    const p = g.p, n = h.n;
    if (!h.m) return;
    if (n === 25) {
      let got = 0;
      for (let i = 0; i < h.m; i++) if (grab(s, g)) got++;
      if (got) g.fx({ k: 'great', text: 'Land grab!', say: got > 1 ? 'Double land grab!' : 'Land grab!' });
      return;
    }
    if (s.lock[n]) { g.fx({ k: 'tick' }); return; }
    const o = s.own[n];
    if (h.m === 3) {
      if (o !== p && o >= 0) s.steals[p]++;
      s.own[n] = p; s.lock[n] = true; s.fence[n] = false; s.locks[p]++; touch(s, n, 'lock');
      g.fx({ k: 'great', text: 'Locked!', say: `${n} is locked` });
      if (NUMS.every(k => s.lock[k])) {
        // nothing can change now, so pay out the rest of the game in one go
        for (let q = 0; q < g.n; q++) { s.pts[q] += count(s, q) * (s.rounds - s.banks[q]); s.banks[q] = s.rounds; }
        finish(s, g);
      }
      return;
    }
    if (o === p) {
      if (!s.fence[n]) { s.fence[n] = true; touch(s, n, 'fence'); g.fx({ k: 'heal' }); }
      return;
    }
    if (o < 0) {
      s.own[n] = p; s.fence[n] = h.m === 2; touch(s, n, 'claim');
      g.fx({ k: 'claim' });
      return;
    }
    if (s.fence[n] && h.m === 1) { s.fence[n] = false; touch(s, n, 'smash'); g.fx({ k: 'splash', p: o }); return; }
    const fenced = s.fence[n];
    s.own[n] = p; s.fence[n] = h.m === 2 && !fenced; s.steals[p]++; touch(s, n, 'steal');
    g.fx({ k: 'zap', p: o });
  },
  roundEnd(s, g) { if (g.round >= s.rounds) finish(s, g); },
  score: (s, p) => { const c = count(s, p); return { main: s.pts[p], sub: `holds ${c}` }; },
  prompt(s, g) {
    const free = NUMS.some(n => s.own[n] < 0);
    if (g.round >= s.about - 1) return free ? 'Whistle’s close! Grab and fence' : 'Whistle’s close! Nick and fence';
    return free ? 'Grab a free number, or nick one' : 'Nick a number, or fence your own';
  },
  paint(s) {
    const own: Record<string, number> = {}, tint: Record<string, string> = {};
    for (const n of NUMS) {
      if (s.own[n] < 0) continue;
      own[n] = s.own[n];
      if (s.lock[n]) { tint['D' + n] = '#2b1038'; tint['T' + n] = '#2b1038'; }
      else if (s.fence[n]) tint['D' + n] = '#fff4dc';
    }
    return { own, tint };
  },
  aim(s, g) {
    const p = g.p, tot = s.pts.map((_, q) => standing(s, q) * 100 + count(s, q));
    const top = Math.max(...tot.filter((_, q) => q !== p));
    const gain = (n: number) => {
      const o = s.own[n];
      if (s.lock[n]) return 0;
      if (o === p) return s.fence[n] ? 0 : 0.35;
      if (o < 0) return 1;
      return (s.fence[n] ? 0.45 : 1) + (tot[o] === top ? 0.5 : 0.2);
    };
    let best = 20, bv = -1;
    for (const n of ORDER) {
      const [a, b] = neighbours(n), v = gain(n) + 0.25 * (gain(a) + gain(b));
      if (v > bv) { bv = v; best = n; }
    }
    return S(best);
  },
  stats: (s, p) => ({ Points: s.pts[p], 'Numbers held': count(s, p), 'Numbers stolen': s.steals[p], 'Locks': s.locks[p] }),
};
