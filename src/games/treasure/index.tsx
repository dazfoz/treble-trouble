import type { GameModule, StageProps } from '../../engine/types';
import { treasure, type Treasure } from './logic';
import './treasure.css';

const INK = '#2b1038', CREAM = '#fff4dc', GOLD = '#ffc23d';
/** Where the 20 dig sites sit on the map: a wandering trail, in number order. */
const AT: [number, number][] = [
  [62, 106], [170, 92], [282, 112], [392, 92], [506, 106],
  [544, 186], [436, 180], [328, 196], [220, 176], [108, 190],
  [64, 272], [172, 266], [284, 280], [394, 262], [504, 276],
  [542, 356], [434, 350], [326, 366], [216, 348], [104, 360],
];

/** What's under a number, drawn about 44 across around (0,0). */
function Thing({ k, v }: { k: string; v: number }) {
  if (k === 'g' && v >= 10) return (
    <g stroke={INK} stroke-width="3.500" stroke-linejoin="round">
      <path d="M-21 -4q0-15 21-15t21 15z" fill="#ff9e45" /><rect x="-21" y="-4" width="42" height="22" rx="3" fill="#ff9e45" />
      <path d="M-21 -4h42" /><rect x="-5" y="-9" width="10" height="12" rx="2" fill={GOLD} /><circle cx="-12" cy="-12" r="4" fill={GOLD} stroke-width="2.500" /><circle cx="11" cy="-13" r="4" fill={GOLD} stroke-width="2.500" />
    </g>
  );
  if (k === 'g') return (
    <g stroke={INK} stroke-width="3.500">
      <circle cx="3" cy="4" r="16" fill="#ff9e45" /><circle r="16" fill={GOLD} /><circle r="10.500" fill="none" stroke-width="2" stroke-opacity=".45" />
    </g>
  );
  if (k === 's') return (
    <g stroke={INK} stroke-width="3.500" stroke-linejoin="round">
      <path d="M-16 -3a16 15 0 0 1 32 0q0 9-6 12v8h-20v-8q-6-3-6-12z" fill={CREAM} />
      <circle cx="-6.500" cy="-3" r="4.500" fill={INK} stroke="none" /><circle cx="6.500" cy="-3" r="4.500" fill={INK} stroke="none" /><path d="M-4 17v-5M4 17v-5M0 5v3" stroke-width="2.500" />
    </g>
  );
  if (k === 'b') return (
    <g stroke={INK} stroke-width="3.500" stroke-linejoin="round" stroke-linecap="round">
      <path d="M2 -12q4-10 13-7" fill="none" /><path d="M15 -22l2 4 4 1-3 3 1 4-4-2-4 2 1-4-3-3 4-1z" fill={GOLD} stroke-width="2" />
      <rect x="-6" y="-16" width="12" height="8" rx="2" fill={CREAM} /><circle cy="4" r="15" fill="#5a3a78" /><path d="M-8 -1q3-6 9-7" stroke={CREAM} stroke-width="3" fill="none" />
    </g>
  );
  if (k === 'h') return (
    <g stroke={INK} stroke-linecap="round" stroke-linejoin="round" fill="none">
      <path d="M2 -6v8q0 12-11 12t-11-12" stroke-width="10" /><path d="M2 -6v8q0 12-11 12t-11-12" stroke="#c9d3dc" stroke-width="4" />
      <rect x="-7" y="-20" width="18" height="15" rx="4" fill="#ff6f59" stroke-width="3.500" />
    </g>
  );
  return (
    <g stroke={INK} stroke-width="3.500" stroke-linejoin="round" transform="rotate(-28)">
      <rect x="-22" y="-5" width="20" height="10" fill={GOLD} /><rect x="-4" y="-8" width="18" height="16" fill="#b794ff" /><rect x="12" y="-11" width="10" height="22" rx="2" fill={GOLD} />
    </g>
  );
}
const WORD: Record<string, string> = { s: 'A skull. Cursed!', b: 'Grenade!', h: 'The hook!', y: 'A spyglass' };

