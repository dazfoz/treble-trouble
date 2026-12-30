import type { GameModule, StageProps } from '../../engine/types';
import { INNINGS, baseball, runsFor, type Baseball } from './logic';
import './baseball.css';

const INK = '#2b1038', CREAM = '#fff4dc';
const BASES: [number, number][] = [[420, 172], [312, 64], [204, 172]];

/** The diamond: each dart is a batter, and a hit puts a runner on the next base with the runs they brought in. */
function Field({ s, g, colours }: StageProps<Baseball>) {
  const inn = g.round, extra = inn > INNINGS, me = g.p;
  return (
    <svg class="svgstage bb-field" viewBox="0 0 600 300" preserveAspectRatio="xMidYMid meet">
      <path d="M312 294 132 136Q312 -16 492 136z" fill="#b5dd4c" stroke={INK} stroke-width="6" stroke-linejoin="round" />
      <path d="M312 280 204 172 312 64 420 172z" fill="#ff9e45" stroke={INK} stroke-width="5" stroke-linejoin="round" />
      <path d="M312 244 240 172 312 100 384 172z" fill="#b5dd4c" stroke={INK} stroke-width="4" stroke-linejoin="round" />
      <circle cx="312" cy="172" r="17" fill="#ff9e45" stroke={INK} stroke-width="4" />
      <path d="M298 264h28v12l-14 12-14-12z" fill={CREAM} stroke={INK} stroke-width="4" stroke-linejoin="round" />
      {BASES.map(([x, y], i) => {
        const d = g.darts[i], r = d ? runsFor(d, inn) : 0;
        return (
          <g key={i} transform={`translate(${x} ${y})`}>
            <rect x="-15" y="-15" width="30" height="30" rx="4" transform="rotate(45)" fill={CREAM} stroke={INK} stroke-width="4" />
            {d && !r && <path class="bb-out" d="M-13 -13 13 13M13 -13-13 13" stroke={INK} stroke-width="7" stroke-linecap="round" />}
            {r > 0 && (
              <g class="bb-runner">
                <path d="M-22 26q0-26 22-26t22 26z" fill={colours[me]} stroke={INK} stroke-width="5" stroke-linejoin="round" transform="translate(0 -6)" />
                <circle cy="-24" r="21" fill={colours[me]} stroke={INK} stroke-width="5" />
                <path d="M-21 -28q21-22 42 0z" fill={INK} /><path d="M-4 -30h34" stroke={INK} stroke-width="6" stroke-linecap="round" />
                <text y="-17" dy=".36em" text-anchor="middle" font-size="24" fill={INK}>+{r}</text>
              </g>
            )}
          </g>
        );
      })}
      <g transform="translate(76 206)" key={inn} class="bb-ball">
        <circle r="70" fill={CREAM} stroke={INK} stroke-width="6" />
        <path d="M-52 -46q30 46 0 92M52 -46q-30 46 0 92" fill="none" stroke="#e8452c" stroke-width="5" stroke-dasharray="3 9" stroke-linecap="round" />
        {extra ? <text class="f" dy=".35em" text-anchor="middle" font-size="46" fill={INK}>Bull</text>
          : <text dy=".35em" text-anchor="middle" font-size="112" fill={INK}>{inn}</text>}
      </g>
      <text class="f" x="6" y="34" font-size="36" fill={INK}>{extra ? 'Extra inning' : `Inning ${inn}`}</text>
      <text class="f" x="6" y="66" font-size="23" fill={INK}>{extra ? 'Outer 1, inner 2' : `Hit the ${inn}s`}</text>
      <g transform="translate(528 214)">
        <rect x="-70" y="-62" width="140" height="132" rx="22" fill={INK} />
        <text class="f" y="-36" text-anchor="middle" font-size="24" fill={CREAM}>Runs</text>
        <text y="18" dy=".35em" text-anchor="middle" font-size="96" fill="#ffc23d" key={s.turn} class="bb-runs">{s.turn}</text>
      </g>
    </svg>
  );
}

function Stage(props: StageProps<Baseball>) {
  const { s, g, colours } = props, cols = Array.from({ length: INNINGS }, (_, i) => i + 1), ex = s.extras;
  const xr = (p: number) => s.runs[p].slice(INNINGS).reduce((a, b) => a + (b ?? 0), 0);
  return (
    <div class={'bb' + (ex ? ' ex' : '')} style={{ '--n': g.n }}><div class="bb-in">
      <Field {...props} />
      <div class="bb-board">
        <div class="bb-row bb-hd"><span class="bb-name" />{cols.map(i => <b key={i} class={i === g.round ? 'now' : ''}>{i}</b>)}{ex && <b class={g.round > INNINGS ? 'now' : ''}>Ex</b>}<b class="bb-r">R</b></div>
        {g.names.map((n, p) => (
          <div key={p} class={'bb-row' + (p === g.p && !g.over ? ' me' : '') + (g.out[p] ? ' dead' : '')} style={{ '--c': colours[p] }}>
            <span class="bb-name">{n}</span>
            {cols.map(i => {
              const v = s.runs[p][i - 1], live = p === g.p && i === g.round && v === undefined;
              return <b key={i} class={(i === g.round ? 'now ' : '') + (live ? 'live' : '')}>{live ? s.turn : v ?? ''}{i === 7 && s.halved[p] && v === 0 ? <i>½</i> : null}</b>;
            })}
            {ex && <b class={g.round > INNINGS ? 'now' : ''}>{g.out[p] ? '' : xr(p) + (p === g.p && g.round > INNINGS && s.runs[p][g.round - 1] === undefined ? s.turn : 0)}</b>}
            <b class="bb-r" key={s.total[p]}>{s.total[p]}</b>
          </div>
        ))}
      </div>
    </div></div>
  );
}

const Art = () => (
  <g stroke={INK} stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
    <path d="M60 112 8 56Q60 4 112 56z" fill="#b5dd4c" />
    <path d="M60 102 30 70 60 38 90 70z" fill="#ff9e45" />
    <path d="M60 30l8 8-8 8-8-8zM22 70l8-8 8 8-8 8zM98 70l-8-8-8 8 8 8z" fill="#fff4dc" stroke-width="3" />
    <circle cx="84" cy="30" r="20" fill="#fff4dc" />
    <path d="M70 18q10 12 0 26M98 18q-10 12 0 26" fill="none" stroke="#e8452c" stroke-width="3" stroke-dasharray="2 5" />
    <path d="M14 104 50 74" stroke-width="10" /><path d="M14 104 50 74" stroke="#ffc23d" stroke-width="4" />
  </g>
);
export default { def: baseball, Stage, Art, order: 9, ownRail: true } satisfies GameModule<Baseball>;
