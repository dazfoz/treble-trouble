import type { GameModule, StageProps } from '../../engine/types';
import { shanghai, type Shanghai } from './logic';
import './shanghai.css';

const INK = '#2b1038', CREAM = '#fff4dc';
const RINGS = ['Single', 'Double', 'Treble'], GLOW = ['#35c9a5', '#ffc23d', '#ff6f59'];

function Lantern({ x, on, hot, label, colour }: { x: number; on: boolean; hot: boolean; label: string; colour: string }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <path d="M0 44V78" stroke={INK} stroke-width="5" />
      <g class={'sh-lamp' + (on ? ' on' : hot ? ' hot' : '')} key={on ? 'on' : 'off'}>
        <rect x="-22" y="74" width="44" height="14" rx="4" fill={INK} />
        <ellipse cx="0" cy="140" rx="45" ry="56" fill={on ? colour : CREAM} stroke={INK} stroke-width="6" />
        <path d="M-22 90q-16 50 0 100M22 90q16 50 0 100" fill="none" stroke={INK} stroke-width="3" opacity=".35" />
        <rect x="-22" y="192" width="44" height="14" rx="4" fill={INK} />
        <path d="M0 206v30M-9 236h18l-4 22h-10z" stroke={INK} stroke-width="5" fill={on ? colour : CREAM} stroke-linejoin="round" />
        <text y="140" dy=".36em" text-anchor="middle" font-size="64" fill={INK}>{label[0]}</text>
      </g>
      <text class="f" y="296" text-anchor="middle" font-size="23" fill={INK}>{label}</text>
    </g>
  );
}

/** The round's number on a big gong, and three lanterns that light for single, double and treble. */
function Stage({ s, g }: StageProps<Shanghai>) {
  const n = Math.min(g.round, s.rounds), got = s.got.filter(Boolean).length, pips = s.rounds;
  const gap = Math.min(62, 560 / (pips - 1)), x0 = 305 - gap * (pips - 1) / 2, r = Math.min(22, gap * 0.42);
  return (
    <svg class="svgstage" viewBox="0 0 610 520">
      <path d="M296 44H604" stroke={INK} stroke-width="6" stroke-linecap="round" />
      <path d="M22 30V446M278 30V446M6 34H294" stroke={INK} stroke-width="14" stroke-linecap="round" />
      <path d="M92 38v60M208 38v60" stroke={INK} stroke-width="6" />
      <g key={n} class="sh-gong">
        <circle cx="150" cy="238" r="142" fill="#ffc23d" stroke={INK} stroke-width="8" />
        <circle cx="150" cy="238" r="113" fill={CREAM} stroke={INK} stroke-width="6" />
        <text x="150" y="238" dy=".35em" text-anchor="middle" font-size={n > 9 ? 168 : 200} fill={INK} style={{ letterSpacing: '-.05em' }}>{n}</text>
      </g>
      {RINGS.map((l, i) => <Lantern key={l} x={352 + i * 100} on={s.got[i]} hot={got === 2 && !s.got[i] && !g.awaiting} label={l} colour={GLOW[i]} />)}
      <g transform="translate(452 388)">
        <rect x="-142" y="-52" width="284" height="104" rx="26" fill={INK} />
        <text class="f" x="-120" y="-8" font-size="27" fill={CREAM}>This</text><text class="f" x="-120" y="24" font-size="27" fill={CREAM}>turn</text>
        <text x="124" y="0" dy=".35em" text-anchor="end" font-size="92" fill="#ffc23d" key={s.turn} class="sh-turn">{s.turn}</text>
      </g>
      {Array.from({ length: pips }, (_, i) => {
        const k = i + 1, on = k === n, done = k < n;
        return (
          <g key={k} transform={`translate(${x0 + i * gap} 487)`}>
            <circle r={on ? r * 1.25 : r} fill={on ? '#ffc23d' : done ? INK : CREAM} stroke={INK} stroke-width="4" />
            {gap > 40 && <text dy=".36em" text-anchor="middle" font-size={on ? 27 : 21} fill={done ? CREAM : INK}>{k}</text>}
          </g>
        );
      })}
    </svg>
  );
}

const Art = () => (
  <g stroke={INK} stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
    <path d="M6 16q54 14 108 0" fill="none" />
    <path d="M24 20v10M96 20v10" stroke-width="3" />
    <ellipse cx="24" cy="44" rx="13" ry="15" fill="#ffc23d" /><ellipse cx="96" cy="44" rx="13" ry="15" fill="#35c9a5" />
    <path d="M24 59v9M96 59v9" stroke-width="3" />
    <path d="M60 23v9" />
    <rect x="48" y="30" width="24" height="9" rx="3" fill={INK} />
    <ellipse cx="60" cy="67" rx="31" ry="30" fill="#ff6f59" />
    <path d="M48 40q-12 27 0 54M72 40q12 27 0 54M60 39v56" fill="none" stroke-width="3" />
    <rect x="48" y="95" width="24" height="9" rx="3" fill={INK} />
    <path d="M60 104v6M54 110h12l-3 9h-6z" fill="#ffc23d" stroke-width="3" />
  </g>
);
export default { def: shanghai, Stage, Art, order: 6 } satisfies GameModule<Shanghai>;
