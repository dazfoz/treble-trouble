import type { GameModule, StageProps } from '../../engine/types';
import { demolition, type Demo } from './logic';
import './demolition.css';

const INK = '#2b1038', CREAM = '#fff4dc';

function Stage({ s, g, colours }: StageProps<Demo>) {
  const n = g.n, col = Math.min(190, 584 / n), left = 34 + (584 - col * n) / 2, bw = Math.min(col - 16, 124), small = col < 100;
  const GY = 566, FULL = 372, floors = Math.ceil(s.start / 10), fh = FULL / floors, wins = small ? 2 : 3, JY = 34;
  const cxOf = (p: number) => left + col * p + col / 2, topOf = (p: number) => GY - s.left[p] / 10 * fh;
  const me = g.p, mx = cxOf(me), nfOf = (l: number) => small ? (l > 99 ? 34 : 42) : col < 140 ? 56 : 76;
  const len = Math.max(30, topOf(me) - 16 - nfOf(s.left[me]) * .78 - 50 - JY), swing = Math.atan(Math.min(26, col * .3) / len) * 180 / Math.PI;
  return (
    <svg class="svgstage" viewBox="0 0 620 640">
      <path d={`M0 ${GY}V470h38v-46h44v70h30v-110h52v96h34v-52l26-22 26 22v74h40V396h48v60h36v-88h44v120h34v-64h46v54h34V${GY}z`} fill={INK} opacity=".16" />
      <g stroke={INK} stroke-linecap="round" stroke-linejoin="round">
        <path d={`M14 ${GY}V${JY - 22}M30 ${GY}V${JY}`} stroke-width="6" />
        <path d={Array.from({ length: 13 }, (_, i) => `M14 ${GY - i * 44}l16-22-16-22`).join('')} fill="none" stroke-width="3.500" />
        <path d={`M6 ${JY}H612M30 ${JY - 22}H520L612 ${JY}`} fill="none" stroke-width="6" />
        <path d={Array.from({ length: 12 }, (_, i) => `M${40 + i * 40} ${JY}l20-22 20 22`).join('')} fill="none" stroke-width="3.500" />
        <rect x="2" y={JY + 6} width="40" height="34" rx="6" fill="#ffc23d" stroke-width="5" />
      </g>
      {g.names.map((name, p) => {
        const cx = cxOf(p), on = p === me && !g.over, l = s.left[p], x0 = cx - bw / 2, h = l / 10 * fh, ty = GY - h, down = l === 0, gone = (s.start - l) / s.start;
        const last = Math.max(s.hit[p], s.oops[p], s.added[p]), cls = !last ? '' : last === s.oops[p] ? 'dmo-oops' : last === s.added[p] ? 'dmo-up' : 'dmo-hit';
        const chunks = Math.min(7, Math.floor(gone * 8)), mk = Math.min(1, bw / 120);
        return (
          <g key={p}>
            <rect x={x0} y={GY - FULL} width={bw} height={FULL} rx="3" fill={colours[p]} fill-opacity=".14" stroke={INK} stroke-width="3" stroke-dasharray="3 9" stroke-linecap="round" opacity=".75" />
            <g key={last} class={cls}>
              {h > 0 && <rect x={x0} y={ty} width={bw} height={h} fill={colours[p]} stroke={INK} stroke-width="5" stroke-linejoin="round" />}
              {Array.from({ length: Math.floor(l / 10) }, (_, f) => Array.from({ length: wins }, (_, w) => {
                const ww = bw / (wins * 2 + 1);
                return <rect key={f + ':' + w} x={x0 + ww * (1 + w * 2)} y={GY - (f + 1) * fh + fh * .24} width={ww} height={fh * .52} fill={(f * 3 + w * 5 + p) % 4 ? INK : CREAM} />;
              }))}
              {h > 0 && <path d={l < s.start ? `M${x0 - 4} ${ty}l${bw * .2} -7 ${bw * .16} 8 ${bw * .2} -9 ${bw * .18} 9 ${bw * .26 + 8} -3` : `M${x0 - 5} ${ty}h${bw + 10}`} fill="none" stroke={INK} stroke-width="8" stroke-linecap="round" stroke-linejoin="round" />}
            </g>
            {gone > 0 && <path d={`M${x0 - 12} ${GY}q${(bw + 24) * .25} -${(12 + gone * 56) * mk} ${(bw + 24) * .5} -${(8 + gone * 40) * mk}t${(bw + 24) * .5} ${(8 + gone * 40) * mk}z`} fill="#c9bfd0" stroke={INK} stroke-width="4" stroke-linejoin="round" />}
            {Array.from({ length: chunks }, (_, i) => {
              const u = ((i * 37 + p * 17) % 100) / 100, x = x0 - 8 + u * (bw + 4), y = GY - 5 - ((i * 53) % 100) / 100 * gone * 30 * mk, w = small ? 10 : 15;
              return <g key={i} transform={`rotate(${(i * 47) % 50 - 25} ${x} ${y})`}><rect class="dmo-chunk" x={x} y={y - w * .7} width={w} height={w * .7} fill={colours[p]} stroke={INK} stroke-width="3" /></g>;
            })}
            {last > 0 && last === s.hit[p] && <g key={'d' + last} transform={`translate(${cx} ${GY})`}><g class="dmo-dust"><path d={`M-${bw * .6} 0q-6-22 14-22 4-18 24-10 12-16 28-2 20-8 22 12 16 2 ${bw * .6 - 40} 22z`} fill={CREAM} stroke={INK} stroke-width="4" stroke-linejoin="round" /></g></g>}
            {last > 0 && last === s.hit[p] && !down && <g key={'e' + last} transform={`translate(${cx} ${ty})`}><g class="dmo-dust"><path d="M-34 0q-4-16 10-16 4-12 18-6 10-10 20 0 14-4 14 10 8 2 6 12z" fill={CREAM} stroke={INK} stroke-width="3.500" stroke-linejoin="round" /></g></g>}
            {down
              ? <text class="f" x={cx} y={GY - 70 * mk - 14} text-anchor="middle" font-size={small ? 21 : 34} fill={INK}>Down!</text>
              : <text x={cx} y={ty - 16} text-anchor="middle" font-size={nfOf(l)} fill={INK} stroke={CREAM} stroke-width={on ? 7 : 0} paint-order="stroke" stroke-linejoin="round" key={l} style={{ animation: 'bump .3s', transformBox: 'fill-box', transformOrigin: 'center' }}>{l}</text>}
            <rect x={cx - col / 2 + 3} y={GY + 16} width={col - 6} height={small ? 34 : 44} rx="14" fill={on ? CREAM : 'none'} stroke={on ? INK : 'none'} stroke-width="4" />
            <text class="f" x={cx} y={GY + (small ? 39 : 47)} text-anchor="middle" font-size={small ? 16 : 25} fill={INK}>{name.length > (small ? 7 : 10) ? name.slice(0, small ? 6 : 9) + '…' : name}</text>
          </g>
        );
      })}
      <path d={`M0 ${GY}H620`} stroke={INK} stroke-width="6" stroke-linecap="round" />
      {!g.over && (
        <g class="dmo-trolley" style={{ transform: `translate(${mx}px, ${JY}px)` }}>
          <rect x="-17" y="-7" width="34" height="16" rx="5" fill="#ffc23d" stroke={INK} stroke-width="5" />
          <g key={s.hit[me] + ':' + me} class={s.hit[me] ? 'dmo-smash' : ''} style={{ '--a': swing.toFixed(1) }}>
            <g class="dmo-swing" style={{ '--a': swing.toFixed(1) }}>
              <path d={`M0 9V${len}`} stroke={INK} stroke-width="5" stroke-linecap="round" />
              <circle cy={len + 20} r="22" fill={INK} /><circle cx="-7" cy={len + 13} r="5" fill="#6b5a86" />
            </g>
          </g>
        </g>
      )}
    </svg>
  );
}
const Art = () => (
  <g stroke={INK} stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
    <path d="M18 110V52l8-6 6 8 10-10 8 8 6-4v62z" fill="#35c9a5" /><path d="M26 64h8v10h-8zM42 64h8v10h-8zM26 84h8v10h-8zM42 84h8v10h-8z" fill={INK} stroke="none" />
    <path d="M56 70l10-12M60 86l14-6M52 50l4-14" stroke-width="3.500" /><path d="M64 44l8 4-6 6zM76 66l8-2-2 8z" fill="#35c9a5" stroke-width="3" />
    <path d="M112 110V20H74" fill="none" stroke-width="6" /><path d="M112 40 92 20" fill="none" /><path d="M78 20v30" />
    <circle cx="78" cy="66" r="17" fill={INK} /><circle cx="72" cy="60" r="4" fill="#6b5a86" stroke="none" />
    <path d="M6 110h110" stroke-width="5" />
  </g>
);
export default { def: demolition, Stage, Art, order: 9, ownRail: true } satisfies GameModule<Demo>;
