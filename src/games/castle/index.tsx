import type { GameModule, StageProps } from '../../engine/types';
import { castle, type Castle } from './logic';
import './castle.css';

const INK = '#2b1038', CREAM = '#fff4dc';

function Stage({ s, g, colours }: StageProps<Castle>) {
  const n = g.n, col = Math.min(230, 612 / n), left = (620 - col * n) / 2, tw = Math.min(col - 14, 150);
  const GY = 498, TOPY = 86, bh = (GY - TOPY) / s.top, small = col < 100;
  return (
    <svg class="svgstage" viewBox="0 0 620 640">
      <path d={`M4 ${TOPY}H616`} stroke={INK} stroke-width="4" stroke-dasharray="3 11" stroke-linecap="round" />
      {g.names.map((name, p) => {
        const cx = left + col * p + col / 2, me = p === g.p && !g.over, h = s.h[p], done = h >= s.top, x0 = cx - tw / 2, ty = GY - h * bh;
        return (
          <g key={p}>
            {me && <rect x={cx - col / 2 + 3} y="6" width={col - 6} height="628" rx="18" fill={CREAM} stroke={INK} stroke-width="5" />}
            <g key={'h' + s.hit[p]} class={s.hit[p] ? 'cst-hit' : ''}>
              {Array.from({ length: h }, (_, i) => {
                const y = GY - (i + 1) * bh, odd = i % 2;
                return (
                  <g key={i} class={s.up[p] > s.hit[p] ? 'cst-b' : ''}>
                    <rect x={x0} y={y} width={tw} height={bh} fill={colours[p]} stroke={INK} stroke-width="4" />
                    <path d={odd ? `M${cx} ${y}v${bh}` : `M${x0 + tw / 4} ${y}v${bh}M${x0 + tw * 3 / 4} ${y}v${bh}`} stroke={INK} stroke-width="3" />
                  </g>
                );
              })}
              {h > 0 && <path key={h} class="cst-b" d={`M${x0 - 5} ${ty}v-14h${(tw + 10) / 5}v8h${(tw + 10) / 5}v-8h${(tw + 10) / 5}v8h${(tw + 10) / 5}v-8h${(tw + 10) / 5}v14z`} fill={colours[p]} stroke={INK} stroke-width="4" stroke-linejoin="round" />}
              {done && <g transform={`translate(${cx} ${ty - 14})`}><path d="M0 0v-46" stroke={INK} stroke-width="5" stroke-linecap="round" /><path class="cst-flag" d="M2 -46h34l-9 10 9 10h-34z" fill="#ffc23d" stroke={INK} stroke-width="4" stroke-linejoin="round" /></g>}
            </g>
            {!done && <text x={cx} y={ty - (h ? 26 : 14)} text-anchor="middle" font-size={small ? 36 : 50} fill={INK}>{h}</text>}
            {s.safe[p] && !done && <g transform={`translate(${cx + tw / 2 - 6} ${Math.min(GY - 34, ty + 6)})`}><path d="M-17 -18h34v16q0 18-17 26-17-8-17-26z" fill={CREAM} stroke={INK} stroke-width="4" stroke-linejoin="round" /><path d="M0 -18v42M-17 -4h34" stroke={INK} stroke-width="3" /></g>}
            <path d={`M${x0 - 9} ${GY}h${tw + 18}v${small ? 70 : 84}h-${tw + 18}z`} fill="#c9bfd0" stroke={INK} stroke-width="4" stroke-linejoin="round" />
            <path d={`M${cx - tw * .36} ${GY + (small ? 70 : 84)}v-${small ? 34 : 44}a${tw * .36} ${tw * .36} 0 0 1 ${tw * .72} 0v${small ? 34 : 44}z`} fill={INK} />
            <text x={cx} y={GY + (small ? 45 : 52)} dy=".36em" text-anchor="middle" font-size={small ? 36 : 50} fill={colours[p]}>{s.num[p]}</text>
            <text class="f" x={cx} y={GY + (small ? 96 : 114)} text-anchor="middle" font-size={small ? 16 : 24} fill={INK}>{name.length > (small ? 7 : 10) ? name.slice(0, small ? 6 : 9) + '…' : name}</text>
          </g>
        );
      })}
      <path d={`M4 ${GY}H616`} stroke={INK} stroke-width="5" stroke-linecap="round" />
    </svg>
  );
}
const Art = () => (
  <g stroke={INK} stroke-width="4" stroke-linejoin="round">
    <path d="M24 108V50h-6V30h12v8h10v-8h12v8h10v-8h12v20h-6v58z" fill="#62b6ff" />
    <path d="M38 108V86a10 10 0 0 1 20 0v22z" fill={INK} /><path d="M24 66h50M24 84h14M58 84h16M40 50v16M58 50v16M32 66v18M66 66v18" stroke-width="3" />
    <path d="M48 30V6" stroke-linecap="round" /><path d="M50 6h22l-6 7 6 7H50z" fill="#ffc23d" />
    <path d="M84 108V78h-4V64h9v6h7v-6h9v6h7v-6h4v44z" fill="#ff8fc0" /><path d="M84 92h28M98 78v14" stroke-width="3" />
    <circle cx="98" cy="38" r="11" fill="#2b1038" /><path d="M82 22l6 6M110 20l-5 7M98 12v8" stroke-linecap="round" stroke-width="3.500" />
    <path d="M6 108h110" stroke-linecap="round" stroke-width="5" />
  </g>
);
export default { def: castle, Stage, Art, order: 5, ownRail: true } satisfies GameModule<Castle>;
