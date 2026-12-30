import type { GameModule, StageProps } from '../../engine/types';
import { balloon, HI, LO, type Balloon } from './logic';
import './balloon.css';

const INK = '#2b1038', CREAM = '#fff4dc';
const SKIN = ['#ff6f59', '#62b6ff', '#b5dd4c', '#ff8fc0', '#ffc23d', '#b794ff', '#35c9a5', '#ff9e45'];
const BITS: [number, number, number][] = [[-170, -120, 30], [150, -140, -40], [-200, 20, 70], [190, 10, -20], [-110, 130, 10], [120, 140, 100], [0, -190, 0], [30, 170, 45]];

/** One shared balloon with a face that knows exactly how much trouble it's in, a pump, and a gauge of the danger zone. */
function Stage({ s, g, colours }: StageProps<Balloon>) {
  const popped = s.popped > 0, air = popped ? s.popped : s.air, skin = SKIN[(s.count - (popped ? 2 : 1) + 8) % 8];
  const k = 0.42 + Math.min(1, air / HI) * 0.58, fear = air < LO ? 0 : air < LO + (HI - LO) * 0.55 ? 1 : 2;
  const gy = (v: number) => 440 - Math.min(1, v / HI) * 380;
  const word = popped ? `${g.names[g.p]} popped it!` : s.dared ? 'Dared! All three darts' : s.dare ? 'That’s a dare for the next one' : air < LO ? `Safe until ${LO}` : 'It could go any second';
  return (
    <svg class="svgstage" viewBox="0 0 610 510">
      <g transform="translate(60 0)">
        <rect x="-26" y="52" width="52" height="398" rx="20" fill={INK} transform="translate(0 6)" />
        <rect x="-26" y="52" width="52" height="398" rx="20" fill="#35c9a5" stroke={INK} stroke-width="5" />
        <clipPath id="bln-g"><rect x="-23.500" y="54.500" width="47" height="393" rx="17.500" /></clipPath>
        <g clip-path="url(#bln-g)">
          <rect x="-26" y="52" width="52" height={gy(LO) - 52} fill="#ff6f59" />
          <path d={Array.from({ length: 12 }, (_, i) => `M-30 ${gy(LO) - 12 - i * 24}l60-24`).join('')} stroke={INK} stroke-opacity=".3" stroke-width="5" />
          <path d={`M-26 ${gy(LO)}h52`} stroke={INK} stroke-width="5" />
        </g>
        <rect x="-26" y="52" width="52" height="398" rx="20" fill="none" stroke={INK} stroke-width="5" />
        <text y="30" dy=".35em" text-anchor="middle" font-size="24" fill={INK} stroke={CREAM} stroke-width="6" paint-order="stroke" stroke-linejoin="round">{HI}</text>
        <text x="44" y={gy(LO)} dy=".35em" font-size="24" fill={INK} stroke={CREAM} stroke-width="6" paint-order="stroke" stroke-linejoin="round">{LO}</text>
        <text class="f" y="478" dy=".35em" text-anchor="middle" font-size="22" fill={INK} stroke={CREAM} stroke-width="6" paint-order="stroke" stroke-linejoin="round">Air</text>
        <g class="bln-mark" style={{ transform: `translateY(${gy(air)}px)` }}>
          <path d="M-40 0-62 -15v30z" fill={CREAM} stroke={INK} stroke-width="5" stroke-linejoin="round" /><path d="M-34 0H34" stroke={INK} stroke-width="11" stroke-linecap="round" /><path d="M-34 0H34" stroke={CREAM} stroke-width="4" stroke-linecap="round" />
        </g>
      </g>
      <g transform="translate(372 424)">
        <path d="M0 -20q-30-20 0-46t0-50" fill="none" stroke={INK} stroke-width="5" stroke-linecap="round" />
        <g key={'p' + s.ticks} class={s.ticks && !popped ? 'bln-pump' : ''}><path d="M-34 -8h68M0 -8V26" stroke={INK} stroke-width="12" stroke-linecap="round" /></g>
        <rect x="-26" y="14" width="52" height="60" rx="10" fill={colours[g.p]} stroke={INK} stroke-width="5" /><rect x="-44" y="66" width="88" height="16" rx="8" fill={INK} />
        {s.turn > 0 && <text x="78" y="44" dy=".35em" text-anchor="middle" font-size="30" fill={INK} stroke={CREAM} stroke-width="7" paint-order="stroke" stroke-linejoin="round" key={s.turn}>+{s.turn}</text>}
      </g>
      {popped ? (
        <g transform="translate(372 190)" key={'x' + s.count}>
          {BITS.map(([x, y, r], i) => <g key={i} class="bln-bit" style={{ transform: `translate(${x}px, ${y}px) rotate(${r}deg)` }}><path d="M-16 -8q14-12 30 0-4 16-16 18T-16 -8z" fill={skin} stroke={INK} stroke-width="4" stroke-linejoin="round" /></g>)}
          <g class="bln-pop">
            <path d="M0 -150 34 -84 104 -118 86 -44 160 -22 98 22 138 90 62 76 44 150 0 92-44 150-62 76-138 90-98 22-160 -22-86 -44-104 -118-34 -84z" fill="#ffc23d" stroke={INK} stroke-width="7" stroke-linejoin="round" />
            <text class="f" y="2" dy=".35em" text-anchor="middle" font-size="76" fill={INK} transform="rotate(-8)">Pop!</text>
          </g>
        </g>
      ) : (
        <g transform="translate(372 212)" key={'b' + s.count}>
          <g class="bln-new">
            <g class={fear === 2 ? 'bln-scared' : 'bln-float'}>
              <g class="bln-grow" style={{ transform: `translateY(${(1 - k) * 96}px) scale(${k})` }}>
                <path d="M-14 196l14-22 14 22z" fill={skin} stroke={INK} stroke-width="6" stroke-linejoin="round" />
                <path d="M0 -190c104 0 172 76 172 176S76 178 0 178-172 86-172 -14-104 -190 0 -190z" fill={skin} stroke={INK} stroke-width="7" />
                <path d="M-118 -92q22-50 74-64" fill="none" stroke={CREAM} stroke-opacity=".75" stroke-width="13" stroke-linecap="round" />
                {fear === 0 && <g><circle cx="-56" cy="-56" r="13" fill={INK} /><circle cx="56" cy="-56" r="13" fill={INK} /><path d="M-40 92q40 30 80 0" fill="none" stroke={INK} stroke-width="9" stroke-linecap="round" /></g>}
                {fear === 1 && <g><circle cx="-56" cy="-56" r="21" fill={CREAM} stroke={INK} stroke-width="6" /><circle cx="56" cy="-56" r="21" fill={CREAM} stroke={INK} stroke-width="6" /><circle cx="-52" cy="-50" r="8" fill={INK} /><circle cx="60" cy="-50" r="8" fill={INK} /><path d="M-44 100q11-14 22 0t22 0 22 0 22 0" fill="none" stroke={INK} stroke-width="8" stroke-linecap="round" stroke-linejoin="round" /><path d="M118 -92q-16 26 0 34t0-34z" fill="#62b6ff" stroke={INK} stroke-width="5" stroke-linejoin="round" /></g>}
                {fear === 2 && <g><circle cx="-58" cy="-58" r="27" fill={CREAM} stroke={INK} stroke-width="6" /><circle cx="58" cy="-58" r="27" fill={CREAM} stroke={INK} stroke-width="6" /><circle cx="-58" cy="-58" r="7" fill={INK} /><circle cx="58" cy="-58" r="7" fill={INK} /><ellipse cy="106" rx="26" ry="32" fill={INK} /><path d="M-94 -98l34 10M94 -98 60 -88" stroke={INK} stroke-width="8" stroke-linecap="round" /><path d="M124 -84q-16 26 0 34t0-34zM-128 -50q-14 22 0 30t0-30z" fill="#62b6ff" stroke={INK} stroke-width="5" stroke-linejoin="round" /></g>}
                <text key={air} style={{ animation: "bump .3s var(--pop)", fontStretch: "80%", letterSpacing: "-.03em" }} y="22" dy=".36em" text-anchor="middle" font-size="112" fill={INK} stroke={CREAM} stroke-width="16" paint-order="stroke" stroke-linejoin="round">{air}</text>
              </g>
            </g>
          </g>
        </g>
      )}
      <g transform="translate(372 18)" key={word}>
        <text class="f" dy=".35em" text-anchor="middle" font-size="28" fill={INK} stroke={s.dared || popped ? '#ffc23d' : CREAM} stroke-width="8" paint-order="stroke" stroke-linejoin="round" style={{ animation: 'bump .3s' }}>{word}</text>
      </g>
    </svg>
  );
}

