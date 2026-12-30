import type { GameModule, StageProps } from '../../engine/types';
import { clock, type Clock } from './logic';

const INK = '#2b1038';
/** A spiral path from 1 to 20 (and the bull), with a counter for each player. */
function Stage({ s, g, colours }: StageProps<Clock>) {
  const n = s.end, pos = (i: number): [number, number] => {
    const a = (i - 1) / 20 * Math.PI * 2 - Math.PI / 2;
    return i > 20 ? [300, 262] : [300 + Math.cos(a) * 236, 262 + Math.sin(a) * 214];
  };
  const t = s.at[g.p], here = Math.min(t, n);
  const [hx, hy] = pos(here);
  return (
    <svg class="svgstage" viewBox="-10 -22 620 568">
      <ellipse cx="300" cy="262" rx="236" ry="214" fill="none" stroke={INK} stroke-width="16" />
      {here <= 20 && <path d={`M300 262 L${300 + (hx - 300) * 0.72} ${262 + (hy - 262) * 0.72}`} stroke={INK} stroke-width="16" stroke-linecap="round" />}
      {n === 21 && here <= 20 && <g transform="translate(300 262)"><circle r="30" fill="#ff6f59" stroke={INK} stroke-width="6" /></g>}
      <circle cx="300" cy="262" r={here > 20 ? 112 : 96} fill="#fff4dc" stroke={INK} stroke-width="8" />
      <text x="300" y="262" dy=".36em" text-anchor="middle" fill={INK} font-size={here > 20 ? 78 : 150} key={here} style={{ animation: 'bump .3s', transformOrigin: '300px 262px' }}>{here > 20 ? 'Bull' : here}</text>
      {Array.from({ length: 20 }, (_, k) => {
        const i = k + 1, [x, y] = pos(i), done = i < t, on = i === t;
        return <g key={i} transform={`translate(${x} ${y})`}><circle r={on ? 33 : 25} fill={on ? '#ffc23d' : done ? INK : '#fff4dc'} stroke={INK} stroke-width="5" /><text dy=".36em" text-anchor="middle" font-size={on ? 34 : 25} fill={done ? '#fff4dc' : INK}>{i}</text></g>;
      })}
      {g.names.map((_, p) => {
        const [x, y] = pos(Math.min(s.at[p], n)), k = p - (g.n - 1) / 2, dx = 300 - x, dy = 262 - y, d = Math.hypot(dx, dy) || 1;
        const tx = s.at[p] > 20 ? 300 + k * 26 : x - dx / d * 40 + -dy / d * k * 15, ty = s.at[p] > 20 ? 356 : y - dy / d * 40 + dx / d * k * 15;
        return <g key={p} style={{ transform: `translate(${tx}px, ${ty}px)`, transition: 'transform .5s cubic-bezier(.3,1.4,.5,1)' }}><circle r={p === g.p ? 15 : 11} fill={colours[p]} stroke={INK} stroke-width="5" /></g>;
      })}
    </svg>
  );
}
const Art = () => (
  <g stroke={INK} stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
    <path d="M36 100 28 112M84 100l8 12" stroke-width="7" /><circle cx="34" cy="24" r="13" fill="#ffc23d" /><circle cx="86" cy="24" r="13" fill="#ffc23d" />
    <circle cx="60" cy="64" r="43" fill="#ff6f59" /><circle cx="60" cy="64" r="32" fill="#fff4dc" />
    {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => <path key={i} d="M60 36v5" transform={`rotate(${i * 30} 60 64)`} />)}
    <path d="M60 64 60 44" stroke-width="6" /><path d="M60 64 76 73" stroke-width="6" /><path d="M71 70 82 70 88 76 80 80 74 77z" fill="#35c9a5" stroke-width="3" /><circle cx="60" cy="64" r="4" fill={INK} />
  </g>
);
export default { def: clock, Stage, Art, order: 4 } satisfies GameModule<Clock>;
