import type { GameModule, StageProps } from '../../engine/types';
import { ORDER } from '../../engine/hits';
import { ROUNDS, bedName, doubles, type Doubles } from './logic';
import './doubles.css';

const INK = '#2b1038', CREAM = '#fff4dc', GOOD = '#35c9a5', BAD = '#ff6f59', NOW = '#ffc23d';
const pt = (r: number, deg: number) => { const a = (deg - 90) * Math.PI / 180; return `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`; };
/** One bed of the doubles ring, for the number at board position i. */
const arc = (i: number, r1: number, r2: number) => `M${pt(r2, i * 18 - 9)}A${r2} ${r2} 0 0 1 ${pt(r2, i * 18 + 9)}L${pt(r1, i * 18 + 9)}A${r1} ${r1} 0 0 0 ${pt(r1, i * 18 - 9)}z`;

/** The thrower's own doubles ring: green with a count where they hit, red where all three missed. */
function Stage({ s, g, colours }: StageProps<Doubles>) {
  const p = g.p, r = Math.min(ROUNDS, g.round), row = s.hits[p], live = !g.awaiting && !g.over;
  const state = (i: number) => { const v = row[i]; return i === r - 1 && live ? 'now' : v < 0 ? 'todo' : v ? 'hit' : 'miss'; };
  const fill = { now: NOW, todo: '#6d5576', hit: GOOD, miss: BAD };
  const bull = state(20);
  return (
    <svg class="svgstage" viewBox="0 0 610 507">
      <g transform="translate(305 256)">
        <circle r="246" cy="7" fill={INK} />
        <circle r="246" fill={INK} />
        <circle r="150" fill={colours[p]} stroke={INK} stroke-width="5" />
        {ORDER.map((n, i) => {
          const st = state(n - 1), v = row[n - 1];
          return (
            <g key={n}>
              <path d={arc(i, 186, 240)} fill={fill[st]} stroke={INK} stroke-width="4" stroke-linejoin="round" class={st === 'now' ? 'doubles-now' : undefined} />
              {(st === 'hit' || st === 'miss' || (st === 'now' && v > 0)) && <g transform={`translate(${pt(213, i * 18)})`}><text key={v} class="doubles-seg" dy=".36em" text-anchor="middle" font-size="32" fill={INK}>{v || '×'}</text></g>}
              <text transform={`translate(${pt(168, i * 18)})`} dy=".36em" text-anchor="middle" font-size={st === 'now' ? 28 : 22} fill={st === 'now' ? NOW : CREAM}>{n}</text>
            </g>
          );
        })}
        <g key={r} class="doubles-big">
          <text y="-34" dy=".36em" text-anchor="middle" font-size={r > 20 ? 88 : 112} fill={INK} style={{ letterSpacing: '-.04em' }}>{bedName(r)}</text>
        </g>
        {[0, 1, 2].map(i => {
          const h = g.darts[i], hit = !!h && h.m === 2 && h.n === (r > 20 ? 25 : r);
          return <circle key={i + (h ? (hit ? 'h' : 'm') : 'e')} class={h ? 'doubles-seg' : undefined} cx={(i - 1) * 50} cy="52" r="18" fill={h ? (hit ? GOOD : INK) : 'none'} stroke={INK} stroke-width="5" stroke-dasharray={h ? undefined : '6 6'} opacity={h && !hit ? .35 : 1} />;
        })}
        <text class="f" y="112" text-anchor="middle" font-size="24" fill={INK}>{s.tot[p]} {s.tot[p] === 1 ? 'hit' : 'hits'}</text>
      </g>
      <g transform="translate(58 58)">
        <circle r="50" cy="6" fill={INK} />
        <circle r="50" fill={bull === 'todo' ? CREAM : fill[bull]} stroke={INK} stroke-width="6" />
        <circle r="50" fill="none" stroke={INK} stroke-width="6" />
        <text class="f" y={row[20] >= 0 && bull !== 'now' ? -12 : 0} dy=".36em" text-anchor="middle" font-size="26" fill={INK}>Bull</text>
        {row[20] >= 0 && bull !== 'now' && <text y="20" dy=".36em" text-anchor="middle" font-size="30" fill={INK}>{row[20] || '×'}</text>}
      </g>
      <g transform="translate(552 58)">
        <circle r="50" cy="6" fill={INK} />
        <circle r="50" fill={CREAM} stroke={INK} stroke-width="6" />
        <text y="-10" dy=".36em" text-anchor="middle" font-size="40" fill={INK}>{r}</text>
        <text y="22" dy=".36em" text-anchor="middle" font-size="19" fill={INK}>of {ROUNDS}</text>
      </g>
    </svg>
  );
}
const Art = () => (
  <g stroke={INK} stroke-width="3.500" stroke-linejoin="round" stroke-linecap="round">
    <g transform="translate(60 62)">
      <circle r="52" fill={INK} />
      {Array.from({ length: 20 }, (_, i) => <path key={i} d={arc(i, 34, 49)} fill={[2, 3, 9, 14].includes(i) ? '#ff6f59' : [6, 12, 17].includes(i) ? '#fff4dc' : '#ffc23d'} stroke-width="2.500" />)}
      <circle r="27" fill="#fff4dc" /><text y="2" dy=".36em" text-anchor="middle" font-family="Shrikhand" font-size="30" fill={INK} stroke="none">D</text>
    </g>
    <g transform="translate(94 22) rotate(132)"><path d="M0 0h26" stroke-width="5" /><path d="M0 0l-8-6h-8l6 6-6 6h8z" fill="#ff8fc0" /></g>
  </g>
);
export default { def: doubles, Stage, Art, order: 3 } satisfies GameModule<Doubles>;
