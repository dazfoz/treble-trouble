import type { GameModule, StageProps } from '../../engine/types';
import { demolition, type Demo } from './logic';
import './demolition.css';

const INK = '#2b1038', CREAM = '#fff4dc';

function Stage({ s, g, colours }: StageProps<Demo>) {
  const n = g.n, col = Math.min(190, 612 / n), left = (620 - col * n) / 2, bw = Math.min(col - 16, 124), small = col < 100;
  const GY = 566, FULL = 372, floors = Math.ceil(s.start / 10), fh = FULL / floors, wins = small ? 2 : 3;
  return (
    <svg class="svgstage" viewBox="0 0 620 640">
      {g.names.map((name, p) => {
        const cx = left + col * p + col / 2, me = p === g.p && !g.over, l = s.left[p], x0 = cx - bw / 2, h = l / 10 * fh, ty = GY - h, down = l === 0;
        const last = Math.max(s.hit[p], s.oops[p], s.added[p]), cls = !last ? '' : last === s.oops[p] ? 'dmo-oops' : last === s.added[p] ? 'dmo-up' : 'dmo-hit';
        const nf = small ? (l > 99 ? 34 : 42) : col < 140 ? 56 : 76;
        return (
          <g key={p}>
            {me && <rect x={cx - col / 2 + 3} y="4" width={col - 6} height="632" rx="18" fill={CREAM} stroke={INK} stroke-width="5" />}
            {me && <g transform={`translate(${cx} 4)`}><g class="dmo-ball"><path d="M0 0v52" stroke={INK} stroke-width="5" stroke-linecap="round" /><circle cy="66" r="17" fill={INK} /><circle cx="-5" cy="61" r="4" fill="#6b5a86" /></g></g>}
            <path d={`M${x0 - 10} ${GY}q${(bw + 20) / 2} -${Math.min(40, (s.start - l) / s.start * 46)} ${bw + 20} 0z`} fill="#c9bfd0" stroke={INK} stroke-width="4" stroke-linejoin="round" />
            <g key={last} class={cls}>
              {h > 0 && <rect x={x0} y={ty} width={bw} height={h} fill={colours[p]} stroke={INK} stroke-width="5" stroke-linejoin="round" />}
              {Array.from({ length: Math.floor(l / 10) }, (_, f) => Array.from({ length: wins }, (_, w) => {
                const ww = bw / (wins * 2 + 1);
                return <rect key={f + ':' + w} x={x0 + ww * (1 + w * 2)} y={GY - (f + 1) * fh + fh * .24} width={ww} height={fh * .52} fill={(f * 3 + w * 5 + p) % 4 ? INK : CREAM} />;
              }))}
              {h > 0 && <path d={`M${x0 - 5} ${ty}h${bw + 10}`} stroke={INK} stroke-width="9" stroke-linecap="round" />}
            </g>
            {last > 0 && last === s.hit[p] && <g key={'d' + last} transform={`translate(${cx} ${GY})`}><g class="dmo-dust"><path d={`M-${bw * .6} 0q-6-22 14-22 4-18 24-10 12-16 28-2 20-8 22 12 16 2 ${bw * .6 - 40} 22z`} fill={CREAM} stroke={INK} stroke-width="4" stroke-linejoin="round" /></g></g>}
            {down
              ? <text class="f" x={cx} y={GY - 44} text-anchor="middle" font-size={small ? 22 : 34} fill={INK}>Down!</text>
              : <text x={cx} y={Math.max(134, ty - 16)} text-anchor="middle" font-size={nf} fill={INK} key={l} style={{ animation: 'bump .3s', transformBox: 'fill-box', transformOrigin: 'center' }}>{l}</text>}
            <text class="f" x={cx} y={GY + 44} text-anchor="middle" font-size={small ? 16 : 25} fill={INK}>{name.length > (small ? 7 : 10) ? name.slice(0, small ? 6 : 9) + '…' : name}</text>
          </g>
        );
      })}
      <path d={`M4 ${GY}H616`} stroke={INK} stroke-width="6" stroke-linecap="round" />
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
