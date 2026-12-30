import type { G, GameDef } from '../../engine/types';
import { IB, S, pts } from '../../engine/hits';

export interface Bomb {
  /** hidden: the heat at which this bomb goes off */
  fuse: number; heat: number; ice: boolean; lives: number[]; start: number; bomb: number;
  /** tick that replays the explosion, and who it caught */
  blew: number; who: number; ev: number; cool: number; caught: boolean;
  safe: number[]; cools: number[]; boomed: number[];
}
export const LO = 40, HI = 180, OFF = 20, FLOOR = 10, CAP = 20;
const newFuse = (g: G) => LO + g.int(HI - LO + 1);
const alive = (g: G) => g.names.map((_, i) => i).filter(i => !g.out[i]);

export const timebomb: GameDef<Bomb> = {
  id: 'timebomb', name: 'Time Bomb', tag: 'Keep it cool or lose a life when it blows.', group: 'party', colour: 'tomato', min: 2, max: 8, mins: '12 min',
  rules: {
    goal: 'Don’t be the one who sets the bomb off. The last player with a life left wins.',
    turn: [
      'Everyone shares one bomb. Every point you score heats it up, dart by dart, so this is a game for throwing low.',
      `The bomb goes off somewhere between ${LO} and ${HI}, but nobody knows exactly where. The dial shows how hot it is now.`,
      'You must throw all three darts. A dart that misses the board heats the bomb by 20.',
      'If the bomb goes off on your dart, you lose a life and your turn ends. A fresh bomb with a new secret fuse starts from 0 for the next player.',
    ],
    scoring: [
      ['Any number', 'Heats the bomb by what you scored, doubles and trebles included'], ['Off the board, or a dart not thrown', 'Heats the bomb by 20'],
      ['Outer bull', 'Cools the bomb by 25'], ['Inner bull', 'Cools the bomb by 50'],
    ],
    win: 'Lose your last life and you’re out. The last player standing wins. If more than one player is still in after 20 rounds, whoever has the most lives wins, and players level on lives share it.',
    notes: [
      { q: 'Can the bomb go below zero?', a: 'No. Cooling stops at 0.' },
      { q: 'Can I end my turn early to stay safe?', a: 'You can, but every dart you don’t throw counts as off the board and heats the bomb by 20.' },
      { q: 'Is the fuse the same every time?', a: `No. Each new bomb picks a fresh secret number from ${LO} to ${HI}, and every number in that range is equally likely. Below ${LO} you’re always safe.` },
      { q: 'Who throws at the new bomb?', a: 'The next player in order after the one who was caught.' },
      { q: 'What does the lives option change?', a: 'How many times you can be caught before you’re out.' },
    ],
    tip: 'The 1 sits between 20 and 18, so it’s a trap. The 3 and the 2 at the bottom of the board have friendlier neighbours.',
  },
  options: [{ key: 'lives', label: 'Lives', def: 'auto', help: 'Auto gives everyone 3 lives, or 2 when five or more are playing.', choices: [{ v: 'auto', label: 'Auto' }, { v: 1, label: '1' }, { v: 2, label: '2' }, { v: 3, label: '3' }, { v: 5, label: '5' }] }],
  init: g => {
    const z = () => Array(g.n).fill(0), l = Number(g.opts.lives) || (g.n > 4 ? 2 : 3);
    return { fuse: newFuse(g), heat: 0, ice: true, lives: Array(g.n).fill(l), start: l, bomb: 1, blew: 0, who: -1, ev: 0, cool: 0, caught: false, safe: z(), cools: z(), boomed: z() };
  },
  dart(s, h, g) {
    const p = g.p;
    if (h.m && h.n === 25 && s.ice) {
      const k = Math.min(s.heat, 25 * h.m);
      s.heat -= k; s.ice = false; s.cools[p]++; s.cool = ++s.ev;
      g.fx({ k: 'heal', text: 'Iced it!', say: k ? `Cooled by ${k}` : 'Stone cold already' });
      return;
    }
    s.heat += !h.m ? OFF : h.n === 25 ? FLOOR : Math.max(FLOOR, pts(h));
    if (s.heat < s.fuse) { g.fx({ k: 'tick' }); return; }
    s.lives[p]--; s.boomed[p]++; s.blew = ++s.ev; s.who = p; s.caught = true;
    g.fx({ k: 'boom', text: 'Boom!', say: s.lives[p] > 0 ? `Boom! ${g.names[p]} loses a life` : `Boom! ${g.names[p]} is out` });
    if (s.lives[p] <= 0) { g.eliminate(p); g.fx({ k: 'out', text: `${g.names[p]} is out!`.length <= 16 ? `${g.names[p]} is out!` : 'Out!' }); }
    const left = alive(g);
    if (left.length <= 1) {
      const w = left.length ? left : [p];
      g.fx({ k: 'win', p: w[0], text: 'Last one standing!', say: `${g.names[w[0]]} is the last one standing!` });
      g.win(w); return;
    }
    s.fuse = newFuse(g); s.heat = 0; s.ice = true; s.bomb++;
    g.endTurn();
  },
  turnStart(s) { s.caught = false; },
  turnEnd(s, g) { if (!s.caught) s.safe[g.p]++; },
  roundEnd(s, g) {
    if (g.round < CAP) return;
    const left = alive(g), top = Math.max(...left.map(i => s.lives[i])), w = left.filter(i => s.lives[i] === top);
    g.fx({ k: 'win', p: w[0], text: 'Time’s up!', say: 'That’s the last round. Most lives wins.' });
    g.win(w);
  },
  score: (s, p, g) => ({ main: g.out[p] ? 'Out' : s.lives[p], sub: g.out[p] ? undefined : s.lives[p] === 1 ? 'life' : 'lives' }),
  prompt: s => s.heat >= LO ? 'Score low. It could blow any dart' : `Score low. Safe until ${LO}`,
  paint: s => s.ice ? { tint: { 25: '#62b6ff' } } : {},
  aim: s => s.ice ? IB : S(6),
  stats: (s, p) => ({ 'Turns survived': s.safe[p], 'Lives left': s.lives[p], 'Times cooled': s.cools[p] }),
};
