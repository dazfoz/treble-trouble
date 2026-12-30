import type { G, GameModule, StageProps } from '../../engine/types';
import { bingo, has, lines, LINES, type Bingo } from './logic';
import './bingo.css';

const INK = '#2b1038', CREAM = '#fff4dc';
const BLOB = 'M0 -38q20-6 30 10t6 30q-8 22-30 20T-34 8q-8-22 6-36t28-10z';

/** One bingo card drawn in a w-wide square grid with a name tab on top. Origin is the card's top-left corner. */
function Card({ s, g, p, w, colour, big }: { s: Bingo; g: G; p: number; w: number; colour: string; big?: boolean }) {
  const tab = big ? 64 : Math.max(24, w * 0.2), pad = big ? 12 : 5, cell = (w - pad * 2) / 3, m = s.mark[p];
  const done = g.opts.win === 'full' ? [] : LINES.filter(l => l.every(i => m[i]));
  const need = big && !s.done[p] ? s.card[p].map((_, i) => !m[i] && has(m.map((v, j) => v || j === i), g)) : [];
  const at = (i: number): [number, number] => [pad + (i % 3 + 0.5) * cell, tab + pad + (Math.floor(i / 3) + 0.5) * cell];
  const name = g.names[p], max = big ? 13 : 9;
  return (
    <g>
      <rect y={big ? 8 : 5} width={w} height={tab + w} rx={big ? 26 : 13} fill={INK} />
      <rect width={w} height={tab + w} rx={big ? 26 : 13} fill={CREAM} stroke={INK} stroke-width={big ? 6 : 4} />
      <path d={`M0 ${tab}V${big ? 26 : 13}q0-${big ? 26 : 13} ${big ? 26 : 13}-${big ? 26 : 13}H${w - (big ? 26 : 13)}q${big ? 26 : 13} 0 ${big ? 26 : 13} ${big ? 26 : 13}V${tab}z`} fill={colour} stroke={INK} stroke-width={big ? 6 : 4} stroke-linejoin="round" />
      <text class="f" x={w / 2} y={tab / 2 + 1} dy=".35em" text-anchor="middle" font-size={big ? (name.length > 9 ? 34 : 42) : Math.min(21, tab * 0.62)} fill={INK}>{name.length > max ? name.slice(0, max - 1) + '…' : name}</text>
      {s.card[p].map((n, i) => {
        const [x, y] = at(i);
        return (
          <g key={i} transform={`translate(${x} ${y})`}>
            <rect x={-cell / 2 + (big ? 4 : 1.500)} y={-cell / 2 + (big ? 4 : 1.500)} width={cell - (big ? 8 : 3)} height={cell - (big ? 8 : 3)} rx={big ? 14 : 5} fill="none" stroke={INK} stroke-opacity=".28" stroke-width={big ? 4 : 2} />
            {need[i] && <rect class="bng-need" x={-cell / 2 + 4} y={-cell / 2 + 4} width={cell - 8} height={cell - 8} rx="14" fill="#ffc23d" stroke={INK} stroke-width="4" />}
            <g key={s.stamp[p][i]} class={s.stamp[p][i] ? (m[i] ? 'bng-dab' : 'bng-rub') : ''}>
              {m[i] && <path d={BLOB} transform={`scale(${cell / 92}) rotate(${(i * 67 + p * 31) % 360})`} fill={colour} stroke={INK} stroke-width={big ? 5 : 7} stroke-linejoin="round" />}
              <text dy=".36em" text-anchor="middle" font-size={cell * (big ? 0.5 : 0.52)} fill={INK} style={{ fontStretch: '80%', letterSpacing: '-.03em' }}>{n}</text>
            </g>
          </g>
        );
      })}
      {done.map((l, k) => {
        const [x1, y1] = at(l[0]), [x2, y2] = at(l[2]), dx = (x2 - x1) * 0.14, dy = (y2 - y1) * 0.14;
        return <g key={k}><path d={`M${x1 - dx} ${y1 - dy}L${x2 + dx} ${y2 + dy}`} stroke={INK} stroke-width={big ? 13 : 6} stroke-linecap="round" /><path d={`M${x1 - dx} ${y1 - dy}L${x2 + dx} ${y2 + dy}`} stroke={CREAM} stroke-width={big ? 5 : 2} stroke-linecap="round" /></g>;
      })}
      {s.done[p] && (
        <g transform={`translate(${w / 2} ${tab + w / 2}) rotate(-14)`}>
          <g class="bng-stamp">
            <rect x={-w * 0.43} y={-w * 0.15} width={w * 0.86} height={w * 0.3} rx={w * 0.06} fill="#ff6f59" stroke={INK} stroke-width={big ? 6 : 3} />
            <text class="f" dy=".35em" text-anchor="middle" font-size={w * 0.2} fill={INK}>Bingo!</text>
          </g>
        </g>
      )}
    </g>
  );
}

