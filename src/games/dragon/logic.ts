import type { G, GameDef, Hit } from '../../engine/types';
import { IB, OB, S, T } from '../../engine/hits';

/** at[p] counts targets hit so far. One lap is 13 targets: 10 to 20, outer bull, inner bull. */
export interface Dragon { at: number[]; thrown: number[]; roar: number }
export const LAP = 13;
const easy = (g: G) => g.opts.beds === 'any';
export const laps = (g: G) => Number(g.opts.laps) || 1;
export const cap = (g: G) => laps(g) === 1 ? 20 : 40;
export const goal = (g: G) => LAP * laps(g);
/** Short name of step 0..12. */
export const stepLabel = (i: number, g: G) => i < 11 ? (easy(g) ? '' : 'T') + (10 + i) : i === 11 ? '25' : 'Bull';
const stepName = (i: number, g: G) => i < 11 ? `${easy(g) ? '' : 'treble '}${10 + i}` : i === 11 ? 'the outer bull' : 'the bullseye';

function onTarget(h: Hit, i: number, g: G) {
  if (i < 11) return h.n === 10 + i && (easy(g) ? h.m > 0 : h.m === 3);
  if (i === 11) return h.n === 25 && (easy(g) ? h.m > 0 : h.m === 1);
  return h.n === 25 && h.m === 2;
}

export const dragon: GameDef<Dragon> = {
  id: 'dragon', name: 'Chase the Dragon', tag: 'Trebles from 10 to 20, then both bulls.', group: 'classic', colour: 'lime', min: 1, max: 8, mins: '20 min',
  rules: {
    goal: 'Chase the dragon from tail to head: hit the trebles from 10 up to 20 in order, then the outer bull, then the bullseye.',
    turn: [
      'Everyone starts on treble 10. Your target is lit on the board.',
      'Hit your target and you move straight on to the next one, even in the middle of a turn.',
      'After treble 20 comes the outer bull (the 25 ring), and last of all the inner bull.',
      'Anything else does nothing. Try again with your next dart.',
    ],
    scoring: [
      ['The treble you’re on', 'Move on one'],
      ['A single or double of your number', 'Nothing, unless any bed is switched on'],
      ['Outer bull, when it’s your target', 'Move on to the bullseye'],
      ['Inner bull, when it’s your target', 'You’ve caught the dragon'],
    ],
    win: 'The first player to hit the final bullseye wins on the spot. If nobody has after 20 rounds (40 in the three-lap game), whoever is furthest along wins and players level on the same target share it.',
    notes: [
      { q: 'I’m on the outer bull and hit the bullseye. Does it count?', a: 'Not in the standard game: you need the 25 ring first. With any bed switched on, either bull counts for that step. The last target is always the inner bull.' },
      { q: 'What does “any bed” change?', a: 'Singles, doubles and trebles of your number all count, so it becomes a friendly race from 10 to 20 and then the bulls.' },
      { q: 'What does three laps change?', a: 'After the bullseye you go back to 10 and start again. You need to go round three times to win.' },
      { q: 'Can I hit more than one target in a turn?', a: 'Yes. Each dart is aimed at whatever your target is at that moment.' },
    ],
    tip: 'Trebles are small. Stand still, throw the same dart three times and let the target come to you.',
  },
  options: [
    { key: 'beds', label: 'What counts', def: 'trebles', choices: [{ v: 'trebles', label: 'Trebles only' }, { v: 'any', label: 'Any bed' }], help: 'Trebles only is the real thing and it is hard. Any bed suits a mixed group.' },
    { key: 'laps', label: 'Laps', def: 1, choices: [{ v: 1, label: 'One lap' }, { v: 3, label: 'Three laps' }] },
  ],
  init: g => ({ at: Array(g.n).fill(0), thrown: Array(g.n).fill(0), roar: 0 }),
  dart(s, h, g) {
    const p = g.p, i = s.at[p] % LAP;
    s.thrown[p]++;
    if (!onTarget(h, i, g)) return;
    s.at[p]++; s.roar++;
    if (s.at[p] >= goal(g)) { g.fx({ k: 'win', text: 'Dragon caught!', say: `${g.names[p]} has caught the dragon!` }); g.win([p]); return; }
    if (i === LAP - 1) g.fx({ k: 'legwin', text: `Lap ${s.at[p] / LAP + 1}!`, say: 'Bullseye! Round again' });
    else g.fx({ k: i >= 10 ? 'great' : 'climb', say: stepName(i + 1, g) });
  },
  roundEnd(s, g) {
    if (g.round < cap(g)) return;
    const best = Math.max(...s.at), w = s.at.flatMap((v, p) => v === best ? [p] : []);
    g.fx({ k: 'win', p: w[0], text: w.length > 1 ? 'Shared win!' : `${g.names[w[0]]} wins!`, say: w.length > 1 ? 'The dragon got away. It’s a tie' : `The dragon got away. ${g.names[w[0]]} got closest` });
    g.win(w);
  },
  score: (s, p, g) => s.at[p] >= goal(g) ? { main: 'Home' } : { main: stepLabel(s.at[p] % LAP, g), sub: laps(g) > 1 ? `Lap ${Math.floor(s.at[p] / LAP) + 1} of ${laps(g)}` : `${s.at[p]} of ${LAP} hit` },
  prompt: (s, g) => `Hit ${stepName(s.at[g.p] % LAP, g)}`,
  paint(s, g) { const i = s.at[g.p] % LAP; return { lit: [i < 11 ? (easy(g) ? '' : 'T') + (10 + i) : i === 11 ? (easy(g) ? '25' : 'OB') : 'IB'] }; },
  aim(s, g) { const i = s.at[g.p] % LAP; return i < 11 ? (easy(g) ? S(10 + i) : T(10 + i)) : i === 11 ? OB : IB; },
  stats: (s, p) => ({ 'Targets hit': s.at[p], 'Hit rate %': s.thrown[p] ? s.at[p] / s.thrown[p] * 100 : 0 }),
};