/** A treasure map: a dotted trail through 20 numbered crosses, each dug up to show what was under it. */
function Stage({ s, g, colours }: StageProps<Treasure>) {
  const trail = AT.map(([x, y], i) => (i ? 'L' : 'M') + x + ' ' + y).join('');
  const l = s.last, dugOut = s.next;
  const line = dugOut ? 'All the gold’s up. Sail on!' : !l ? 'X marks the spot. Get digging' : l.k === 'g' ? `${g.names[l.p]} dug up ${l.v} gold` : l.k === 'b' ? (l.v ? `Grenade! ${g.names[l.p]} loses ${l.v}` : 'Grenade! Nothing to lose') : l.k === 'h' ? (l.v ? `The hook! ${l.v} gold nicked` : 'The hook finds no gold') : WORD[l.k];
  return (
    <svg class="svgstage" viewBox="0 0 610 510">
      <path d="M14 20q60-14 120-2t120-4 120 6 110-6 110 4q10 70 0 140t4 130-6 136q-70 12-140 0t-130 6-120-4-110 4-78-6q-10-70 0-140T8 150 14 20z" fill={INK} transform="translate(0 7)" />
      <path d="M14 20q60-14 120-2t120-4 120 6 110-6 110 4q10 70 0 140t4 130-6 136q-70 12-140 0t-130 6-120-4-110 4-78-6q-10-70 0-140T8 150 14 20z" fill={CREAM} stroke={INK} stroke-width="6" stroke-linejoin="round" />
      <path d="M258 240q12-9 24 0t24 0M20 242q10-8 20 0M560 280q12-9 24 0" fill="none" stroke="#62b6ff" stroke-width="5" stroke-linecap="round" />
      <path d={trail} fill="none" stroke={INK} stroke-opacity=".4" stroke-width="5" stroke-dasharray="2 13" stroke-linecap="round" />
      <text class="f" x="30" y="42" dy=".35em" font-size="29" fill={INK}>Island {s.island}</text>
      <text x="580" y="43" dy=".35em" text-anchor="end" font-size="21" fill={INK}>Round {Math.min(g.round, s.rounds)} of {s.rounds}</text>
      {s.spots.map((x, i) => {
        const [cx, cy] = AT[i], n = i + 1, dug = x.by >= 0, trap = x.k === 's' || x.k === 'b';
        return (
          <g key={n} transform={`translate(${cx} ${cy})`}>
            {dug ? (
              <g key={'d' + x.stamp} class="tre-dig">
                <ellipse cy="14" rx="40" ry="24" fill={INK} />
                <ellipse cy="14" rx="40" ry="24" fill="none" stroke={colours[x.by]} stroke-width="6" />
                <ellipse cy="14" rx="46" ry="30" fill="none" stroke={INK} stroke-width="4" />
                <g transform="translate(0 -10) scale(1.15)"><Thing k={x.k} v={x.v} /></g>
                {x.k === 'g' && <text y="-10" dy=".36em" text-anchor="middle" font-size={x.v >= 10 ? 0 : 19} fill={INK}>{x.v}</text>}
                <text y="26" dy=".36em" text-anchor="middle" font-size="17" fill={CREAM} fill-opacity=".8">{n}</text>
              </g>
            ) : (
              <g key={'s' + x.stamp} class={x.seen ? 'tre-peek' : ''}>
                <circle r="36" fill={x.seen ? (trap ? '#ff6f59' : GOLD) : CREAM} stroke={INK} stroke-width="5" stroke-dasharray={x.seen ? undefined : '9 7'} />
                {!x.seen && <path class="tre-x" style={{ animationDelay: -(i * 0.23) + 's' }} d="M-25 -25 25 25M25 -25-25 25" stroke="#ff6f59" stroke-opacity=".5" stroke-width="9" stroke-linecap="round" />}
                <text x={x.seen ? -11 : 0} y={x.seen ? 10 : 0} dy=".36em" text-anchor="middle" font-size={x.seen ? 28 : 38} fill={INK} style={{ fontStretch: '80%' }}>{n}</text>
                {x.seen && <g transform="translate(13 -12) scale(.78)"><Thing k={x.k} v={x.v} /></g>}
                {x.seen && x.k === 'g' && x.v < 10 && <text x="13" y="-12" dy=".36em" text-anchor="middle" font-size="15" fill={INK}>{x.v}</text>}
              </g>
            )}
          </g>
        );
      })}
      <g transform="translate(305 461)" key={'f' + (l?.id ?? 0) + (dugOut ? 'n' : '')}>
        <g class="tre-find">
          <rect x="-282" y="-30" width="564" height="64" rx="22" fill={INK} transform="translate(0 6)" />
          <rect x="-282" y="-30" width="564" height="64" rx="22" fill={l && !dugOut ? (l.k === 'g' ? GOLD : l.k === 'y' ? '#b794ff' : l.k === 'h' ? '#62b6ff' : '#ff6f59') : '#35c9a5'} stroke={INK} stroke-width="5" />
          {l && !dugOut && <g transform="translate(-244 2) scale(1.05)"><Thing k={l.k} v={l.v} /></g>}
          <text class="f" x={l && !dugOut ? 18 : 0} y="3" dy=".35em" text-anchor="middle" font-size={line.length > 26 ? 27 : 32} fill={INK}>{line}</text>
        </g>
      </g>
    </svg>
  );
}

const Art = () => (
  <g stroke={INK} stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
    <path d="M14 104q46-16 92 0" fill="none" stroke-dasharray="2 10" />
    <path d="M22 54q0-34 38-34t38 34z" fill="#ff9e45" /><path d="M22 54h76v42H22z" fill="#ff9e45" />
    <path d="M22 54q38 16 76 0" fill="#ffc23d" /><circle cx="42" cy="50" r="9" fill="#ffc23d" /><circle cx="62" cy="46" r="10" fill="#ffc23d" /><circle cx="80" cy="51" r="8" fill="#ffc23d" />
    <path d="M22 66h76" /><rect x="52" y="60" width="16" height="20" rx="3" fill="#fff4dc" /><path d="M60 68v5" />
    <path d="M36 28V20M84 28V20" stroke-width="3" /><path d="M96 14l3 6 6 3-6 3-3 6-3-6-6-3 6-3z" fill="#fff4dc" stroke-width="3" />
  </g>
);
export default { def: treasure, Stage, Art, order: 11 } satisfies GameModule<Treasure>;
