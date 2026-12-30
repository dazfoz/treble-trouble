import type { GameModule, StageProps } from '../../engine/types';
import { SHORT, closed, mickey, type Mickey } from './logic';
import './mickey.css';

const INK = '#2b1038', CREAM = '#fff4dc';
const short = (n: string, k: number) => n.length > k ? n.slice(0, k - 1) + '…' : n;

/** An ordinary little field mouse, side on, facing right. Sits in a 0 0 90 60 box. */
function Mouse({ sw = 4 }: { sw?: number }) {
  return (
    <g stroke={INK} stroke-width={sw} stroke-linejoin="round" stroke-linecap="round">
      <path d="M18 44C2 46-2 30 8 26" fill="none" stroke="#ff8fc0" stroke-width={sw + 1} />
      <path d="M14 50c-4-22 12-36 34-34 16 1 30 12 40 28 2 3 0 6-4 6z" fill={CREAM} />
      <ellipse cx="50" cy="15" rx="10" ry="12" fill="#ff8fc0" transform="rotate(-14 50 15)" />
      <circle cx="68" cy="33" r="3.200" fill={INK} stroke="none" />
      <circle cx="88" cy="46" r="3.600" fill="#ff8fc0" />
      <path d="M80 40l12-9M82 43l14-3" stroke-width={sw * .55} />
      <path d="M30 50v5M56 50v5" />
    </g>
  );
}

/** A slab of cheese as the scoreboard: twelve rows of targets, a column of three marks for each player. */
function Stage({ s, g, colours }: StageProps<Mickey>) {
  const n = g.n, L = 96, colW = (606 - L) / n, top = 104, rowH = 45, big = n <= 4;
  const r = Math.min(13, colW / 8), gap = Math.min(34, colW / 3.6), pad = n > 5 ? 3 : 5;
  const allShut = (i: number) => g.names.every((_, p) => s.marks[p][i] >= 3);
  return (
    <svg class="svgstage" viewBox="0 0 610 650">
      <rect x="4" y="46" width="602" height="602" rx="26" fill={INK} />
      <rect x="4" y="40" width="602" height="602" rx="26" fill="#ffc23d" stroke={INK} stroke-width="6" />
      <g class="mickey-col" style={{ transform: `translateX(${L + g.p * colW}px)` }}>
        <rect x="3" y="48" width={colW - 6} height="588" rx="18" fill={CREAM} stroke={INK} stroke-width="4" />
      </g>
      {[[36, 76, 14], [70, 66, 6]].map(([x, y, rr], i) => <ellipse key={i} cx={x} cy={y} rx={rr} ry={rr * .8} fill="#ff9e45" stroke={INK} stroke-width="4" />)}
      {SHORT.map((t, i) => {
        const y = top + i * rowH;
        return (
          <g key={t}>
            {i > 0 && <path d={`M14 ${y}H596`} stroke={INK} stroke-width="3" opacity={i === 9 ? .9 : .22} />}
            <text class={i > 8 ? 'f' : undefined} x={L - 12} y={y + rowH / 2} dy=".36em" text-anchor="end" font-size={i > 8 ? (i === 11 ? 28 : 36) : 38} fill={INK} opacity={allShut(i) ? .35 : 1}>{t}</text>
          </g>
        );
      })}
      {g.names.map((name, p) => {
        const cx = L + p * colW + colW / 2, on = p === g.p && !g.over;
        return (
          <g key={p}>
            <rect x={cx - colW / 2 + 8} y="54" width={colW - 16} height="44" rx="14" fill={colours[p]} stroke={INK} stroke-width="4" />
            <text class="f" x={cx} y="76" dy=".36em" text-anchor="middle" font-size={big ? 24 : n > 6 ? 15 : 18} fill={INK}>{short(name, big ? 9 : n > 6 ? 5 : 6)}</text>
            <text x={cx + colW / 2 - 12} y="76" dy=".36em" text-anchor="end" font-size="24" fill={INK} display={n <= 2 ? undefined : 'none'}>{closed(s, p)}/12</text>
            {s.marks[p].map((m, i) => {
              const y = top + i * rowH + rowH / 2, shut = m >= 3;
              return (
                <g key={i} transform={`translate(${cx} ${y})`}>
                  {shut && <rect key="s" class="mickey-pip" x={-gap - r - pad} y={-r - pad} width={gap * 2 + r * 2 + pad * 2} height={r * 2 + pad * 2} rx={r + pad} fill={colours[p]} stroke={INK} stroke-width="4" />}
                  {[0, 1, 2].map(k => k < m
                    ? <circle key={k + 'y'} class="mickey-pip" cx={(k - 1) * gap} r={shut ? r * .62 : r} fill={shut ? INK : colours[p]} stroke={INK} stroke-width={shut ? 0 : 4} />
                    : <circle key={k + 'n'} cx={(k - 1) * gap} r={r * .5} fill={INK} opacity={on ? .3 : .22} />)}
                </g>
              );
            })}
          </g>
        );
      })}
      <g class="mickey-mouse" style={{ transform: `translate(${L + g.p * colW + colW / 2 - 50}px, -19px)` }}>
        <g key={s.nib} class={s.nib ? 'mickey-nib' : undefined}><g transform="scale(1.15)"><Mouse /></g></g>
      </g>
    </svg>
  );
}
const Art = () => (
  <g stroke={INK} stroke-width="4" stroke-linejoin="round">
    <path d="M12 96 96 44l14 12v44z" fill={INK} />
    <path d="M8 90 92 38l14 12v40z" fill="#ff9e45" />
    <path d="M8 90 92 38l14 12z" fill="#ffc23d" />
    <path d="M8 90h98V50z" fill="#ffc23d" />
    <ellipse cx="80" cy="74" rx="9" ry="7" fill="#ff9e45" /><ellipse cx="52" cy="80" rx="6" ry="5" fill="#ff9e45" /><ellipse cx="94" cy="60" rx="4" ry="3.500" fill="#ff9e45" />
    <g transform="translate(6 2) scale(.72)"><Mouse sw={5.500} /></g>
  </g>
);
export default { def: mickey, Stage, Art, order: 17, ownRail: true } satisfies GameModule<Mickey>;
