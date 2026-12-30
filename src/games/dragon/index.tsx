import type { GameModule, StageProps } from '../../engine/types';
import { LAP, dragon, goal, stepLabel, type Dragon } from './logic';
import './dragon.css';

const INK = '#2b1038', CREAM = '#fff4dc', RED = '#ff6f59', GOLD = '#ffc23d';
const XS = [90, 187.5, 285, 382.5, 480], YS = [410, 255, 100];
/** Where step i (0..12) sits on the dragon's back: along the bottom, back along the middle, then the top. */
const at = (i: number): [number, number] => i < 5 ? [XS[i], YS[0]] : i < 10 ? [XS[9 - i], YS[1]] : [XS[i - 10], YS[2]];

/** Dragon's head facing right, with its neck joining at about (0, 0). */
function Head({ sw = 6 }: { sw?: number }) {
  return (
    <g stroke={INK} stroke-width={sw} stroke-linejoin="round" stroke-linecap="round">
      <path d="M20-44q-8-40-46-46 6 30 16 52z" fill={GOLD} /><path d="M58-46q4-36-22-52-2 30 0 52z" fill={GOLD} />
      <path d="M-14-46q40-20 86-6 62 14 100 34 14 10 0 24l-58 10q-10 30-50 34-46 6-78-18z" fill={RED} />
      <path d="M114 16q-40 12-92 8" fill="none" />
      <path d="M40 24l8 16 10-15zM72 21l8 15 9-16zM102 17l7 13 8-16z" fill={CREAM} stroke-width={sw * .7} />
      <circle cx="50" cy="-18" r="17" fill={CREAM} /><circle cx="55" cy="-17" r="7" fill={INK} stroke="none" />
      <path d="M26-38l44 8" stroke-width={sw * 1.2} />
      <circle cx="150" cy="-4" r="4.500" fill={INK} stroke="none" />
      <path d="M158 12q30 4 28 36q-2 12-12 8" fill="none" stroke={GOLD} stroke-width={sw * 1.5} /><path d="M158 12q30 4 28 36q-2 12-12 8" fill="none" stroke-width={sw * .5} />
      <path d="M-12 20q-22 8-30 28 22-4 36-14z" fill={GOLD} />
    </g>
  );
}
const Flame = ({ sw = 6 }: { sw?: number }) => (
  <g stroke={INK} stroke-width={sw} stroke-linejoin="round">
    <path d="M0 0 80-38 60-9 108 0 60 13 80 42z" fill={GOLD} />
    <path d="M12 1 52-13 42-2 66 1 42 6 52 18z" fill={RED} stroke="none" />
  </g>
);

function Stage({ s, g, colours }: StageProps<Dragon>) {
  const me = s.at[g.p], home = me >= goal(g), step = me % LAP, lap = Math.floor(me / LAP);
  const seat = (p: number): [number, number] => {
    if (s.at[p] >= goal(g)) return [470 + (p - (g.n - 1) / 2) * 14, 28];
    const i = s.at[p] % LAP, mates = g.names.flatMap((_, q) => s.at[q] < goal(g) && s.at[q] % LAP === i ? [q] : []);
    const [x, y] = at(i), w = Math.min(24, 88 / mates.length);
    return [x + (mates.indexOf(p) - (mates.length - 1) / 2) * w, y - 58];
  };
  return (
    <svg class="svgstage" viewBox="-30 12 664 456">
      <path d="M58 410l-46-34 14 34-14 34z" fill={GOLD} stroke={INK} stroke-width="6" stroke-linejoin="round" />
      {[0, 1, 2].flatMap(r => (r === 2 ? [0, 1, 2] : [0, 1, 2, 3]).map(k => {
        const x = (XS[k] + XS[k + 1]) / 2, y = YS[r] - 34;
        return <path key={r + ':' + k} d={`M${x - 15} ${y}l15-22 15 22z`} fill={GOLD} stroke={INK} stroke-width="5" stroke-linejoin="round" />;
      }))}
      <path d="M56 410H480A77.500 77.500 0 0 0 480 255H90A77.500 77.500 0 0 1 90 100H356" fill="none" stroke={INK} stroke-width="78" stroke-linecap="round" />
      <path d="M56 410H480A77.500 77.500 0 0 0 480 255H90A77.500 77.500 0 0 1 90 100H356" fill="none" stroke={RED} stroke-width="66" stroke-linecap="round" />
      <path d="M56 428H480A95.500 95.500 0 0 0 541 392M480 273H90A59.500 59.500 0 0 1 52 233M90 118H350" fill="none" stroke={INK} stroke-width="4" opacity=".28" stroke-linecap="round" />
      <g transform="translate(386 104)">
        <g class="dragon-head"><Head /></g>
        <g transform="translate(156 16) scale(.8)"><g key={s.roar} class="dragon-flame" style={{ opacity: 0 }}>{s.roar > 0 && <Flame />}</g></g>
      </g>
      {Array.from({ length: LAP }, (_, i) => {
        const [x, y] = at(i), done = home || i < step, on = !home && i === step, t = stepLabel(i, g);
        return (
          <g key={i} transform={`translate(${x} ${y})`}>
            <g key={on ? 'on' : 'off'} class={on ? 'dragon-now' : undefined}>
              <circle r={on ? 37 : 28} fill={on ? GOLD : done ? INK : CREAM} stroke={INK} stroke-width="5" />
              <text dy=".36em" text-anchor="middle" font-size={(on ? 30 : 23) * (t.length > 2 ? .8 : 1)} fill={done && !on ? CREAM : INK}>{t}</text>
            </g>
          </g>
        );
      })}
      {g.names.map((_, p) => {
        const [x, y] = seat(p), on = p === g.p;
        return (
          <g key={p} class="dragon-peg" style={{ transform: `translate(${x}px, ${y}px)` }}>
            <path d={`M0 ${on ? 24 : 19}l-7-9h14z`} fill={INK} />
            <circle r={on ? 16 : 12} fill={colours[p]} stroke={INK} stroke-width={on ? 5 : 4} />
            {on && <circle r="4" fill={INK} />}
          </g>
        );
      })}
      {Number(g.opts.laps) > 1 && <g transform="translate(206 454)"><rect x="-74" y="-17" width="148" height="30" rx="15" fill={INK} /><text y="-2" dy=".36em" text-anchor="middle" font-size="19" fill={CREAM}>Lap {Math.min(lap + 1, Number(g.opts.laps))} of {g.opts.laps}</text></g>}
    </svg>
  );
}
const Art = () => (
  <g>
    <path d="M-12 124q-4-44 22-56" fill="none" stroke={INK} stroke-width="34" stroke-linecap="round" /><path d="M-12 124q-4-44 22-56" fill="none" stroke={RED} stroke-width="26" stroke-linecap="round" />
    <g transform="translate(84 60) rotate(-8) scale(.34)"><Flame sw={10} /></g>
    <g transform="translate(12 68) scale(.43) rotate(-10)"><Head sw={9.500} /></g>
  </g>
);
export default { def: dragon, Stage, Art, order: 19 } satisfies GameModule<Dragon>;
