import type { GameModule, StageProps } from '../../engine/types';
import { HI, LO, timebomb, type Bomb } from './logic';
import './timebomb.css';

const INK = '#2b1038', CREAM = '#fff4dc';
const Mini = ({ on }: { on: boolean }) => (
  <g stroke={INK} stroke-width="3" opacity={on ? 1 : .28}><path d="M4 -9q3-7 9-5" fill="none" stroke-linecap="round" /><circle r="9" fill={on ? INK : 'none'} />{on && <circle cx="-3" cy="-3" r="2.500" fill={CREAM} stroke="none" />}</g>
);

function Stage({ s, g, colours }: StageProps<Bomb>) {
  const n = g.n, two = n > 4, per = two ? Math.ceil(n / 2) : n, cw = Math.min(200, 612 / per), ch = two ? 78 : 132;
  const hot = Math.min(1, s.heat / HI), BX = 30, BW = 560, px = BX + Math.min(1, s.heat / HI) * BW, danger = s.heat >= LO;
  const cy = two ? 372 : 366;
  return (
    <svg class="svgstage" viewBox="0 0 620 640">
      {g.names.map((name, p) => {
        const row = two ? Math.floor(p / per) : 0, i = two ? p % per : p, inRow = two ? (row ? n - per : per) : n;
        const x = (620 - cw * inRow) / 2 + i * cw, y = 4 + row * (ch + 6), me = p === g.p && !g.over, out = g.out[p];
        return (
          <g key={p} opacity={out ? .5 : 1}>
            <rect x={x + 4} y={y} width={cw - 8} height={ch} rx="16" fill={colours[p]} stroke={INK} stroke-width={me ? 7 : 4} />
            {me && <rect x={x + 11} y={y + 7} width={cw - 22} height={ch - 14} rx="10" fill="none" stroke={CREAM} stroke-width="5" />}
            <text class="f" x={x + cw / 2} y={y + (two ? 31 : 44)} text-anchor="middle" font-size={two ? 21 : cw < 160 ? 25 : 30} fill={INK}>{name.length > 9 ? name.slice(0, 8) + '…' : name}</text>
            <g transform={`translate(${x + cw / 2} ${y + (two ? 55 : 92)}) scale(${two ? 1.15 : 1.5})`}>
              {out ? <text class="f" y="7" text-anchor="middle" font-size="19" fill={INK}>Out</text>
                : Array.from({ length: s.start }, (_, k) => <g key={k} transform={`translate(${(k - (s.start - 1) / 2) * (s.start > 3 ? 20 : 26)} 0)`}><Mini on={k < s.lives[p]} /></g>)}
            </g>
          </g>
        );
      })}
      <g key={'n' + s.bomb} class={s.bomb > 1 ? 'tb-new' : ''}>
        <g class="tb-bomb" style={{ '--t': `${(1.1 - hot * .95).toFixed(2)}s`, '--a': (0.6 + hot * 3.4).toFixed(1) }}>
          <path d={`M362 ${cy - 128}q14-50 62-36`} fill="none" stroke={INK} stroke-width="13" stroke-linecap="round" /><path d={`M362 ${cy - 128}q14-50 62-36`} fill="none" stroke="#c9bfd0" stroke-width="5" stroke-linecap="round" stroke-dasharray="7 7" />
          <g transform={`translate(428 ${cy - 166})`}><path class="tb-spark" d="M0 -26 7 -8 26 -10 12 3 22 20 3 12 -8 27 -9 8 -27 4 -11 -6 -15 -24z" fill="#ffc23d" stroke={INK} stroke-width="4" stroke-linejoin="round" /></g>
          <rect x="322" y={cy - 150} width="56" height="40" rx="8" fill="#6b5a86" stroke={INK} stroke-width="6" transform={`rotate(14 350 ${cy - 130})`} />
          <circle cx="310" cy={cy} r="132" fill={INK} />
          <path d={`M226 ${cy - 54}a100 100 0 0 1 52-46`} fill="none" stroke="#6b5a86" stroke-width="13" stroke-linecap="round" />
          <text x="310" y={cy + 4} dy=".36em" text-anchor="middle" font-size={s.heat > 99 ? 124 : 150} fill={danger ? '#ff6f59' : CREAM} key={s.heat} style={{ animation: 'bump .3s', transformOrigin: `310px ${cy}px` }}>{s.heat}</text>
        </g>
      </g>
      {s.ice && <g key={'i' + s.bomb} transform={`translate(520 ${cy + 60})`}><g class="tb-ice">
        <path d="M-40 -24 -6 -40 40 -26 40 22 2 40 -40 24z" fill="#62b6ff" stroke={INK} stroke-width="5" stroke-linejoin="round" /><path d="M-40 -24 2 -8 40 -26M2 -8v48" fill="none" stroke={INK} stroke-width="4" stroke-linejoin="round" /><path d="M-28 -6v18M-18 -2v10" stroke={CREAM} stroke-width="5" stroke-linecap="round" />
        <text x="0" y="66" text-anchor="middle" font-size="19" fill={INK}>Bull cools it</text>
      </g></g>}
      <g>
        <rect x={BX - 6} y="548" width={BW + 12} height="42" rx="21" fill={INK} />
        <rect x={BX} y="554" width={LO / HI * BW} height="30" rx="15" fill="#35c9a5" /><rect x={BX + LO / HI * BW + 4} y="554" width={BW - LO / HI * BW - 4} height="30" rx="15" fill="#ff6f59" />
        <text x={BX + LO / HI * BW / 2} y="576" text-anchor="middle" font-size="19" fill={INK}>Safe</text>
        <text x={BX + LO / HI * BW + (BW - LO / HI * BW) / 2} y="576" text-anchor="middle" font-size="19" fill={INK}>It blows somewhere in here</text>
        <text x={BX} y="620" font-size="21" fill={INK}>0</text><text x={BX + LO / HI * BW} y="620" text-anchor="middle" font-size="21" fill={INK}>{LO}</text><text x={BX + BW} y="620" text-anchor="end" font-size="21" fill={INK}>{HI}</text>
        <g class="tb-ptr" style={{ transform: `translateX(${px}px)` }}><path d="M0 556-15 530h30z" fill="#ffc23d" stroke={INK} stroke-width="5" stroke-linejoin="round" /><path d="M0 556v28" stroke={INK} stroke-width="5" stroke-linecap="round" /></g>
      </g>
      {s.blew > 0 && <g key={'x' + s.blew} class="tb-boom">
        <path d={`M310 ${cy - 190}l44 92 96-52-30 104 106 30-98 50 46 98-104-30-34 104-48-98-98 50 34-104-104-36 98-46-48-98 100 34z`} fill="#ff6f59" stroke={INK} stroke-width="7" stroke-linejoin="round" />
        <path d={`M310 ${cy - 110}l26 52 58-28-20 60 62 20-58 28 24 56-60-18-22 60-28-58-56 28 20-60-60-24 58-26-26-56 58 20z`} fill="#ffc23d" stroke={INK} stroke-width="5" stroke-linejoin="round" />
      </g>}
    </svg>
  );
}
const Art = () => (
  <g stroke={INK} stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
    <path d="M72 34q4-22 26-18" fill="none" stroke-width="7" /><path d="M0 -14 4 -4 14 -6 7 2 12 11 2 7 -4 15 -5 4 -15 2 -6 -3 -8 -13z" transform="translate(101 14)" fill="#ffc23d" stroke-width="3" />
    <rect x="58" y="24" width="24" height="18" rx="4" fill="#6b5a86" transform="rotate(14 70 33)" />
    <circle cx="58" cy="72" r="42" fill={INK} /><path d="M30 56a32 32 0 0 1 18-16" fill="none" stroke="#6b5a86" stroke-width="6" />
    <circle cx="58" cy="76" r="24" fill="#fff4dc" /><path d="M58 76V60M58 76l11 7" stroke-width="5" /><path d="M58 54v4M80 76h-4M58 98v-4M36 76h4" stroke-width="3" />
  </g>
);
export default { def: timebomb, Stage, Art, order: 6, ownRail: true } satisfies GameModule<Bomb>;
