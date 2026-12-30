import type { G, GameDef } from '../../engine/types';
import { IB, OB, S, T, pts } from '../../engine/hits';

export interface Demo {
  left: number[]; start: number; from: number; bust: boolean;
  /** ticks that replay the crumble and the bust wobble */
  hit: number[]; oops: number[]; ev: number; down: number[]; used: number[]; added: number[];
  rebuilt: number[]; busts: number[]; high: number[]; turns: number[]; scored: number[];
}
const CAP = 20;
/** Everyone gets the same number of turns: of those who finished this round, the fewest darts wins. */
function finish(home: number[], used: number[], g: G) {
  const few = Math.min(...home.map(p => used[p])), w = home.filter(p => used[p] === few), name = `${g.names[w[0]]} wins!`;
  g.fx({ k: 'win', p: w[0], text: w.length > 1 ? 'Dead heat!' : name.length <= 16 ? name : 'Winner!', say: w.length > 1 ? 'A dead heat! They share the win.' : name });
  g.win(w);
}


export const demolition: GameDef<Demo> = {
  id: 'demolition', name: 'Demolition', tag: 'Knock your tower block down to exactly zero.', group: 'party', colour: 'teal', min: 1, max: 8, mins: '7 min',
  rules: {
    goal: 'Flatten your tower block before anyone else by scoring exactly its height.',
    turn: [
      'Everyone has a tower block 180 high.',
      'Whatever you score with each dart comes straight off your tower.',
      'To bring it down you must land on exactly zero. Any dart can do it: no double is needed.',
      'Score more than you have left and you’re bust: the turn ends and the tower goes back up to where it stood when you stepped up.',
    ],
    scoring: [
      ['Any number', 'Its score comes off your tower. Doubles count twice, trebles three times'], ['Outer bull', '25 off yours, and 25 back on the lowest rival tower'], ['Inner bull', '50 off yours, and 50 back on the lowest rival tower'],
      ['More than you have left', 'Bust. Your whole turn is wiped out'], ['Off the board', 'Nothing comes off'],
    ],
    win: 'Reach exactly zero and your tower is down. Everyone gets the same number of turns, so the round is played out. If someone else also finishes in that round, whoever needed fewer darts that turn wins, and if that’s level too they share it. If nobody has finished after 20 rounds, the lowest tower wins, and players level share it.',
    notes: [
      { q: 'I had 20 left and hit 5, then 20. What happens?', a: 'The 5 leaves you 15, so the 20 is too many and you’re bust. You go back to 20 for your next turn.' },
      { q: 'Do I have to finish on a double?', a: 'No. A single, double, treble or bull all count, as long as it takes you to exactly zero.' },
      { q: 'Does the game stop the moment someone finishes?', a: 'Not quite. Everyone who hasn’t thrown in that round gets one last turn to finish too. A tower brought down with the first dart of a turn beats one that needed two or three.' },
      { q: 'What does the bull do?', a: 'It is the wrecking ball swinging back. You score your 25 or 50 as normal, and the same amount is built back onto the rival tower nearest the ground, never above its starting height. If rivals are level lowest they all get it. A bull that busts you does nothing to anyone.' },
      { q: 'What does the height option change?', a: 'Only where the towers start: 120 for a quick job, 180 for the standard game, 301 for a long one.' },
    ],
    tip: 'When you’re nearly down, aim for the big single that leaves you a number you like. With 23 left, a 3 leaves 20.',
  },
  options: [{ key: 'start', label: 'Tower height', def: 180, choices: [{ v: 120, label: '120' }, { v: 180, label: '180' }, { v: 301, label: '301' }] }],
  init: g => {
    const z = () => Array(g.n).fill(0), st = Number(g.opts.start) || 180;
    return { left: Array(g.n).fill(st), start: st, from: st, bust: false, hit: z(), oops: z(), ev: 0, down: [], used: z(), added: z(), rebuilt: z(), busts: z(), high: z(), turns: z(), scored: z() };
  },
  turnStart(s, g) { s.from = s.left[g.p]; s.bust = false; },
  dart(s, h, g) {
    const p = g.p, v = pts(h);
    if (!v) return;
    if (v > s.left[p]) {
      s.left[p] = s.from; s.bust = true; s.busts[p]++; s.oops[p] = ++s.ev;
      g.fx({ k: 'bust', text: 'Bust!', say: `Bust. Back to ${s.from}` });
      g.endTurn(); return;
    }
    s.left[p] -= v; s.hit[p] = ++s.ev;
    if (h.n === 25) {
      // the wrecking ball swings back: what came off goes onto the rival nearest the ground
      const foes = g.names.map((_, i) => i).filter(i => i !== p && s.left[i] > 0);
      const low = Math.min(...foes.map(i => s.left[i]));
      let any = false;
      for (const q of foes) if (s.left[q] === low && low < s.start) { s.left[q] = Math.min(s.start, low + v); s.added[q] = ++s.ev; s.rebuilt[p] += s.left[q] - low; any = true; }
      if (any) g.fx({ k: 'zap', text: 'Rebuilt!', say: `${v} back on the leader` });
    }
    if (s.left[p] === 0) {
      s.down.push(p); s.used[p] = g.darts.length;
      g.fx({ k: 'boom', text: 'Demolished!', say: `${g.names[p]} brings it down!` });
      g.endTurn(); return;
    }
    g.fx({ k: v >= 40 ? 'boom' : 'splat' });
  },
  turnEnd(s, g) {
    const p = g.p, v = s.bust ? 0 : s.from - s.left[p];
    s.turns[p]++; s.scored[p] += v; s.high[p] = Math.max(s.high[p], v);
    if (s.bust || !s.left[p]) return;
    if (v >= 100) g.fx({ k: 'great', text: `${v} off!`, say: `${v}` });
    else g.fx({ k: v ? 'good' : 'bad', say: v ? `${v} off. ${s.left[p]} left` : 'Not a scratch' });
  },
  roundEnd(s, g) {
    if (s.down.length) { finish(s.down, s.used, g); return; }
    if (g.round < CAP) return;
    const low = Math.min(...s.left), w = s.left.flatMap((l, i) => l === low ? [i] : []);
    g.fx({ k: 'win', p: w[0], text: 'Time’s up!', say: 'That’s the last round. The lowest tower wins.' });
    g.win(w);
  },
  score: (s, p) => ({ main: s.left[p], sub: 'to go' }),
  prompt(s, g) { const l = s.left[g.p]; if (s.down.length) return `Last chance! You need ${l}`; return l <= 20 || l === 25 || l === 50 ? `Hit ${l === 25 ? 'the outer bull' : l === 50 ? 'the bullseye' : l} to bring it down` : l <= 60 ? `${l} left. Don’t go over` : `${l} left. Score big`; },
  paint(s, g) { const l = s.left[g.p]; return l <= 20 ? { lit: ['S' + l, ...(l % 2 ? [] : ['D' + l / 2]), ...(l % 3 ? [] : ['T' + l / 3])] } : l === 25 ? { lit: ['OB'] } : l === 50 ? { lit: ['IB'] } : {}; },
  aim(s, g) {
    const l = s.left[g.p];
    if (l <= 20) return S(l);
    if (l === 25) return OB;
    if (l <= 40) return S(l - 20);
    // miles behind a rival who is nearly down: swing the wrecking ball
    if (l > 100 && s.left.some((x, i) => i !== g.p && x > 0 && x <= 40)) return IB;
    return l > 80 ? T(20) : S(20);
  },
  stats: (s, p) => ({ 'Best turn': s.high[p], 'Average turn': s.turns[p] ? s.scored[p] / s.turns[p] : 0, 'Rebuilt on rivals': s.rebuilt[p] }),
};
