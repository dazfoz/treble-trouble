import type { GameModule, StageProps } from '../../engine/types';
import { highscore, type HighScore } from './logic';
import './highscore.css';

const INK = '#2b1038', CREAM = '#fff4dc';
const TOP = 96, BASE = 444, Y = (v: number) => BASE - Math.min(180, v) / 180 * (BASE - TOP);

/** A fairground high striker: every dart sends the puck further up towards the 180 bell. */
function Stage({ s, g, colours }: StageProps<HighScore>) {
  const me = g.p, v = s.turn, round = Math.min(g.round, s.rounds);
  const others = g.names.map((_, i) => i).filter(i => i !== me);
  const lead = others.length ? others.reduce((a, b) => s.score[b] > s.score[a] ? b : a) : -1;
  const gap = lead < 0 ? 0 : s.score[me] - s.score[lead];
  const line = lead < 0 ? (s.best[me] ? `Best turn so far ${s.best[me]}` : 'Ring that bell!') : gap > 0 ? `${gap} in front` : gap < 0 ? `${-gap} behind ${g.names[lead]}` : `Level with ${g.names[lead]}`;
  return (
    <svg class="svgstage" viewBox="0 0 610 520">
      <path d="M40 494H250l-16-40H56z" fill="#ff6f59" stroke={INK} stroke-width="6" stroke-linejoin="round" />
      <rect x="92" y={TOP - 30} width="106" height={BASE - TOP + 46} rx="16" fill={CREAM} stroke={INK} stroke-width="6" />
      <path d={`M145 ${TOP - 8}V${BASE + 8}`} stroke={INK} stroke-width="5" stroke-dasharray="2 12" stroke-linecap="round" opacity=".5" />
      {[60, 100, 140, 180].map(k => (
        <g key={k} transform={`translate(0 ${Y(k)})`}>
          <path d="M92 0h106" stroke={INK} stroke-width="5" />
          <rect x="204" y="-21" width="72" height="42" rx="12" fill={v >= k ? '#ffc23d' : CREAM} stroke={INK} stroke-width="4" />
          <text x="240" dy=".36em" text-anchor="middle" font-size="27" fill={INK}>{k}</text>
        </g>
      ))}
      {g.names.map((_, p) => s.best[p] > 0 && (
        <g key={p} style={{ transform: `translateY(${Y(s.best[p])}px)`, transition: 'transform .4s' }}>
          <path d={`M${82 - (p % 4) * 14} 0l-22-11v22z`} fill={colours[p]} stroke={INK} stroke-width="4" stroke-linejoin="round" />
        </g>
      ))}
      <g class={'hs-bell' + (v >= 180 ? ' ring' : '')} key={v >= 180 ? 'r' : 'q'}>
        <path d="M145 8q44 0 44 46v10H101V54q0-46 44-46z" fill="#ffc23d" stroke={INK} stroke-width="6" stroke-linejoin="round" />
        <circle cx="145" cy="70" r="9" fill={INK} />
      </g>
      <g style={{ transform: `translateY(${Y(v)}px)`, transition: 'transform .45s cubic-bezier(.2,1.5,.4,1)' }}>
        <rect x="100" y="-17" width="90" height="34" rx="12" fill={colours[me]} stroke={INK} stroke-width="6" />
      </g>
      <rect x="296" y="30" width="306" height="252" rx="34" fill={INK} />
      <rect x="296" y="20" width="306" height="252" rx="34" fill={CREAM} stroke={INK} stroke-width="6" />
      <text class="f" x="449" y="62" text-anchor="middle" font-size="31" fill={INK}>This turn</text>
      <text x="449" y="172" dy=".35em" text-anchor="middle" font-size={v > 99 ? 150 : 178} fill={INK} key={v} class="hs-num" style={{ letterSpacing: '-.05em', fontStretch: '85%' }}>{v}</text>
      <rect x="296" y="304" width="306" height="84" rx="26" fill={INK} />
      <text class="f" x="449" y="346" dy=".35em" text-anchor="middle" font-size="40" fill="#ffc23d">{round === s.rounds ? 'Last round' : `Round ${round} of ${s.rounds}`}</text>
      <rect x="296" y="408" width="306" height="84" rx="26" fill={gap < 0 ? '#ff6f59' : '#35c9a5'} stroke={INK} stroke-width="6" />
      <text class="f" x="449" y="450" dy=".35em" text-anchor="middle" font-size={line.length > 17 ? 25 : line.length > 13 ? 31 : 38} fill={INK}>{line}</text>
    </svg>
  );
}

const Art = () => (
  <g stroke={INK} stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
    <path d="M22 112h52l-6-12H28z" fill="#ff6f59" />
    <rect x="36" y="26" width="24" height="76" rx="5" fill="#fff4dc" />
    <path d="M36 82h24M36 64h24M36 46h24" stroke-width="3" />
    <rect x="39" y="50" width="18" height="10" rx="3" fill="#35c9a5" />
    <path d="M48 6q16 0 16 16v4H32v-4q0-16 16-16z" fill="#ffc23d" />
    <path d="M20 8l6 6M10 22h8M76 8l-6 6M86 22h-8" stroke-width="3" />
    <g transform="rotate(28 90 80)"><rect x="86" y="50" width="8" height="58" rx="3" fill="#ff9e45" /><rect x="72" y="34" width="36" height="24" rx="6" fill="#62b6ff" /></g>
  </g>
);
export default { def: highscore, Stage, Art, order: 10 } satisfies GameModule<HighScore>;
