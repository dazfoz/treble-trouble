import type { GameModule, StageProps } from '../../engine/types';
import { CAP, NUMS, cricket, dead, liveFor, type Cricket } from './logic';
import './cricket.css';

const INK = '#2b1038';
/** Chalk marks: a slash, a cross, then a ring round the cross. */
const Mark = ({ m }: { m: number }) => (
  <svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="5.5" stroke-linecap="round" aria-hidden="true">
    {m >= 1 && <path d="M29 9 11 31" />}
    {m >= 2 && <path d="M11 9l18 22" />}
    {m >= 3 && <circle cx="20" cy="20" r="17.500" stroke-width="4.500" />}
  </svg>
);

/** The pub chalkboard: numbers down the middle, a column of marks for every player. */
function Stage({ s, g, colours }: StageProps<Cricket>) {
  const all = g.names.map((_, i) => i), nl = Math.ceil(g.n / 2), noPts = g.opts.mode === 'none' || g.n === 1;
  const col = (p: number) => {
    const me = p === g.p && !g.over, shut = s.marks[p].filter(m => m >= 3).length;
    return (
      <div key={p} class={'crk-col' + (me ? ' me' : '')} style={{ '--c': colours[p] }}>
        <div class="crk-head">
          <span class="crk-name">{g.names[p]}</span>
          {noPts ? <b class="crk-pts" key={shut}>{shut}<small>/7</small></b> : <b class="crk-pts" key={s.pts[p]}>{s.pts[p]}</b>}
        </div>
        {NUMS.map((_, i) => (
          <div key={i} class={'crk-cell' + (g.n > 1 && dead(s, i) ? ' dead' : '') + (s.marks[p][i] >= 3 ? ' shut' : '')}>
            {s.marks[p][i] > 0 && <span class="crk-mark" key={s.stamp[p][i]}><Mark m={s.marks[p][i]} /></span>}
          </div>
        ))}
      </div>
    );
  };
  return (
    <div class="crk" style={{ '--n': g.n }}>
      {all.slice(0, nl).map(col)}
      <div class="crk-mid">
        <div class="crk-head"><span>Round</span><b>{Math.min(g.round, CAP)}<small>/{CAP}</small></b></div>
        {NUMS.map((n, i) => {
          const isDead = g.n > 1 && dead(s, i), mine = s.marks[g.p][i] >= 3, scoring = !noPts && mine && liveFor(s, g.p, i) && !g.over;
          return (
            <div key={n} class={'crk-cell crk-num' + (isDead ? ' dead' : '') + (scoring ? ' scoring' : '')}>
              {n === 25 ? <span class="crk-bull">Bull</span> : <span>{n}</span>}
            </div>
          );
        })}
      </div>
      {all.slice(nl).map(col)}
    </div>
  );
}

const Art = () => (
  <g stroke={INK} stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
    <rect x="10" y="14" width="100" height="86" rx="10" fill="#ff9e45" />
    <rect x="19" y="23" width="82" height="68" rx="4" fill={INK} />
    <g fill="none" stroke="#fff4dc" stroke-width="6">
      <path d="M40 34 28 54" />
      <path d="M48 34l13 20M61 34 48 54" stroke="#ffc23d" />
      <path d="M79 37l9 14M88 37l-9 14" stroke="#ff8fc0" stroke-width="5" /><circle cx="83.500" cy="44" r="12" stroke="#ff8fc0" stroke-width="5" />
      <path d="M28 70h20M56 70h36M28 81h40" stroke-width="4" opacity=".45" />
    </g>
    <path d="M6 100h108v8H6z" fill="#fff4dc" />
    <path d="M74 96h22v6H74z" fill="#fff" stroke-width="3" />
  </g>
);
export default { def: cricket, Stage, Art, order: 5, ownRail: true } satisfies GameModule<Cricket>;
