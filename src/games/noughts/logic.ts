import type { G, GameDef, Hit } from '../../engine/types';
import { D, IB, S, T } from '../../engine/hits';

/** The grid, row by row, laid out like the board itself: 20 at the top, 6 on the right, 3 at the bottom, 11 on the left. */
export const GRID = [12, 20, 18, 11, 25, 6, 16, 3, 15];
export const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
export const CAP = 20;
export interface Noughts {
  cells: number[];         // -1 free, else the owner
  line: number[];          // the winning three, once there is one
  last: number;            // cell that changed last, or -1
  seq: number;
  claims: number[]; steals: number[];
}
const dbl = (g: G) => g.opts.beds === 'doubles';
const steal = (g: G) => g.opts.steal === 'yes';
const cellName = (n: number, g: G) => n === 25 ? (dbl(g) ? 'the inner bull' : 'the bull') : (dbl(g) ? 'double ' : '') + n;
const winLine = (c: number[], p: number) => LINES.find(l => l.every(i => c[i] === p));
/** Cells where p would complete a line by taking it. */
const wins = (c: number[], p: number, ok: (i: number) => boolean) =>
  c.flatMap((_, i) => ok(i) && LINES.some(l => l.includes(i) && l.every(j => j === i || c[j] === p)) ? [i] : []);

function pick(s: Noughts, g: G): { i: number; steal: boolean } {
  const p = g.p, q = 1 - p, c = s.cells, free = (i: number) => c[i] < 0, theirs = (i: number) => steal(g) && c[i] === q && i !== 4;
  const mine = wins(c, p, free); if (mine.length) return { i: mine[0], steal: false };
  const block = wins(c, q, free); if (block.length) return { i: block[0], steal: false };
  const grab = wins(c, p, theirs); if (grab.length) return { i: grab[0], steal: true };
  for (const i of [4, 0, 2, 6, 8, 1, 3, 5, 7]) if (free(i)) return { i, steal: false };
  return { i: 4, steal: false };
}

export const noughts: GameDef<Noughts> = {
  id: 'noughts', name: 'Noughts and Crosses', tag: 'Three in a row, claimed with darts.', group: 'classic', colour: 'pink', min: 2, max: 2, mins: '5 min',
  rules: {
    goal: 'Claim three squares in a row before your opponent does.',
    turn: [
      'The grid has nine squares, each with a number: 12, 20, 18 across the top, 11, the bull and 6 across the middle, and 16, 3, 15 along the bottom. They sit where they are on the dartboard.',
      'Hit a number whose square is free and the square is yours. The first player is crosses, the second is noughts.',
      'You throw three darts a turn, so you can claim up to three squares in one go.',
    ],
    scoring: [['A free square’s number', 'You claim the square'], ['A square that’s already taken', 'Nothing, unless stealing is on'], ['Any number not on the grid', 'Nothing']],
    win: `Three in a row, across, down or diagonally, wins on the spot. If all nine squares are taken with no line, it’s a draw. If the grid still isn’t full after ${CAP} rounds, whoever holds more squares wins, and it’s a draw if that’s level.`,
    notes: [
      { q: 'Which part of the number counts?', a: 'Any part: single, double or treble, and either bull for the middle. With doubles only, you need the double of the number, and the inner bull for the middle.' },
      { q: 'How does stealing work?', a: 'With stealing on, a treble on a number your opponent holds takes the square off them. The middle square can’t be stolen, because there’s no treble bull. A treble on a free square claims it as usual, except in the doubles game where only a double claims.' },
      { q: 'Can I win with a steal?', a: 'Yes. If the stolen square completes your line, you win.' },
      { q: 'The grid filled up with stealing on. Can we carry on?', a: 'No. A full grid with no line is a draw straight away.' },
    ],
    tip: 'The bull is in four of the eight lines. It’s the hardest square to hit and the best one to own.',
  },
  options: [
    { key: 'beds', label: 'To claim a square, hit', def: 'any', choices: [{ v: 'any', label: 'Any part of the number' }, { v: 'doubles', label: 'Its double' }], help: 'With doubles, the middle square needs the inner bull.' },
    { key: 'steal', label: 'Steal squares with a treble', def: 'no', choices: [{ v: 'no', label: 'No' }, { v: 'yes', label: 'Yes' }] },
  ],
  init: () => ({ cells: Array(9).fill(-1), line: [], last: -1, seq: 0, claims: [0, 0], steals: [0, 0] }),
  dart(s, h, g) {
    const p = g.p, i = GRID.indexOf(h.n);
    if (!h.m || i < 0) return;
    const own = s.cells[i];
    if (own < 0 && (!dbl(g) || h.m === 2)) { s.claims[p]++; g.fx({ k: 'claim' }); }
    else if (own === 1 - p && steal(g) && h.m === 3) { s.steals[p]++; g.fx({ k: 'zap', text: 'Stolen!', say: 'Stolen!' }); }
    else { g.fx({ k: 'bad' }); return; }
    s.cells[i] = p; s.last = i; s.seq++;
    const l = winLine(s.cells, p);
    if (l) { s.line = l; g.fx({ k: 'win', text: 'Three in a row!', say: `Three in a row! ${g.names[p]} wins!` }); g.win([p]); }
    else if (s.cells.every(c => c >= 0)) { g.fx({ k: 'legwin', text: 'It’s a draw', say: 'All square. It’s a draw.' }); g.win([0, 1]); }
  },
  roundEnd(s, g) {
    if (g.round < CAP) return;
    const a = s.cells.filter(c => c === 0).length, b = s.cells.filter(c => c === 1).length, w = a > b ? [0] : b > a ? [1] : [0, 1];
    g.fx({ k: 'win', p: w[0], text: 'Time!', say: w.length > 1 ? 'Out of rounds. It’s a draw.' : `Out of rounds. ${g.names[w[0]]} wins on squares.` });
    g.win(w);
  },
  score: (s, p) => ({ main: s.cells.filter(c => c === p).length, sub: p ? 'Noughts' : 'Crosses' }),
  prompt(s, g) {
    const w = wins(s.cells, g.p, i => s.cells[i] < 0);
    return w.length ? `Hit ${cellName(GRID[w[0]], g)} to win!` : dbl(g) ? 'Hit a lit double to claim it' : 'Hit a lit number to claim it';
  },
  paint(s, g) {
    const lit: string[] = [], own: Record<string, number> = {};
    s.cells.forEach((c, i) => {
      const n = GRID[i];
      if (c >= 0) own[String(n)] = c;
      if (c < 0) lit.push(n === 25 ? (dbl(g) ? 'IB' : '25') : (dbl(g) ? 'D' : '') + n);
      else if (c !== g.p && steal(g) && n !== 25) lit.push('T' + n);
    });
    return { lit, own };
  },
  aim(s, g): Hit {
    const t = pick(s, g), n = GRID[t.i];
    return n === 25 ? IB : t.steal ? T(n) : dbl(g) ? D(n) : S(n);
  },
  stats: (s, p) => ({ 'Squares claimed': s.claims[p], ...(s.steals[p] ? { Steals: s.steals[p] } : {}) }),
};