const Art = () => (
  <g stroke={INK} stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
    <path d="M52 92q-8 10 0 16t-2 10" fill="none" stroke-width="3.500" />
    <path d="M52 12c26 0 42 18 42 40S70 92 52 92 10 74 10 52 26 12 52 12z" fill="#ffc23d" /><path d="M46 98l6-8 6 8z" fill="#ffc23d" />
    <circle cx="38" cy="42" r="8" fill="#fff4dc" /><circle cx="66" cy="42" r="8" fill="#fff4dc" /><circle cx="40" cy="43" r="3" fill={INK} stroke="none" /><circle cx="68" cy="43" r="3" fill={INK} stroke="none" />
    <ellipse cx="52" cy="68" rx="7" ry="9" fill={INK} /><path d="M20 26q5-9 14-11" fill="none" stroke="#fff4dc" stroke-width="4" />
    <path d="M94 34 112 16" stroke-width="7" /><path d="M94 34 112 16" stroke="#e9e3f1" stroke-width="3" /><path d="M106 8l10-2-2 10 6 6-10 2-6 2 2-8z" fill="#62b6ff" stroke-width="3" />
    <path d="M90 60l12 2M88 72l10 8" stroke-width="3.500" />
  </g>
);
export default { def: balloon, Stage, Art, order: 14 } satisfies GameModule<Balloon>;
