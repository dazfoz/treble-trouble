import type { GameModule, StageProps } from '../../engine/types';
import { killer, type Killer } from './logic';
import './killer.css';

const INK = '#2b1038';
const Heart = ({ on }: { on: boolean }) => <svg viewBox="0 0 40 36" class={on ? 'on' : ''}><path d="M20 33C2 21 4 5 13 5q5 0 7 5 2-5 7-5c9 0 11 16-7 28z" stroke={INK} stroke-width="4" stroke-linejoin="round" /></svg>;
/** A wanted poster per player: number, lives, and a mask once they turn killer. */
function Stage({ s, g, colours }: StageProps<Killer>) {
  const cols = g.n === 3 ? 3 : g.n <= 4 ? 2 : g.n <= 6 ? 3 : 4;
  return (
    <ul class="kill" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
      {g.names.map((n, p) => (
        <li key={p} class={(p === g.p ? 'me ' : '') + (g.out[p] ? 'dead ' : '') + (s.killer[p] ? 'armed' : '')} style={{ background: colours[p] }}>
          <span class="kname">{n}</span>
          <b class="knum" key={'h' + s.hit[p]} data-hit={s.hit[p] ? '' : undefined}>{s.num[p]}</b>
          <span class="khearts">{[1, 2, 3].map(i => <Heart key={i} on={s.lives[p] >= i} />)}</span>
          {s.killer[p] && <svg class="kmask" viewBox="0 0 80 40"><path d="M4 8q36-10 72 0 2 26-18 26-12 0-18-12-6 12-18 12Q2 34 4 8z" fill={INK} /><ellipse cx="23" cy="18" rx="9" ry="6" fill="#fff4dc" /><ellipse cx="57" cy="18" rx="9" ry="6" fill="#fff4dc" /></svg>}
          {g.out[p] && <svg class="kcross" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M8 12 92 88M92 12 8 88" stroke={INK} stroke-width="9" stroke-linecap="round" /></svg>}
        </li>
      ))}
    </ul>
  );
}
const Art = () => (
  <g stroke={INK} stroke-width="4" stroke-linejoin="round">
    <circle cx="60" cy="62" r="42" fill="#ffc23d" /><path d="M20 50q40-12 80 0 3 32-20 32-14 0-20-15-6 15-20 15-23 0-20-32z" fill={INK} />
    <path d="M32 58q8-7 19 3-8 9-19-3zM88 58q-8-7-19 3 8 9 19-3z" fill="#fff4dc" stroke="none" /><path d="M46 88q14 9 28-2" fill="none" stroke-linecap="round" />
    <path d="M22 40q4-28 38-28t38 28q-38-10-76 0z" fill="#ff6f59" /><path d="M10 42q50-14 100 0-50 6-100 0z" fill="#ff6f59" />
  </g>
);
export default { def: killer, Stage, Art, order: 3, ownRail: true } satisfies GameModule<Killer>;
