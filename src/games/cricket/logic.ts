import type { G, GameDef, Hit } from '../../engine/types';
import { IB, S, T } from '../../engine/hits';

/** Rows of the board, top to bottom. 25 is the bull. */
export const NUMS = [20, 19, 18, 17, 16, 15, 25];
export const CAP = 20;
export interface Cricket {
  marks: number[][];      // [player][row] 0..3
  pts: number[];
  stamp: number[][];      // [player][row] tick of the last change, for the chalk animation
  seq: number;
  got: number[];          // marks that counted (closing or scoring), all game
  turns: number[];
  turnMarks: number;      // counted this turn
  best: number[];         // best turn, in marks
}
type Mode = 'standard' | 'cut' | 'none';
const mode = (g: G) => String(g.opts.mode) as Mode;
const val = (n: number) => n;
export const rowName = (n: number) => n === 25 ? 'bull' : String(n);
const isClosed = (s: Cricket, p: number) => s.marks[p].every(m => m >= 3);
const total = (s: Cricket, p: number) => s.marks[p].reduce((a, b) => a + b, 0);
/** Somebody other than p still has this row open. */
export const liveFor = (s: Cricket, p: number, i: number) => s.marks.some((m, q) => q !== p && m[i] < 3);
/** Every player has closed this row: it is dead. */
export const dead = (s: Cricket, i: number) => s.marks.every(m => m[i] >= 3);

function better(s: Cricket, g: G, a: number, b: number) {
  return mode(g) === 'cut' ? s.pts[a] <= s.pts[b] : s.pts[a] >= s.pts[b];
}
/** Anyone who has closed everything and is not behind on points has won. The thrower gets first claim. */
function check(s: Cricket, g: G) {
  const all = g.names.map((_, i) => i);
  const ok = all.filter(p => isClosed(s, p) && (mode(g) === 'none' || all.every(q => better(s, g, p, q))));
  if (!ok.length) return;
  const w = ok.includes(g.p) ? [g.p] : ok;
  g.fx({ k: 'win', p: w[0], text: 'Game!', say: w.length > 1 ? 'It’s a tie!' : `${g.names[w[0]]} wins the cricket!` });
  g.win(w);
}

