import type { GameModule, StageProps } from '../../engine/types';
import { ninelives, startLives, type NineLives } from './logic';
import './ninelives.css';

const INK = '#2b1038', CREAM = '#fff4dc';
const short = (n: string, k: number) => n.length > k ? n.slice(0, k - 1) + '…' : n;

/** A sitting cat in a 200 x 210 box, feet on the bottom edge. Its number goes on its tummy. */
function Cat({ fill, dead, sw = 6, children }: { fill: string; dead?: boolean; sw?: number; children?: any }) {
  return (
    <g stroke={INK} stroke-width={sw} stroke-linejoin="round" stroke-linecap="round">
      <g class="ninelives-tail"><path d="M150 196q54 4 44-52-5-22-22-12" fill="none" stroke-width={sw + 18} /><path d="M150 196q54 4 44-52-5-22-22-12" fill="none" stroke={fill} stroke-width="14" /></g>
      <path d="M38 206c-12-52 14-96 62-96s74 44 62 96z" fill={fill} />
      <path d="M52 44 46 2l40 22zM148 44l6-42-40 22z" fill={fill} /><path d="M60 34 57 16l16 10zM140 34l3-18-16 10z" fill="#ff8fc0" stroke="none" />
      <ellipse cx="100" cy="68" rx="60" ry="50" fill={fill} />
      <ellipse cx="100" cy="156" rx="45" ry="43" fill={CREAM} />
      {dead
        ? <path d="M68 54l16 16M84 54 68 70M116 54l16 16M132 54l-16 16" stroke-width={sw * .8} />
        : <><ellipse cx="76" cy="62" rx="7" ry="10" fill={INK} stroke="none" /><ellipse cx="124" cy="62" rx="7" ry="10" fill={INK} stroke="none" /></>}
      <path d="M94 78h12l-6 7z" fill="#ff8fc0" stroke-width={sw * .6} />
      <path d={dead ? 'M88 98q12-10 24 0' : 'M86 90q7 8 14 0 7 8 14 0'} fill="none" stroke-width={sw * .7} />
      <path d="M50 76 22 70M50 86l-28 6M150 76l28-6M150 86l28 6" stroke-width={sw * .5} />
      <ellipse cx="70" cy="203" rx="20" ry="9" fill={CREAM} /><ellipse cx="130" cy="203" rx="20" ry="9" fill={CREAM} />
      {children}
    </g>
  );
}

/** Cats on a wall under the moon. The cat whose turn it is sits in front of the moon. */
function Stage({ s, g, colours }: StageProps<NineLives>) {
  const n = g.n, cols = n <= 2 ? n : n <= 4 ? 2 : n <= 6 ? 3 : 4, rows = Math.ceil(n / cols);
  const cw = 610 / cols, ch = 650 / rows, k = Math.min(cw / 244, ch / 318), max = startLives(g);
  const cell = (p: number): [number, number] => {
    const row = Math.floor(p / cols), inRow = Math.min(cols, n - row * cols);
    return [cw * (p % cols) + cw / 2 + (cols - inRow) * cw / 2, ch * row + ch / 2];
  };
  const [mx, my] = cell(g.p);
  const lr = max > 5 ? 8 : 12, lgap = max > 5 ? 21 : max > 3 ? 32 : 40;
  return (
    <svg class="svgstage" viewBox="0 0 610 650">
      <g class="ninelives-moon" style={{ transform: `translate(${mx - 12 * k}px, ${my - 62 * k}px)` }}>
        <circle r={128 * k} fill={INK} opacity=".25" transform={`translate(0 ${7 * k})`} />
        <circle r={128 * k} fill={CREAM} stroke={INK} stroke-width="6" />
        <circle cx={-74 * k} cy={-70 * k} r={14 * k} fill={INK} opacity=".1" /><circle cx={84 * k} cy={-30 * k} r={9 * k} fill={INK} opacity=".1" />
      </g>
      {g.names.map((name, p) => {
        const [x, y] = cell(p), on = p === g.p && !g.over, dead = g.out[p], home = s.at[p] > 20;
        return (
          <g key={p} transform={`translate(${x} ${y}) scale(${k}) translate(-112 -159)`} opacity={dead ? .6 : 1}>
            <g key={'o' + s.ouch[p]} class={'ninelives-cat' + (s.ouch[p] ? ' ninelives-ouch' : '')}>
              <g class={'ninelives-cat' + (on ? ' ninelives-on' : '')}>
                <Cat fill={colours[p]} dead={dead}>
                  <text key={s.at[p]} class="ninelives-num" x="100" y="158" dy=".36em" text-anchor="middle" stroke="none" font-size={home ? 30 : 60} fill={INK} style={{ letterSpacing: '-.03em' }}>{home ? 'Home' : s.at[p]}</text>
                </Cat>
              </g>
            </g>
            <rect x="-4" y="208" width="208" height="104" rx="14" fill={INK} />
            <path d="M-8 210h216" stroke={INK} stroke-width="12" stroke-linecap="round" /><path d="M-4 207h208" stroke={on ? '#ffc23d' : CREAM} stroke-width="5" stroke-linecap="round" />
            <text class="f" x="100" y="246" dy=".36em" text-anchor="middle" font-size="32" fill={on ? '#ffc23d' : CREAM}>{short(name, 9)}</text>
            {Array.from({ length: max }, (_, i) => (
              <g key={i + (i < s.lives[p] ? 'y' : 'n')} transform={`translate(${100 + (i - (max - 1) / 2) * lgap} 286)`}>
                {i < s.lives[p]
                  ? <path d="M0 11C-17 0-13-12-6-12q4 0 6 4 2-4 6-4c7 0 11 12-6 23z" fill="#ff6f59" stroke={CREAM} stroke-width="2.500" transform={`scale(${lr / 10})`} />
                  : <circle r={lr * .45} fill={CREAM} opacity=".3" />}
              </g>
            ))}
          </g>
        );
      })}
    </svg>
  );
}
const Art = () => (
  <g>
    <circle cx="84" cy="34" r="26" fill="#fff4dc" stroke={INK} stroke-width="4" />
    <g transform="translate(8 14) scale(.5)"><Cat fill="#ffc23d" sw={8}><text x="100" y="158" dy=".36em" text-anchor="middle" stroke="none" font-family="Shrikhand" font-size="64" fill={INK}>9</text></Cat></g>
    <path d="M2 116h116" stroke={INK} stroke-width="8" stroke-linecap="round" />
  </g>
);
export default { def: ninelives, Stage, Art, order: 20, ownRail: true } satisfies GameModule<NineLives>;
