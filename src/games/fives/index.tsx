import type { GameModule, StageProps } from '../../engine/types';
import { label } from '../../engine/hits';
import { GOAL, fives, fixers, sum, type Fives } from './logic';
import './fives.css';

const INK = '#2b1038', CREAM = '#fff4dc';

/** A big open hand: four fingers and a thumb, with something written on the palm. */
function Hand({ fill, children, sw = 6 }: { fill: string; children?: any; sw?: number }) {
  return (
    <g stroke={INK} stroke-width={sw} stroke-linejoin="round">
      {[[-62, -96, 78], [-22, -122, 104], [18, -116, 98], [58, -88, 72]].map(([x, y, h], i) => <rect key={i} x={x - 17} y={y} width="34" height={h + 40} rx="17" fill={fill} />)}
      <path d="M-84 6c-30-22-52-36-64-24s8 34 30 52l36 30z" fill={fill} />
      <rect x="-84" y="-30" width="164" height="150" rx="44" fill={fill} />
      <path d="M-50 -24v-16M-10 -24v-22M30 -24v-20" stroke-width="4" stroke-linecap="round" opacity=".35" />
      {children}
    </g>
  );
}

function Stage({ s, g, colours }: StageProps<Fives>) {
  const p = g.p, d = g.darts, t = sum(g), done = g.awaiting || g.over;
  const missed = d.some(h => !h.m), ok = d.length === 3 && !missed && t % 5 === 0;
  const got = s.last[p].startsWith('+') && done ? s.last[p] : '';
  const fix = [...new Set(fixers(s, g).filter(h => h.m === 1 && h.n <= 20).map(h => h.n))];
  const note = done ? (got ? `${t} ÷ 5 = ${t / 5}` : s.last[p] || 'No score') : d.length === 0 ? 'Three darts. All must score' : d.length === 1 ? 'Keep it on the board' : fix.length ? `Last dart: ${fix.join(', ')}` : 'No single fits. Try a double';
  const rowH = Math.min(62, 178 / g.n), y0 = 507 - rowH * g.n - (178 - rowH * g.n) / 3;
  const X0 = 14, X1 = 540;
  return (
    <svg class="svgstage" viewBox="0 0 610 507">
      <rect x="4" y="10" width="602" height="284" rx="28" fill={INK} />
      <rect x="4" y="3" width="602" height="284" rx="28" fill={CREAM} stroke={INK} stroke-width="6" />
      {[0, 1, 2].map(i => {
        const h = d[i], x = 24 + i * 124;
        return (
          <g key={i} transform={`translate(${x} 22)`}>
            <rect width="96" height="58" rx="16" fill={h ? (h.m ? '#ffc23d' : '#ff6f59') : 'none'} stroke={INK} stroke-width="4" stroke-dasharray={h ? undefined : '8 7'} />
            {h && <text x="48" y="30" dy=".36em" text-anchor="middle" font-size="34" fill={INK}>{label(h)}</text>}
            {i < 2 && <text x="110" y="29" dy=".36em" text-anchor="middle" font-size="34" fill={INK}>+</text>}
          </g>
        );
      })}
      <text key={t + ':' + d.length} class="fives-sum" x="22" y="204" font-size="150" fill={missed ? '#c93a2c' : INK} style={{ letterSpacing: '-.04em' }}>{t}</text>
      <text class="f" x={t > 99 ? 292 : t > 9 ? 208 : 122} y="202" font-size="52" fill={INK} opacity=".55">÷ 5</text>
      <text x="24" y="262" font-size="30" fill={INK}>{note}</text>
      <g transform="translate(520 158) scale(.84)">
        <g key={done ? 'r' + s.turns[p] + got : 'w'} class={'fives-hand' + (done ? (got ? ' fives-yes' : ' fives-no') : '')}>
          <Hand fill={done ? (got ? '#35c9a5' : '#ff6f59') : ok ? '#35c9a5' : '#ffc23d'}>
            <text x="-2" y="48" dy=".36em" text-anchor="middle" stroke="none" font-size={done && got.length > 2 ? 78 : 92} fill={INK} style={{ letterSpacing: '-.04em' }}>{done ? (got || '0') : '?'}</text>
          </Hand>
        </g>
      </g>
      {g.names.map((_, q) => {
        const y = y0 + q * rowH, h = Math.max(14, rowH - 8), w = X1 - X0, on = q === p;
        return (
          <g key={q} transform={`translate(0 ${y})`}>
            <rect x={X0} y="0" width={w} height={h} rx={h / 2} fill={INK} opacity=".28" />
            <clipPath id={'fives-c' + q}><rect x={X0} y="0" width={w} height={h} rx={h / 2} /></clipPath>
            <g clip-path={`url(#fives-c${q})`}>
              <rect class="fives-bar" x={X0 - w} y="0" width={w} height={h} fill={colours[q]} style={{ transform: `translateX(${w * Math.min(1, s.pts[q] / GOAL)}px)` }} />
            </g>
            <rect x={X0} y="0" width={w} height={h} rx={h / 2} fill="none" stroke={on ? CREAM : INK} stroke-width={on ? 0 : 4} />
            <rect x={X0} y="0" width={w} height={h} rx={h / 2} fill="none" stroke={INK} stroke-width="4" />
            {on && <path d={`M${X0 - 12} ${h / 2 - 9}l11 9-11 9z`} fill={INK} />}
            <text x={X1 + 12} y={h / 2} dy=".36em" font-size={Math.min(34, h + 4)} fill={INK}>{s.pts[q]}</text>
          </g>
        );
      })}
      <path d={`M${X1} ${y0 - 6}V${y0 + rowH * g.n - 4}`} stroke={INK} stroke-width="5" stroke-dasharray="7 6" />
      <text class="f" x={X1 + 10} y={y0 - 6} font-size="24" fill={INK}>{GOAL}</text>
    </svg>
  );
}
const Art = () => (
  <g transform="translate(62 62) scale(.47) rotate(-8)">
    <g transform="translate(9 9)"><Hand fill={INK} sw={9} /></g>
    <Hand fill="#fff4dc" sw={9}><text x="-2" y="48" dy=".36em" text-anchor="middle" stroke="none" font-family="Shrikhand" font-size="118" fill="#ff6f59">5</text></Hand>
  </g>
);
export default { def: fives, Stage, Art, order: 16 } satisfies GameModule<Fives>;
