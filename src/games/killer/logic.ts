import type { G, GameDef } from '../../engine/types';
import { D, S, T } from '../../engine/hits';

export interface Killer { num: number[]; lives: number[]; killer: boolean[]; kills: number[]; hit: number[]; shots: number }
const classic = (g: G) => g.opts.mode === 'classic';
const buildUp = (g: G) => !classic(g) && g.opts.mode !== 'three';

/** A complete, unique set of legal board numbers, saved with the game for replay. */
export function chosenNumbers(value: string | number | undefined, n: number): number[] | null {
  if (typeof value !== 'string') return null;
  const a = value.split(',').map(Number);
  return a.length === n && new Set(a).size === n && a.every(v => Number.isInteger(v) && v >= 1 && v <= 20) ? a : null;
}

function check(s: Killer, g: G) {
  const alive = g.names.map((_, i) => i).filter(i => !g.out[i]);
  if (alive.length > 1) return;
  const w = alive.length ? alive : [g.p];
  g.fx({ k: 'win', p: w[0], text: 'Last one standing!', say: `${g.names[w[0]]} is the last one standing!` });
  g.win(w);
}
function hurt(s: Killer, q: number, by: number, g: G) {
  const mine = q === g.p, was = s.lives[q];
  s.hit = s.hit.map((_, i) => i === q ? ++s.shots : s.hit[i]);
  s.lives[q] = was - by;
  const dead = !buildUp(g) ? s.lives[q] <= 0 : was === 0 || s.lives[q] < 0;
  s.lives[q] = Math.max(0, s.lives[q]);
  if (buildUp(g) && s.lives[q] < 3) s.killer[q] = false;
  if (dead) {
    g.eliminate(q); s.killer[q] = false; if (!mine) s.kills[g.p]++;
    g.fx({ k: 'out', p: q, text: mine ? 'Own goal!' : `${g.names[q]} is out!`, say: `${g.names[q]} is out` });
  } else g.fx({ k: 'zap', p: q, text: mine ? 'Ouch! That’s you' : undefined });
  if (dead && mine) g.endTurn();
}

