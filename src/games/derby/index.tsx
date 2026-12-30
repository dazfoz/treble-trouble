import type { GameModule, StageProps } from '../../engine/types';
import { derby, type Derby } from './logic';
import './derby.css';

const INK = '#2b1038', CREAM = '#fff4dc';
/** A donkey facing right, about 100 wide and 80 tall, standing on y = 0 with its nose at x = 50. */
function Donkey({ c, num }: { c: string; num: number }) {
  return (
    <g stroke={INK} stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
      <path d="M-44 -44q-10 4-9 18" fill="none" stroke-width="5" /><path d="M-55 -27l-3 9 8-3z" fill={INK} />
      <path d="M-32 -22v22M-18 -20v20M14 -20v20M27 -22v22" stroke-width="8" /><path d="M-32 -2v2M-18 -2v2M14 -2v2M27 -2v2" stroke={CREAM} stroke-width="3" />
      <rect x="-46" y="-56" width="84" height="38" rx="18" fill="#a89a94" />
      <path d="M22 -50 30 -76q16-10 26 2l8 20q2 8-8 9l-14 1q-8 0-10-8z" fill="#a89a94" />
      <path d="M52 -52l12 6q2 8-8 9l-8 1z" fill={CREAM} /><circle cx="59" cy="-45" r="1.600" fill={INK} stroke="none" />
      <path d="M34 -74 26 -100q10-2 15 22zM46 -78 46 -104q11 2 9 26z" fill="#a89a94" /><circle cx="46" cy="-64" r="3.200" fill={INK} stroke="none" />
      <path d="M-22 -58h34v22q-17 9-34 0z" fill={c} />
      <text x="-5" y="-42" dy=".36em" text-anchor="middle" font-size="19" fill={INK} stroke="none">{num}</text>
    </g>
  );
}

function Stage({ s, g, colours }: StageProps<Derby>) {
  const n = g.n, H = 640, lane = Math.min(210, (H - 8) / n), top = (H - lane * n) / 2, k = Math.min(1.9, lane / 100);
  const TX = 138, TW = 376, FX = TX + TW + 34;
  return (
    <svg class="svgstage" viewBox={`0 0 620 ${H}`}>
      {g.names.map((name, p) => {
        const y = top + p * lane, me = p === g.p && !g.over, home = s.at[p] >= s.len, x = TX + 28 + s.at[p] / s.len * TW, base = y + lane - 10;
        const nf = Math.min(96, lane * .52);
        return (
          <g key={p}>
            <rect x="124" y={y + 5} width="492" height={lane - 10} rx="14" fill={me ? CREAM : '#ffe3b3'} stroke={INK} stroke-width={me ? 6 : 4} />
            {Array.from({ length: s.len - 1 }, (_, i) => <circle key={i} cx={TX + 28 + (i + 1) / s.len * TW} cy={base - 4} r="2.600" fill={INK} opacity=".45" />)}
            {Array.from({ length: Math.ceil((lane - 16) / 12) }, (_, i) => <g key={i}>
              <rect x={FX - 12 + (i % 2) * 10} y={y + 8 + i * 12} width="10" height={Math.min(12, lane - 16 - i * 12)} fill={INK} />
              <rect x={FX - 2 - (i % 2) * 10} y={y + 8 + i * 12} width="10" height={Math.min(12, lane - 16 - i * 12)} fill="#fff" />
            </g>)}
            <rect x="4" y={y + 5} width="112" height={lane - 10} rx="14" fill={colours[p]} stroke={INK} stroke-width={me ? 6 : 4} />
            {me && <path d={`M-2 ${y + lane / 2 - 13}l15 13-15 13z`} fill={INK} transform="translate(118 0)" />}
            <text x="60" y={y + lane * .4} dy=".36em" text-anchor="middle" font-size={nf} fill={INK}>{s.num[p]}</text>
            <text class="f" x="60" y={y + lane - Math.max(13, lane * .13)} text-anchor="middle" font-size={Math.min(Math.max(15, Math.min(24, lane * .17)), 150 / Math.min(9, name.length))} fill={INK}>{name.length > 9 ? name.slice(0, 8) + '…' : name}</text>
            <text x={FX + 32} y={y + lane / 2} dy=".36em" text-anchor="middle" font-size={Math.min(50, lane * .46)} fill={INK}>{s.at[p]}</text>
            <g class="dby-d" style={{ transform: `translate(${x}px, ${base}px)` }}>
              <g transform={`scale(${k * .82})`}>
                <g key={s.go[p] + ':' + s.back[p]} class={s.back[p] > s.go[p] ? 'dby-back' : s.go[p] ? 'dby-go' : ''}>
                  <g class={me ? 'dby-idle' : ''}><Donkey c={colours[p]} num={s.num[p]} /></g>
                </g>
                {s.safe[p] && !home && <g transform="translate(-58 -92)"><rect x="-34" y="-15" width="68" height="28" rx="14" fill={INK} /><text class="f" y="5" text-anchor="middle" font-size="16" fill={CREAM}>dug in</text></g>}
                {home && <g transform="translate(-4 -96)" stroke={INK} stroke-width="4"><path d="M-9 8-14 30-3 24 6 31 6 8z" fill="#62b6ff" stroke-linejoin="round" /><circle r="15" fill="#ffc23d" /><circle r="6" fill="#ff6f59" /></g>}
              </g>
            </g>
          </g>
        );
      })}
    </svg>
  );
}
const Art = () => (
  <g>
    <path d="M4 100h112" stroke={INK} stroke-width="5" stroke-linecap="round" />
    <g stroke={INK} stroke-width="3"><path d="M10 12v88" stroke-width="5" stroke-linecap="round" /><path d="M10 12h36v24h-36z" fill="#fff4dc" /><path d="M10 12h12v8h-12zM34 12h12v8h-12zM22 20h12v8h-12zM10 28h12v8h-12zM34 28h12v8h-12z" fill={INK} stroke="none" /></g>
    <g transform="translate(58 98) scale(.9)"><Donkey c="#ff6f59" num={7} /></g>
  </g>
);
export default { def: derby, Stage, Art, order: 2, ownRail: true } satisfies GameModule<Derby>;
