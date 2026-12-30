import type { GameModule, StageProps } from '../../engine/types';
import { isFinal, moles, type Moles } from './logic';
import './moles.css';

const INK = '#2b1038', CREAM = '#fff4dc', FUR = ['#b9753f', '#ffc23d', '#8d5aa8'];
const CW = 118, CH = 105;

/** One mole, drawn around its own hole: (0,0) is the middle of the hole's mouth. */
function Mole({ k, dizzy }: { k: number; dizzy?: boolean }) {
  return (
    <g stroke={INK} stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
      <path d="M-30 40V-28a30 30 0 0 1 60 0V40z" fill={FUR[k]} />
      {k === 2 && <path d="M-30 -40h60v17h-60z" fill={INK} />}
      {dizzy
        ? <path d="M-17 -37l9 9m0-9-9 9M8 -37l9 9m0-9-9 9" stroke={k === 2 ? CREAM : INK} stroke-width="4" fill="none" />
        : <g stroke="none" fill={k === 2 ? CREAM : INK}><circle cx="-12" cy="-32" r={k === 2 ? 6 : 5} /><circle cx="12" cy="-32" r={k === 2 ? 6 : 5} />{k === 2 && <g fill={INK}><circle cx="-11" cy="-32" r="2.500" /><circle cx="13" cy="-32" r="2.500" /></g>}</g>}
      <ellipse cy="-13" rx="14" ry="10" fill={CREAM} /><ellipse cy="-18" rx="6" ry="4" fill="#ff8fc0" stroke-width="3" />
      {!dizzy && <path d="M-5 -4v8h10v-8" fill="#fff" stroke-width="3" />}
      {k === 1 && <path d="M-44 -44l5 9 9 5-9 5-5 9-5-9-9-5 9-5zM40 -58l3 6 6 3-6 3-3 6-3-6-6-3 6-3z" fill="#fff" stroke-width="3" />}
    </g>
  );
}

