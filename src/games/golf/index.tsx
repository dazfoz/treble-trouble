import type { GameModule, StageProps } from '../../engine/types';
import { NAMES, golf, type Golf } from './logic';
import './golf.css';

const INK = '#2b1038', CREAM = '#fff4dc';
/** Where the ball lies for each score: tee, in the hole, by the pin, on the green, and 5 is in the sand. */
const LIE: Record<number, [number, number, number]> = { 0: [62, 228, 1], 1: [470, 212, 0.45], 2: [436, 222, 1], 3: [366, 232, 1], 5: [262, 247, 1] };

function Hole({ s, g, colours }: StageProps<Golf>) {
  const n = Math.min(g.round, s.holes), [bx, by, bs] = LIE[s.lie] ?? LIE[0];
  const word = s.lie ? NAMES[s.lie] : `Dart ${Math.min(3, g.darts.length + 1)} of 3`;
  return (
    <svg class="svgstage gf-hole" viewBox="0 0 600 300" preserveAspectRatio="xMidYMid meet">
      <rect x="4" y="4" width="592" height="292" rx="30" fill="#62b6ff" stroke={INK} stroke-width="6" />
      <circle cx="552" cy="40" r="22" fill="#ffc23d" stroke={INK} stroke-width="5" />
      <path d="M7 190q90-70 190-24t200-40 196 30v120q0 17-17 17H24q-17 0-17-17z" fill="#35c9a5" stroke={INK} stroke-width="5" stroke-linejoin="round" />
      <path d="M7 236q150-50 300-20t286-16v76q0 17-17 17H24q-17 0-17-17z" fill="#b5dd4c" stroke={INK} stroke-width="5" stroke-linejoin="round" />
      <ellipse cx="420" cy="226" rx="120" ry="30" fill="#d9f08a" stroke={INK} stroke-width="5" />
      <path d="M170 256q10-26 58-22t62 16-30 24-70 0-20-18z" fill="#ffc23d" stroke={INK} stroke-width="5" stroke-linejoin="round" />
      <path d="M40 240h44l-6 12H46z" fill={CREAM} stroke={INK} stroke-width="4" stroke-linejoin="round" />
      <ellipse cx="470" cy="216" rx="17" ry="7" fill={INK} />
      <path d="M470 214V70" stroke={INK} stroke-width="6" stroke-linecap="round" />
      <g key={n} class="gf-flag">
        <path d="M470 72h92l-20 31 20 31h-92z" fill="#ff6f59" stroke={INK} stroke-width="5" stroke-linejoin="round" />
        <text x="508" y="103" dy=".36em" text-anchor="middle" font-size="46" fill={INK}>{n}</text>
      </g>
      <g style={{ transform: `translate(${bx}px, ${by}px) scale(${bs})`, transition: 'transform .55s cubic-bezier(.3,1.3,.5,1)' }}>
        <ellipse cy="13" rx="14" ry="4" fill={INK} opacity=".3" />
        <circle r="14" fill={colours[g.p]} stroke={INK} stroke-width="5" />
      </g>
      <rect x="20" y="20" width="236" height="104" rx="22" fill={INK} />
      <text class="f" x="40" y="62" font-size="42" fill="#ffc23d">Hole {n}</text>
      <text class="f" x="40" y="100" font-size="27" fill={CREAM} key={word}>{word}</text>
      {s.lie > 0 && <g transform="translate(330 78)" key={s.lie + ':' + g.darts.length} class="gf-lie">
        <circle r="56" fill={s.lie <= 2 ? '#ffc23d' : s.lie === 3 ? CREAM : '#ff6f59'} stroke={INK} stroke-width="6" />
        <text dy=".35em" text-anchor="middle" font-size="84" fill={INK}>{s.lie}</text>
      </g>}
    </svg>
  );
}

function Stage(props: StageProps<Golf>) {
  const { s, g, colours } = props, back = s.holes === 18 && g.round > 9, from = back ? 10 : 1;
  const cols = Array.from({ length: 9 }, (_, i) => from + i);
  const front = (p: number) => s.card[p].slice(0, 9).reduce((a, b) => a + b, 0);
  return (
    <div class={'gf' + (back ? ' back' : '')} style={{ '--n': g.n }}><div class="gf-in">
      <Hole {...props} />
      <div class="gf-card">
        <div class="gf-row gf-hd"><span class="gf-name">Hole</span>{cols.map(i => <b key={i} class={i === g.round ? 'now' : ''}>{i}</b>)}{back && <b>Out</b>}<b class="gf-t">Total</b></div>
        {g.names.map((n, p) => (
          <div key={p} class={'gf-row' + (p === g.p && !g.over ? ' me' : '')} style={{ '--c': colours[p] }}>
            <span class="gf-name">{n}</span>
            {cols.map(i => { const v = s.card[p][i - 1]; return <b key={i} class={i === g.round ? 'now' : ''}>{v !== undefined && <i class={'s' + v} key={v}>{v}</i>}</b>; })}
            {back && <b>{front(p)}</b>}
            <b class="gf-t" key={s.total[p]}>{s.total[p]}</b>
          </div>
        ))}
      </div>
    </div></div>
  );
}

const Art = () => (
  <g stroke={INK} stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="26" cy="26" r="12" fill="#ffc23d" />
    <path d="M4 84q30-30 58-14t54-10v50H4z" fill="#b5dd4c" />
    <ellipse cx="70" cy="92" rx="34" ry="11" fill="#d9f08a" />
    <ellipse cx="76" cy="91" rx="8" ry="3.500" fill={INK} />
    <path d="M76 90V18" stroke-width="5" /><path d="M76 20h36l-9 13 9 13H76z" fill="#ff6f59" />
    <circle cx="44" cy="92" r="9" fill="#fff4dc" />
    <path d="M26 78q6-8 12-4" fill="none" stroke-width="3" stroke-dasharray="2 6" />
  </g>
);
export default { def: golf, Stage, Art, order: 11, ownRail: true } satisfies GameModule<Golf>;
