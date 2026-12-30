import type { GameModule, StageProps } from '../../engine/types';
import { count, turf, type Turf } from './logic';
import './turf.css';

const INK = '#2b1038', CREAM = '#fff4dc';
const W = 112, H = 90, GX = 8, GY = 9;
const TILT = [-1.6, 1.2, -0.6, 1.8, -1.1, 0.9, -1.9, 0.5, 1.4, -0.8, 1.7, -1.3, 0.7, -0.4, 1.1, -1.7, 0.6, 1.9, -1, 1.3];

const Fence = () => (
  <g stroke={INK} stroke-width="3.5" stroke-linejoin="round" fill={CREAM}>
    <path d="M-50 27H50" stroke-width="9" /><path d="M-50 27H50" stroke={CREAM} stroke-width="3" />
    {[-44, -26, -8, 10, 28, 46].map(x => <path key={x} d={`M${x - 6} 39V19l6-7 6 7v20z`} />)}
  </g>
);
const Padlock = () => (
  <g stroke={INK} stroke-linejoin="round">
    <path d="M-10 -4v-9a10 10 0 0 1 20 0v9" fill="none" stroke-width="10" /><path d="M-10 -4v-9a10 10 0 0 1 20 0v9" fill="none" stroke={CREAM} stroke-width="4" />
    <rect x="-17" y="-5" width="34" height="27" rx="6" fill={INK} stroke-width="4" /><circle cy="6" r="4.500" fill={CREAM} stroke="none" /><path d="M0 8v7" stroke={CREAM} stroke-width="4" stroke-linecap="round" />
  </g>
);

/** The board as a patchwork of 20 plots in number order, and a strip showing who holds how much. */
function Stage({ s, g, colours }: StageProps<Turf>) {
  const held = g.names.map((_, p) => count(s, p)), free = 20 - held.reduce((a, b) => a + b, 0);
  const segs = [...held.map((v, p) => ({ v, c: colours[p], p })), { v: free, c: CREAM, p: -1 }].filter(x => x.v > 0);
  let x0 = 0;
  return (
    <svg class="svgstage" viewBox="0 0 610 510">
      {Array.from({ length: 20 }, (_, i) => {
        const n = i + 1, o = s.own[n], x = 9 + (i % 5) * (W + GX) + W / 2, y = 6 + Math.floor(i / 5) * (H + GY) + H / 2;
        const mine = o === g.p && !g.over;
        return (
          <g key={n} transform={`translate(${x} ${y}) rotate(${TILT[i]})`}>
            <g key={s.stamp[n]} class={s.stamp[n] ? 'turf-plot ' + s.how[n] : ''}>
              <rect x={-W / 2} y={-H / 2 + 5} width={W} height={H} rx="15" fill={INK} />
              <rect x={-W / 2} y={-H / 2} width={W} height={H} rx="15" fill={o < 0 ? CREAM : colours[o]} stroke={INK} stroke-width="5" stroke-dasharray={o < 0 ? '10 7' : undefined} />
              {s.lock[n] && <rect x={-W / 2 + 7} y={-H / 2 + 7} width={W - 14} height={H - 14} rx="9" fill="none" stroke={INK} stroke-width="4" />}
              {mine && !s.lock[n] && <rect x={-W / 2 + 6} y={-H / 2 + 6} width={W - 12} height={H - 12} rx="10" fill="none" stroke={CREAM} stroke-width="4" />}
              <text x={s.lock[n] ? -17 : 0} y={s.fence[n] ? -11 : 0} dy=".36em" text-anchor="middle" font-size={s.fence[n] ? 50 : 58} fill={INK} fill-opacity={o < 0 ? 0.45 : 1} style={{ fontStretch: '80%', letterSpacing: '-.03em' }}>{n}</text>
              {s.fence[n] && <Fence />}
              {s.lock[n] && <g transform="translate(31 -2)"><Padlock /></g>}
            </g>
          </g>
        );
      })}
      <text class="f" x="12" y="427" dy=".35em" font-size="34" fill={INK} stroke={CREAM} stroke-width="7" paint-order="stroke" stroke-linejoin="round">Round {Math.min(g.round, s.rounds)}</text>
      <text x="598" y="428" dy=".35em" text-anchor="end" font-size="21" fill={INK} stroke={CREAM} stroke-width="6" paint-order="stroke" stroke-linejoin="round">Whistle after round {s.about - 1}, {s.about} or {s.about + 1}</text>
      <rect x="9" y="455" width="592" height="52" rx="18" fill={INK} />
      <rect x="9" y="449" width="592" height="52" rx="18" fill={CREAM} stroke={INK} stroke-width="5" />
      <clipPath id="turf-bar"><rect x="11.500" y="451.500" width="587" height="47" rx="15.500" /></clipPath>
      <g clip-path="url(#turf-bar)">
        {segs.map(sg => {
          const w = sg.v / 20 * 592, x = 9 + x0; x0 += w;
          return (
            <g key={sg.p}>
              <rect x={x} y="449" width={w} height="52" fill={sg.c} stroke={INK} stroke-width="4" />
              <text x={x + w / 2} y="476" dy=".35em" text-anchor="middle" font-size="30" fill={INK} fill-opacity={sg.p < 0 ? 0.5 : 1}>{sg.v}</text>
            </g>
          );
        })}
      </g>
      <rect x="9" y="449" width="592" height="52" rx="18" fill="none" stroke={INK} stroke-width="5" />
      {s.banked > 0 && !g.darts.length && !g.over && (
        <g transform="translate(305 200)" key={'b' + g.round + '-' + g.p}>
          <g class="turf-bank" style={{ pointerEvents: 'none' }}>
            <rect x="-150" y="-52" width="300" height="104" rx="30" fill={INK} transform="translate(0 7)" />
            <rect x="-150" y="-52" width="300" height="104" rx="30" fill="#ffc23d" stroke={INK} stroke-width="6" />
            <text class="f" y="2" dy=".35em" text-anchor="middle" font-size="54" fill={INK}>Banked {s.banked}</text>
          </g>
        </g>
      )}
    </svg>
  );
}

const Art = () => (
  <g stroke={INK} stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
    <path d="M60 66 16 40A51 51 0 0 1 60 15z" fill="#35c9a5" /><path d="M60 66V15a51 51 0 0 1 44 25z" fill="#ff8fc0" />
    <path d="M60 66 104 40a51 51 0 0 1 0 52z" fill="#fff4dc" /><path d="M60 66 104 92a51 51 0 0 1-44 25z" fill="#62b6ff" />
    <path d="M60 66v51A51 51 0 0 1 16 92z" fill="#ff6f59" /><path d="M60 66 16 92a51 51 0 0 1 0-52z" fill="#ffc23d" />
    <path d="M38 62V16" stroke-width="5" /><path d="M38 17q14-8 24 0t22 0v22q-11 8-22 0t-24 0z" fill="#b794ff" />
    <path d="M30 62h16" stroke-width="5" />
    <g transform="translate(84 84)"><path d="M-7 -3v-6a7 7 0 0 1 14 0v6" fill="none" /><rect x="-12" y="-4" width="24" height="19" rx="4" fill={INK} /><circle cy="5" r="3" fill="#fff4dc" stroke="none" /></g>
  </g>
);
export default { def: turf, Stage, Art, order: 4 } satisfies GameModule<Turf>;
