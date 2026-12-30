import type { G, GameDef } from '../../engine/types';
import { S } from '../../engine/hits';

/** at[p] is the number being aimed at, 21 once home. `ouch` counts lives lost, to replay the wince. */
export interface NineLives { at: number[]; lives: number[]; got: boolean; ouch: number[]; thrown: number[] }
export const startLives = (g: G) => Number(g.opts.lives) || 3;

export const ninelives: GameDef<NineLives> = {
  id: 'ninelives', name: 'Nine Lives', tag: 'Round the clock. A blank turn costs a life.', group: 'classic', colour: 'grape', min: 1, max: 8, mins: '15 min',
  rules: {
    goal: 'Go round the board from 1 to 20 before your lives run out.',
    turn: [
      'Aim for your number, which is lit on the board. Everyone starts on 1.',
      'Hit it and you move straight on to the next number, even in the middle of a turn.',
      'You must hit your number at least once in every turn. A turn of three darts with no hit costs you a life.',
      'Lose your last life and you are out of the game.',
    ],
    scoring: [
      ['Any part of your number', 'Move on one. Doubles and trebles count the same as singles'],
      ['Anything else', 'Nothing, but a whole turn of nothing costs a life'],
    ],
    win: 'The first player to hit 20 wins on the spot. If everyone else loses all their lives first, the last cat standing wins.',
    notes: [
      { q: 'I hit my number with the first dart and missed the next number twice. Do I lose a life?', a: 'No. One hit anywhere in the turn keeps you safe.' },
      { q: 'How many lives do we get?', a: 'Three is the usual pub game. Choose five or nine for a longer, kinder game.' },
      { q: 'What happens in a one-player game?', a: 'It is you against the board. Reach 20 to win. Lose all your lives and the board wins.' },
      { q: 'Can I win lives back?', a: 'No. Once a life is gone it is gone.' },
    ],
    tip: 'With one dart left and no hit yet, slow down. That dart is the one that matters.',
  },
  options: [{ key: 'lives', label: 'Lives', def: 3, choices: [{ v: 3, label: '3' }, { v: 5, label: '5' }, { v: 9, label: '9' }] }],
  init: g => ({ at: Array(g.n).fill(1), lives: Array(g.n).fill(startLives(g)), got: false, ouch: Array(g.n).fill(0), thrown: Array(g.n).fill(0) }),
  turnStart(s) { s.got = false; },
  dart(s, h, g) {
    const p = g.p;
    s.thrown[p]++;
    if (!h.m || h.n !== s.at[p]) return;
    s.at[p]++; s.got = true;
    if (s.at[p] > 20) { g.fx({ k: 'win', text: 'Home!', say: `${g.names[p]} is home and dry!` }); g.win([p]); return; }
    g.fx({ k: 'climb', say: String(s.at[p]) });
  },
  turnEnd(s, g) {
    const p = g.p;
    if (s.got) return;
    s.lives[p]--; s.ouch[p]++;
    if (s.lives[p] > 0) { g.fx({ k: 'bad', text: 'Life lost!', say: s.lives[p] === 1 ? 'Last life' : `${s.lives[p]} lives left` }); return; }
    g.eliminate(p);
    g.fx({ k: 'out', text: `${g.names[p]} is out!`, say: `${g.names[p]} is out of lives` });
    const alive = g.names.flatMap((_, i) => g.out[i] ? [] : [i]);
    if (g.n === 1) g.win([]);
    else if (alive.length === 1) { g.fx({ k: 'win', p: alive[0], text: 'Last cat left!', say: `${g.names[alive[0]]} is the last cat standing` }); g.win(alive); }
  },
  score: (s, p, g) => ({ main: g.out[p] ? 'Out' : s.at[p] > 20 ? 'Home' : s.at[p], sub: `${s.lives[p]} ${s.lives[p] === 1 ? 'life' : 'lives'}` }),
  prompt: (s, g) => s.got ? `Safe! Now hit ${s.at[g.p]}` : g.darts.length === 2 ? `Hit ${s.at[g.p]} or lose a life!` : `Hit ${s.at[g.p]}`,
  paint: (s, g) => ({ lit: [String(Math.min(20, s.at[g.p]))] }),
  aim: (s, g) => S(Math.min(20, s.at[g.p])),
  stats: (s, p) => ({ 'Numbers hit': s.at[p] - 1, 'Lives left': s.lives[p], 'Hit rate %': s.thrown[p] ? (s.at[p] - 1) / s.thrown[p] * 100 : 0 }),
};