export const killer: GameDef<Killer> = {
  id: 'killer', name: 'Killer', tag: 'Charge up, turn killer, take out your mates.', group: 'classic', colour: 'pink', min: 2, max: 8, mins: '15 min',
  rules: {
    goal: 'Hit your own number to become a killer, then knock everyone else out.',
    turn: ['Everyone gets their own number. Choose random numbers or throw with your non-dominant hand and enter the number. Misses, bulls and numbers already taken must be rethrown.', 'Build-up mode starts at zero. Hit your number to reach three lives and become a killer. In either three-life version, start at three and hit your own number to arm yourself.', 'Once you’re a killer, hit other players’ numbers to take their lives.', 'In build-up mode you lose killer status below three lives. In three-life modes you stay a killer until you are out.'],
    scoring: [['Your number, before you’re a killer', 'Build up: single +1, double +2, treble +3, up to 3. Three-life party: any hit arms you. Classic: only a double arms you.'], ['A rival’s number, as a killer', 'Party: single takes 1 life, double 2, treble 3. Classic: only doubles count, taking 1 life.'], ['Your own number, as a killer', 'You lose that many lives. Careful!'], ['Anything else', 'Nothing happens']],
    win: 'The last player left in wins.',
    notes: [
      { q: 'When exactly are you out?', a: 'In build-up mode exactly 0 leaves you clinging on; another hit knocks you out. In either three-life version you are out at 0.' },
      { q: 'Can I be knocked out before I’ve had a go?', a: 'Rivals cannot take your lives in the first round, so everyone gets a turn to arm themselves. Hitting your own number when already armed can still cost you lives.' },
      { q: 'What is three-life party mode?', a: 'Everyone starts with three lives. Hit your own single, double or treble once to become a killer. Singles, doubles and trebles take one, two or three lives respectively. You stay a killer even if you lose a life.' },
      { q: 'What’s different in the classic game?', a: 'Everyone starts with three lives. Hit the double of your own number once to become a killer for good. A killer hitting a rival’s double takes one life, and hitting your own double costs you one. At 0 you’re out. Rivals are protected in round one here too.' },
    ],
    tip: 'Don’t show off. The player who turns killer first usually becomes everyone’s favourite target.',
  },
  options: [
    { key: 'mode', label: 'Which version', def: 'party', choices: [{ v: 'party', label: 'Build up lives' }, { v: 'three', label: 'Start with 3 lives' }, { v: 'classic', label: 'Classic doubles' }], help: 'Three lives allows any hit to arm a killer; classic uses doubles only.' },
    { key: 'assignment', label: 'Player numbers', def: 'random', choices: [{ v: 'random', label: 'Random numbers' }, { v: 'throw', label: 'Throw for numbers' }], help: 'Throw with your other hand, then tap your number. Rethrow misses, bulls and duplicates.' },
  ],
  init(g) {
    const pool = Array.from({ length: 20 }, (_, i) => i + 1), random: number[] = [];
    for (let i = 0; i < g.n; i++) random.push(pool.splice(g.int(pool.length), 1)[0]);
    const num = (g.opts.assignment === 'throw' && chosenNumbers(g.opts.numbers, g.n)) || random;
    return { num, lives: Array(g.n).fill(buildUp(g) ? 0 : 3), killer: Array(g.n).fill(false), kills: Array(g.n).fill(0), hit: Array(g.n).fill(0), shots: 0 };
  },
  dart(s, h, g) {
    const p = g.p, q = s.num.indexOf(h.n);
    if (!h.m || q < 0 || g.out[q]) return;
    if (classic(g)) {
      if (h.m !== 2) return;
      if (q === p && !s.killer[p]) { s.killer[p] = true; g.fx({ k: 'great', text: 'Killer!', say: `${g.names[p]} is a killer!` }); return; }
      if (!s.killer[p] || (q !== p && g.round === 1)) return;
      hurt(s, q, 1, g);
    } else if (q === p && !s.killer[p]) {
      if (buildUp(g)) s.lives[p] = Math.min(3, s.lives[p] + h.m);
      if (!buildUp(g) || s.lives[p] === 3) { s.killer[p] = true; g.fx({ k: 'great', text: 'Killer!', say: `${g.names[p]} is a killer!` }); }
      else g.fx({ k: 'heal' });
      return;
    } else {
      if (!s.killer[p] || (q !== p && g.round === 1)) return;
      hurt(s, q, h.m, g);
    }
    check(s, g);
  },
  score: (s, p, g) => ({ main: g.out[p] ? 'Out' : s.lives[p], sub: `Number ${s.num[p]}${s.killer[p] ? ', killer' : ''}` }),
  prompt: (s, g) => s.killer[g.p] ? g.round === 1 ? 'You’re a killer! Rivals are safe until round 2' : 'You’re a killer! Hit a rival' : classic(g) ? `Hit double ${s.num[g.p]} to turn killer` : buildUp(g) ? `Hit ${s.num[g.p]} to build up lives` : `Hit ${s.num[g.p]} to turn killer`,
  paint(s, g) {
    const own: Record<string, number> = {}, r = classic(g) ? 'D' : '';
    s.num.forEach((n, i) => { if (!g.out[i]) own[n] = i; });
    const lit = s.killer[g.p] ? s.num.filter((_, i) => i !== g.p && !g.out[i]) : [s.num[g.p]];
    return { own, lit: lit.map(n => r + n) };
  },
  aim(s, g) {
    if (!s.killer[g.p]) return classic(g) ? D(s.num[g.p]) : S(s.num[g.p]);
    const foes = s.num.map((n, i) => ({ n, i })).filter(x => x.i !== g.p && !g.out[x.i]);
    foes.sort((a, b) => +s.killer[b.i] - +s.killer[a.i] || s.lives[a.i] - s.lives[b.i]);
    const f = foes[0];
    return !f ? S(s.num[g.p]) : classic(g) ? D(f.n) : s.lives[f.i] >= 2 ? T(f.n) : S(f.n);
  },
  stats: (s, p) => ({ Knockouts: s.kills[p] }),
};
