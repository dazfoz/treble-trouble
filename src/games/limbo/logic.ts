import type { G, GameDef, Hit } from '../../engine/types';
import { neighbours, pts } from '../../engine/hits';

/** START is where the bar sits before anyone has thrown. A dart off the board adds CLANG. */
export const START = 40, CLANG = 50;
export interface Limbo {
  bar: number;
  setBy: number;        // who set the bar, -1 before anyone has
  lives: number[];
  sum: number;          // this turn's total so far
  /** how this turn is going: '' fine so far, 'bar' hit the bar, 'miss' off the board */
  fail: string;
  done: boolean;        // all three darts thrown
  was: number;          // the bar this turn was played against
  outIn: number[];      // the round each player went out in, 0 if still in
  cleared: number[]; streak: number[]; best: number[];
  ticks: number;
}
/** Points this dart can score and still leave a way under: stay below the bar with 1 for each dart still to come. */
export const room = (s: Limbo, g: G) => s.bar - 1 - s.sum - (g.dartsPerTurn - g.darts.length - 1);

export const limbo: GameDef<Limbo> = {
  id: 'limbo', name: 'Limbo', tag: 'Score under the bar. How low can you go?', group: 'party', colour: 'teal', min: 2, max: 8, mins: '12 min',
  rules: {
    goal: 'Score less than the player before you, every turn. Clatter the bar and you lose a life; last one standing wins.',
    turn: [
      `The bar is the last player’s score. For the very first turn it sits at ${START}. Throw all three darts and add them up.`,
      'To get under, all three darts must land on the board and your total must be lower than the bar.',
      'Whatever you score, under or not, becomes the bar for the next player.',
      'If you don’t get under, you lose a life.',
    ],
    scoring: [
      ['Any dart on the board', 'Its normal value: doubles twice, trebles three times, outer bull 25, inner bull 50'],
      ['A dart off the board', `You’ve failed, and it adds ${CLANG} to your total`],
      ['Total lower than the bar, all three darts in', 'You’re under. Safe'],
      ['Total equal to the bar or higher', 'You’ve hit the bar. Lose a life'],
    ],
    win: 'Lose your last life and you’re out. Each round is played to the end, so everyone has the same number of turns, and the last player with a life left wins. If the last players standing all go out in the same round, they come back with one life each for a play-off.',
    notes: [
      { q: 'Why does the bar start at 40?', a: 'It’s about what a casual player leaves behind, so throwing first is no easier and no harder than any other turn.' },
      { q: 'Everyone else is out. Why am I still throwing?', a: 'To finish the round. The players before you had this turn, so you have to survive it too. If it costs you your last life, everyone who went out this round is back in with one life.' },
      { q: 'Is equalling the bar good enough?', a: 'No. You have to be strictly under it.' },
      { q: 'I’ve already hit the bar with a dart in hand. Do I still throw it?', a: 'Yes. Your whole three-dart total becomes the next bar, so throw low and make life hard for whoever’s next.' },
      { q: 'Why does a miss count as 50?', a: 'So nobody throws at the wall on purpose to leave a nasty low bar. Missing the board always hands the next player an easy one.' },
      { q: 'What about a dart that bounces out or falls off?', a: 'It counts as off the board.' },
      { q: 'The bar is 3. What can I do?', a: 'Lose a life gracefully. Three single 1s make 3, which isn’t under. Your score is the new bar, so the next player gets a chance.' },
      { q: 'What if I press End turn early?', a: `Darts you don’t throw count as off the board: a life lost and ${CLANG} each on your total.` },
      { q: 'A player went out. What’s the bar now?', a: 'Their last score, the same as always.' },
    ],
    tip: 'Small numbers hide next to big ones. The 2, 6 and 10 have kinder neighbours than the 1, which sits between 20 and 18.',
  },
  options: [{ key: 'lives', label: 'Lives', def: 5, choices: [{ v: 3, label: '3' }, { v: 5, label: '5' }, { v: 7, label: '7' }], help: 'Most turns cost somebody a life, so five is a good game for four players.' }],
  init: g => ({
    bar: START, setBy: -1, lives: Array(g.n).fill(Number(g.opts.lives) || 5), sum: 0, fail: '', done: false, was: START,
    outIn: Array(g.n).fill(0), cleared: Array(g.n).fill(0), streak: Array(g.n).fill(0), best: Array(g.n).fill(0), ticks: 0,
  }),
  turnStart(s) { s.sum = 0; s.fail = ''; s.done = false; s.was = s.bar; },
  dart(s, h, g) {
    const p = g.p, last = g.darts.length >= g.dartsPerTurn;
    s.sum += h.m ? pts(h) : CLANG; s.ticks++;
    if (!s.fail && (!h.m || s.sum >= s.bar)) {
      s.fail = h.m ? 'bar' : 'miss'; s.lives[p]--; s.streak[p] = 0;
      g.fx({ k: 'bust', text: h.m ? 'Hit the bar!' : 'Off the board!', say: h.m ? 'Clattered the bar. Life lost.' : 'Off the board. Life lost.' });
    } else if (!last) g.fx({ k: s.fail ? 'tick' : 'slide' });
    if (!last) return;
    s.done = true;
    if (!s.fail) {
      s.cleared[p]++; s.streak[p]++; if (s.streak[p] > s.best[p]) s.best[p] = s.streak[p];
      g.fx({ k: s.sum <= 20 ? 'great' : 'good', text: s.sum <= 20 ? 'How low!' : 'Under!', say: `${s.sum}. Under the bar.` });
    }
    s.bar = s.sum; s.setBy = p;
  },
  turnEnd(s, g) {
    const p = g.p;
    if (s.lives[p] > 0) return;
    g.eliminate(p); s.outIn[p] = g.round;
    g.fx({ k: 'out', text: `${g.names[p]} is out!`, say: `${g.names[p]} is out` });
  },
  roundEnd(s, g) {
    const all = g.names.map((_, i) => i), alive = all.filter(i => !g.out[i]);
    if (alive.length > 1) return;
    if (alive.length === 1) {
      g.fx({ k: 'win', p: alive[0], text: 'Limbo champ!', say: `${g.names[alive[0]]} is the limbo champion!` });
      g.win(alive);
      return;
    }
    // the last ones standing all went out in the same round: bring them back for a play-off
    const back = all.filter(i => s.outIn[i] === g.round);
    for (const i of back) { g.revive(i); s.lives[i] = 1; s.outIn[i] = 0; }
    g.fx({ k: 'heal', p: back[0], text: 'Play-off!', say: 'All out in the same round. They’re back with one life each for a play-off.' });
  },
  score: (s, p, g) => ({ main: g.out[p] ? 'Out' : s.lives[p], sub: g.out[p] ? '' : s.lives[p] === 1 ? 'life' : 'lives' }),
  prompt(s, g) {
    if (s.fail) return 'Too late! Now set a nasty low bar';
    if (s.bar <= 3) return `A bar of ${s.bar}. Nothing gets under`;
    return g.darts.length ? `Under ${s.bar}: this dart ${room(s, g)} or less` : `Get under ${s.bar} with three darts`;
  },
  paint(s, g) {
    const r = room(s, g);
    if (s.fail || r >= 60) return {};
    const safe: string[] = [], tint: Record<string, string> = {};
    for (let n = 1; n <= 20; n++) for (const m of [1, 2, 3]) if (n * m <= r) safe.push('SDT'[m - 1] + n); else tint['SDT'[m - 1] + n] = '#2b1038';
    if (r >= 25) safe.push('OB'); else tint.OB = '#2b1038';
    if (r >= 50) safe.push('IB'); else tint.IB = '#2b1038';
    // plenty of room: black out the few beds that are too big. Not much room: light the few that are small enough.
    return r >= 20 ? { tint } : { lit: safe };
  },
  aim(s, g): Hit {
    const r = s.fail ? 99 : room(s, g), cost = (n: number) => { const [a, b] = neighbours(n); return 0.6 * n + 0.2 * (a + b); };
    let best = 1, bv = 1e9;
    for (let n = 1; n <= 20; n++) if (n <= Math.max(1, r) && cost(n) < bv) { bv = cost(n); best = n; }
    // with room to spare, aim further in so a wobble stays on the board
    return { n: best, m: r >= 45 ? 3 : 1 };
  },
  stats: (s, p) => ({ 'Times under': s.cleared[p], 'Best run under': s.best[p], 'Lives left': Math.max(0, s.lives[p]) }),
};