export const cricket: GameDef<Cricket> = {
  id: 'cricket', name: 'Cricket', tag: 'Close 20 down to 15 and the bull.', group: 'classic', colour: 'lime', min: 1, max: 8, mins: '15 min',
  rules: {
    goal: 'Close 20, 19, 18, 17, 16, 15 and the bull, and finish with the most points.',
    turn: [
      'Throw three darts at any of the seven cricket numbers: 20, 19, 18, 17, 16, 15 and the bull. Nothing else on the board counts.',
      'Each number needs three marks to close it. A single is one mark, a double two and a treble three. They go up on the board as a slash, a cross and a circled cross.',
      'Once you’ve closed a number, further hits on it score points for as long as at least one opponent still has it open.',
      'When every player has closed a number it’s dead, and it’s struck off the board.',
    ],
    scoring: [
      ['Single', 'One mark'], ['Double', 'Two marks'], ['Treble', 'Three marks'], ['Outer bull', 'One mark on the bull'], ['Inner bull', 'Two marks on the bull'],
      ['A mark on a number you’ve closed', 'Points equal to the number (25 for the bull) while any opponent has it open'], ['Any other number', 'Nothing'],
    ],
    win: `The first player to close all seven numbers while having at least as many points as everyone else wins on the spot. If nobody has done it after ${CAP} rounds, the most points wins; if that’s level, the most marks on the board wins, and if that’s level too the win is shared.`,
    notes: [
      { q: 'One dart closes a number and has marks left over. Do they score?', a: 'Yes. A treble on a number where you already have two marks gives one mark to close it and two scoring marks, if an opponent still has it open.' },
      { q: 'I’ve closed everything but I’m behind on points. Have I won?', a: 'Not yet. Keep scoring on the numbers your opponents haven’t closed until you’re level or ahead. Meanwhile they can win by closing everything while they’re in front.' },
      { q: 'What if we finish level on points?', a: 'The player who closes everything while level or ahead wins, so the first to get there takes it.' },
      { q: 'What does cut-throat change?', a: 'Points are bad. Your scoring marks are given to every opponent who still has that number open, and you win by closing everything with the fewest points, or level fewest. At the round limit the fewest points wins.' },
      { q: 'What does no score change?', a: 'There are no points at all. The first player to close all seven numbers wins. At the round limit the most marks wins.' },
      { q: 'Does it matter what order I close them in?', a: 'No. Go for any cricket number at any time.' },
      { q: 'What about a one-player game?', a: 'There are no points to score, so it’s a race to close all seven in as few rounds as you can.' },
    ],
    tip: 'Close the big numbers first. A closed 20 that your opponent still has open is worth 60 a treble.',
  },
  options: [{
    key: 'mode', label: 'Scoring', def: 'standard',
    choices: [{ v: 'standard', label: 'Standard' }, { v: 'cut', label: 'Cut-throat' }, { v: 'none', label: 'No score' }],
    help: 'Standard: score points on numbers you’ve closed. Cut-throat: your points go to your opponents, and the fewest wins. No score: a straight race to close everything.',
  }],
  init: g => {
    const z = () => Array(g.n).fill(0), grid = () => Array.from({ length: g.n }, () => Array(NUMS.length).fill(0));
    return { marks: grid(), pts: z(), stamp: grid(), seq: 0, got: z(), turns: z(), turnMarks: 0, best: z() };
  },
  turnStart(s) { s.turnMarks = 0; },
  dart(s, h, g) {
    const p = g.p, i = NUMS.indexOf(h.n);
    if (!h.m || i < 0) return;
    const m = h.m, have = s.marks[p][i], add = Math.min(m, 3 - have), extra = m - add, md = mode(g);
    const n = NUMS[i], name = rowName(n);
    let counted = add, scored = 0;
    if (add) { s.marks[p][i] += add; s.stamp[p][i] = ++s.seq; }
    if (extra && md !== 'none' && liveFor(s, p, i)) {
      scored = extra * val(n); counted += extra;
      if (md === 'cut') s.marks.forEach((row, q) => { if (q !== p && row[i] < 3) s.pts[q] += scored; });
      else s.pts[p] += scored;
    }
    s.got[p] += counted; s.turnMarks += counted;
    if (add && s.marks[p][i] === 3) {
      const nowDead = dead(s, i) && g.n > 1;
      g.fx({ k: 'claim', say: nowDead ? `${name}s are dead` : `${name}s closed`, text: nowDead ? undefined : n === 25 ? 'Bull closed!' : `${n}s closed!` });
    } else if (add) g.fx({ k: m === 1 ? 'tick' : 'pop' });
    if (scored) g.fx({ k: 'coin', say: md === 'cut' ? undefined : String(scored) });
    else if (!counted) g.fx({ k: 'bad' });
    check(s, g);
  },
  turnEnd(s, g) {
    const p = g.p, m = s.turnMarks;
    s.turns[p]++; s.best[p] = Math.max(s.best[p], m);
    if (g.over) return;
    if (m >= 7) g.fx({ k: 'great', text: `${m} marks!`, say: `${m} marks!` });
    else if (m >= 5) g.fx({ k: 'good', text: `${m} marks`, say: `${m} marks` });
    else if (!m) g.fx({ k: 'bad', say: 'No marks' });
  },
  roundEnd(s, g) {
    if (g.round < CAP) return;
    const md = mode(g), all = g.names.map((_, i) => i);
    const key = (p: number) => (md === 'none' ? 0 : md === 'cut' ? -s.pts[p] : s.pts[p]) * 100 + total(s, p);
    const top = Math.max(...all.map(key)), w = all.filter(p => key(p) === top);
    g.fx({ k: 'win', p: w[0], text: 'Time!', say: w.length > 1 ? 'Out of rounds. It’s a tie!' : `Out of rounds. ${g.names[w[0]]} wins!` });
    g.win(w);
  },
  score: (s, p, g) => mode(g) === 'none' || g.n === 1
    ? { main: s.marks[p].filter(m => m >= 3).length, sub: 'closed' }
    : { main: s.pts[p], sub: `${s.marks[p].filter(m => m >= 3).length} closed` },
  prompt(s, g) {
    const p = g.p, open = NUMS.filter((_, i) => s.marks[p][i] < 3);
    if (!open.length) {
      const live = NUMS.filter((_, i) => liveFor(s, p, i));
      return mode(g) === 'cut' ? `Pile points on ${live.slice(0, 3).map(rowName).join(', ')}` : `Score on ${live.slice(0, 4).map(rowName).join(', ')}`;
    }
    return open.length <= 4 ? `Close ${open.map(rowName).join(', ')}` : 'Three marks closes a number';
  },
  paint(s, g) {
    const p = g.p, lit: string[] = [];
    NUMS.forEach((n, i) => {
      if (s.marks[p][i] < 3 || (mode(g) !== 'none' && liveFor(s, p, i))) lit.push(String(n));
    });
    return { lit };
  },
  aim(s, g): Hit {
    const p = g.p, md = mode(g), all = g.names.map((_, i) => i);
    const bed = (i: number) => NUMS[i] === 25 ? IB : T(NUMS[i]);
    const open = NUMS.map((_, i) => i).filter(i => s.marks[p][i] < 3);
    const live = NUMS.map((_, i) => i).filter(i => s.marks[p][i] >= 3 && liveFor(s, p, i));
    const behind = md !== 'none' && !all.every(q => better(s, g, p, q));
    if (behind && live.length && (md === 'standard' || !open.length)) return bed(live[0]);
    if (open.length) {
      // in cut-throat, shut the door on the number that is costing the most
      return bed(open[0]);
    }
    return live.length ? bed(live[0]) : S(20);
  },
  stats: (s, p, g) => ({
    'Marks per round': s.turns[p] ? s.got[p] / s.turns[p] : 0, 'Best turn (marks)': s.best[p], ...(mode(g) === 'standard' && g.n > 1 ? { Points: s.pts[p] } : {}),
  }),
};