/** The thrower's card, big, with everyone else's cards small beside it. */
function Stage({ s, g, colours }: StageProps<Bingo>) {
  const me = g.p, rest = g.names.map((_, p) => p).filter(p => p !== me), k = rest.length;
  const cols = k > 3 ? 2 : 1, rows = Math.ceil(k / cols) || 1;
  const bigW = !k ? 430 : k === 1 ? 400 : k > 3 ? 344 : 372, sideW = 610 - bigW - 14;
  const w = k ? Math.min((sideW - (cols - 1) * 10) / cols, (636 - (rows - 1) * 12) / rows / 1.22) : 0, cardH = w * 1.2 + 5;
  const gapY = rows > 1 ? Math.min(26, (640 - rows * cardH) / (rows - 1)) : 0, y0 = (650 - rows * cardH - (rows - 1) * gapY) / 2;
  const x0 = bigW + 14 + (sideW - cols * w - (cols - 1) * 10) / 2;
  const ln = lines(s.mark[me]), dabs = s.mark[me].filter(Boolean).length;
  const goal = g.opts.win === 'full' ? 'Full house wins' : g.opts.win === 'two' ? 'Two lines win' : 'One line wins';
  return (
    <svg class="svgstage" viewBox="0 0 610 650">
      <g transform={`translate(${k ? 3 : 90} 44)`} key={me}><g class="bng-stamp" style={{ animationDuration: '.3s' }}><Card s={s} g={g} p={me} w={bigW} colour={colours[me]} big /></g></g>
      <g transform={`translate(${(k ? 3 : 90) + bigW / 2} 20)`}>
        <text class="f" dy=".35em" text-anchor="middle" font-size="27" fill={INK} stroke={CREAM} stroke-width="7" paint-order="stroke" stroke-linejoin="round">{goal}</text>
      </g>
      <g transform={`translate(${(k ? 3 : 90) + bigW / 2} ${Math.min(600, 44 + 64 + bigW + 62)})`}>
        <rect x={-bigW / 2 + 6} y="-28" width={bigW - 12} height="62" rx="20" fill={INK} transform="translate(0 6)" />
        <rect x={-bigW / 2 + 6} y="-28" width={bigW - 12} height="62" rx="20" fill="#ffc23d" stroke={INK} stroke-width="5" />
        <text y="4" dy=".35em" text-anchor="middle" font-size="30" fill={INK} key={dabs}>{dabs} dabbed{g.opts.win === 'full' ? `, ${9 - dabs} to go` : `, ${ln} ${ln === 1 ? 'line' : 'lines'}`}</text>
      </g>
      {rest.map((p, i) => (
        <g key={p} class="bng-card" style={{ transform: `translate(${x0 + (i % cols) * (w + 10)}px, ${y0 + Math.floor(i / cols) * (cardH + gapY)}px)` }}>
          <Card s={s} g={g} p={p} w={w} colour={colours[p]} />
        </g>
      ))}
    </svg>
  );
}

const Art = () => (
  <g stroke={INK} stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
    <g transform="rotate(-7 52 62)">
      <rect x="10" y="20" width="84" height="84" rx="10" fill="#fff4dc" />
      <path d="M38 20v84M66 20v84M10 48h84M10 76h84" stroke-width="3" />
      <circle cx="24" cy="34" r="9.500" fill="#35c9a5" /><circle cx="52" cy="62" r="9.500" fill="#35c9a5" /><circle cx="80" cy="90" r="9.500" fill="#35c9a5" /><circle cx="80" cy="34" r="9.500" fill="#ffc23d" /><circle cx="24" cy="62" r="9.500" fill="#ffc23d" />
    </g>
    <g transform="rotate(32 92 40)"><rect x="80" y="8" width="24" height="44" rx="8" fill="#62b6ff" /><path d="M84 52h16l-3 12H87z" fill="#35c9a5" /><path d="M80 22h24" stroke-width="3" /></g>
  </g>
);
export default { def: bingo, Stage, Art, order: 12, ownRail: true } satisfies GameModule<Bingo>;