/** A garden of 20 numbered holes, like the arcade cabinet. Moles come up where they are and go down dizzy when they're bonked. */
function Stage({ s, g }: StageProps<Moles>) {
  const fin = isFinal(s, g), live = !g.awaiting && !g.over;
  const last = s.bonk[s.bonk.length - 1];
  return (
    <svg class="svgstage" viewBox="0 0 610 510">
      <rect x="4" y="9" width="602" height="497" rx="34" fill={INK} />
      <rect x="4" y="3" width="602" height="497" rx="34" fill="#b5dd4c" stroke={INK} stroke-width="6" />
      <path d="M30 60q8-12 16 0M560 150q8-12 16 0M290 262q8-12 16 0M50 370q8-12 16 0M440 478q8-12 16 0M170 160q8-12 16 0M410 55q8-12 16 0" fill="none" stroke={INK} stroke-opacity=".3" stroke-width="4" stroke-linecap="round" />
      <g transform="translate(18 14)">
        <rect width={fin ? 368 : 196} height="40" rx="13" fill={fin ? '#ffc23d' : CREAM} stroke={INK} stroke-width="4" />
        <text class="f" x="14" y="21" dy=".35em" font-size="24" fill={INK}>{fin ? 'Gold rush! Double points' : `Round ${Math.min(g.round, s.rounds)} of ${s.rounds}`}</text>
      </g>
      <g transform="translate(592 14)">
        <rect x="-170" width="170" height="40" rx="13" fill={INK} />
        <text x="-85" y="21" dy=".35em" text-anchor="middle" font-size="23" fill={CREAM}>This turn: <tspan fill="#ffc23d" key={s.turn}>{s.turn}</tspan></text>
      </g>
      {Array.from({ length: 20 }, (_, i) => {
        const n = i + 1, x = 10 + (i % 5) * CW + CW / 2, y = 138 + Math.floor(i / 5) * CH;
        const m = live || g.awaiting ? s.up.find(q => q.n === n) : undefined, b = s.bonk.find(q => q.n === n);
        return (
          <g key={n} transform={`translate(${x} ${y})`}>
            <ellipse rx="45" ry="15" fill={INK} />
            <clipPath id={'moles-c' + n}><path d="M-60 -90H60V0A45 15 0 0 1-45 0z" /><ellipse rx="45" ry="15" /></clipPath>
            <g clip-path={`url(#moles-c${n})`}>
              {m && <g key={'u' + g.round + g.p + m.k} class="moles-up" style={{ animationDelay: (i % 5) * 40 + 'ms' }}><g class="moles-idle" style={{ animationDelay: -(i * 370) % 1300 + 'ms' }}><g transform="translate(0 -12)"><Mole k={m.k} /></g></g></g>}
              {b && <g key={'b' + s.bonk.length} class={b === last ? 'moles-bonk' : ''} style={b === last ? undefined : { transform: 'translateY(50px)' }}><g transform="translate(0 -12)"><Mole k={b.k} dizzy /></g></g>}
            </g>
            <path d="M-45 0A45 15 0 0 0 45 0" fill="none" stroke={INK} stroke-width="5" />
            <path d="M-52 5q-6 14 10 16h84q16-2 10-16-8 12-52 12T-52 5z" fill="#c98a4b" stroke={INK} stroke-width="4" stroke-linejoin="round" />
            <g transform="translate(0 25)">
              <rect x={m ? -27 : -20} y={m ? -17 : -13} width={m ? 54 : 40} height={m ? 34 : 26} rx="9" fill={m ? '#ffc23d' : CREAM} stroke={INK} stroke-width="4" />
              <text dy=".36em" text-anchor="middle" font-size={m ? 28 : 20} fill={INK} fill-opacity={m ? 1 : 0.75}>{n}</text>
            </g>
            {b && (
              <g transform="translate(26 -40)" key={'s' + b.pts}>
                <g class="moles-star">
                  <path d="M0 -30 8 -11 28 -14 15 2 26 19 7 15 0 32-7 15-26 19-15 2-28 -14-8 -11z" fill={b.k === 1 ? '#ffc23d' : b.k === 2 ? '#b794ff' : CREAM} stroke={INK} stroke-width="4" stroke-linejoin="round" />
                  <text dy=".36em" y="2" text-anchor="middle" font-size="24" fill={INK}>+{b.pts}</text>
                </g>
              </g>
            )}
            {b && b === last && live && (
              <g transform="translate(-34 -46)" key={'m' + s.bonk.length}>
                <g class="moles-mallet">
                  <path d="M-8 6-46 44" stroke={INK} stroke-width="12" stroke-linecap="round" /><path d="M-8 6-46 44" stroke="#ffc23d" stroke-width="5" stroke-linecap="round" />
                  <rect x="-22" y="-22" width="50" height="32" rx="8" fill="#ff6f59" stroke={INK} stroke-width="4" transform="rotate(45)" />
                </g>
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
}

const Art = () => (
  <g stroke={INK} stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
    <ellipse cx="54" cy="92" rx="44" ry="13" fill={INK} />
    <path d="M24 92V62a30 30 0 0 1 60 0v30q-30 10-60 0z" fill="#b9753f" />
    <path d="M24 78q-12 4-9 16M84 78q12 4 9 16" fill="none" stroke-width="6" />
    <circle cx="43" cy="56" r="4.500" fill={INK} stroke="none" /><circle cx="65" cy="56" r="4.500" fill={INK} stroke="none" />
    <ellipse cx="54" cy="73" rx="13" ry="9" fill="#fff4dc" /><ellipse cx="54" cy="68" rx="5.500" ry="3.500" fill="#ff8fc0" stroke-width="3" /><path d="M50 81v7h8v-7" fill="#fff" stroke-width="3" />
    <path d="M8 96q-4 12 12 14h70q16-2 10-14-8 10-46 10T8 96z" fill="#c98a4b" />
    <g transform="rotate(18 88 30)"><path d="M92 34 112 70" stroke-width="10" /><path d="M92 34 112 70" stroke="#ffc23d" stroke-width="4" /><rect x="62" y="8" width="52" height="30" rx="8" fill="#ff6f59" /></g>
    <path d="M38 30l4-10M52 26V14M24 38l-8-7" stroke-width="3.500" />
  </g>
);
export default { def: moles, Stage, Art, order: 8 } satisfies GameModule<Moles>;
