import type { GameModule, StageProps } from '../../engine/types';
import { ROUNDS, bedName, bobs27, turnHits, worth, type Bobs27 } from './logic';
import './bobs27.css';

const INK = '#2b1038', CREAM = '#fff4dc';

/** The round's double on a big roundel, what it pays and costs, and the thrower's card of all 21 targets. */
function Stage({ s, g, colours }: StageProps<Bobs27>) {
  const p = g.p, r = Math.min(ROUNDS, g.round), w = worth(r), k = turnHits(g), thrown = g.darts.length;
  const done = g.awaiting || g.over, row = s.row[p];
  const CW = 54.500, cellY = (i: number) => 360 + (i > 10 ? 74 : 0), cellX = (i: number) => 4 + (i > 10 ? i - 11 + .5 : i) * CW;
  return (
    <svg class="svgstage" viewBox="0 0 610 507">
      <g transform="translate(150 164)">
        <circle r="150" cy="8" fill={INK} />
        <circle r="150" fill={INK} />
        <g class="bobs27-ring">{Array.from({ length: 20 }, (_, i) => <path key={i} d="M0-144A144 144 0 0 1 45.060-136.770L37.230-113.010A119 119 0 0 0 0-119z" fill={i % 2 ? '#ff6f59' : '#35c9a5'} transform={`rotate(${i * 18})`} />)}</g>
        <circle r="112" fill={colours[p]} stroke={INK} stroke-width="6" />
        <g key={r} class="bobs27-target">
          <text y="-6" dy=".36em" text-anchor="middle" font-size={r > 20 ? 84 : r > 9 ? 100 : 118} fill={INK} style={{ letterSpacing: '-.04em' }}>{bedName(r)}</text>
        </g>
        <text class="f" y="72" text-anchor="middle" font-size="24" fill={INK}>{r} of {ROUNDS}</text>
      </g>
      <g transform="translate(322 12)">
        <rect x="0" y="7" width="284" height="92" rx="22" fill={INK} />
        <rect x="0" y="0" width="284" height="92" rx="22" fill="#35c9a5" stroke={INK} stroke-width="6" />
        <text x="20" y="48" dy=".36em" font-size="64" fill={INK} style={{ letterSpacing: '-.03em' }}>+{w}</text>
        <text x="266" y="48" dy=".36em" text-anchor="end" font-size="26" fill={INK}>a hit</text>
        <rect x="0" y="117" width="284" height="92" rx="22" fill={INK} />
        <rect x="0" y="110" width="284" height="92" rx="22" fill="#ff6f59" stroke={INK} stroke-width="6" />
        <text x="20" y="158" dy=".36em" font-size="64" fill={INK} style={{ letterSpacing: '-.03em' }}>−{w}</text>
        <text x="266" y="158" dy=".36em" text-anchor="end" font-size="26" fill={INK}>if none</text>
        {[0, 1, 2].map(i => {
          const h = g.darts[i], hit = !!h && h.m === 2 && h.n === (r > 20 ? 25 : r);
          return (
            <g key={i} transform={`translate(${46 + i * 96} 266)`}><g key={h ? (hit ? 'h' : 'm') : 'e'} class={h ? 'bobs27-pip' : undefined}>
              <circle r="38" fill={h ? (hit ? '#35c9a5' : CREAM) : 'none'} stroke={INK} stroke-width="6" stroke-dasharray={h ? undefined : '9 8'} />
              {h && (hit ? <path d="M-17 1l11 12 22-25" fill="none" stroke={INK} stroke-width="9" stroke-linecap="round" stroke-linejoin="round" /> : <path d="M-13-13 13 13M13-13-13 13" stroke={INK} stroke-width="8" stroke-linecap="round" opacity=".5" />)}
            </g></g>
          );
        })}
      </g>
      <text x="6" y="346" font-size="22" fill={INK}>{g.names[p]}’s card{thrown === 3 || done ? (k ? `: +${k * w} this turn` : `: −${w} this turn`) : ''}</text>
      {Array.from({ length: ROUNDS }, (_, i) => {
        const v = row[i], now = i === r - 1 && row.length < r, x = cellX(i), y = cellY(i);
        const fill = now ? '#ffc23d' : v === undefined ? CREAM : v ? '#35c9a5' : '#ff6f59';
        return (
          <g key={i} transform={`translate(${x} ${y})`} opacity={v === undefined && !now ? .7 : 1}>
            <rect x="2" y="5" width={CW - 6} height="62" rx="12" fill={INK} />
            <rect x="2" y="0" width={CW - 6} height="62" rx="12" fill={fill} stroke={INK} stroke-width="4" />
            <text x={CW / 2 - 1} y="21" dy=".36em" text-anchor="middle" font-size={i === 20 ? 17 : 21} fill={INK}>{bedName(i + 1)}</text>
            {[0, 1, 2].map(j => <circle key={j} cx={CW / 2 - 1 + (j - 1) * 13} cy="45" r="5" fill={INK} opacity={v !== undefined && j < v ? 1 : .18} />)}
          </g>
        );
      })}
    </svg>
  );
}
const Art = () => (
  <g stroke={INK} stroke-linejoin="round">
    <circle cx="63" cy="64" r="50" fill={INK} stroke-width="4" />
    <circle cx="60" cy="60" r="50" fill="#fff4dc" stroke-width="4" />
    {Array.from({ length: 10 }, (_, i) => <path key={i} d="M60 10A50 50 0 0 1 75.450 12.450L71.130 25.760A36 36 0 0 0 60 24z" fill={i % 2 ? '#ff6f59' : '#35c9a5'} stroke-width="3" transform={`rotate(${i * 36} 60 60)`} />)}
    <circle cx="60" cy="60" r="36" fill="#fff4dc" stroke-width="4" />
    <text x="60" y="76" text-anchor="middle" font-family="Shrikhand" font-size="46" fill="#ff6f59" stroke-width="5" paint-order="stroke">27</text>
  </g>
);
export default { def: bobs27, Stage, Art, order: 1 } satisfies GameModule<Bobs27>;
