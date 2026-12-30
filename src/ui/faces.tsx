import type { Player } from '../store/store';

const INK = '#2b1038';
const SK = ['#f6c49a', '#8d5433', '#ffdcbc', '#c98a5b', '#5f3826', '#eeb287'];
const eyes = <g fill={INK}><circle cx="40" cy="54" r="4" /><circle cx="60" cy="54" r="4" /></g>;
const smile = <path d="M38 69q12 11 24 0" fill="none" stroke={INK} stroke-width="4" stroke-linecap="round" />;
const tache = (c: string) => <path d="M50 65c-6-6-16-4-19 5 7 3 14 2 19-2 5 4 12 5 19 2-3-9-13-11-19-5z" fill={c} stroke={INK} stroke-width="3" />;
const shades = <g fill={INK}><path d="M27 47h20v7q-2 9-10 9t-10-9zM53 47h20v7q-2 9-10 9t-10-9z" /><path d="M45 47h10v4H45z" /></g>;
const specs = <g fill="#fff4dc" fill-opacity=".6" stroke={INK} stroke-width="3.5"><circle cx="39" cy="54" r="10" /><circle cx="61" cy="54" r="10" /></g>;
const head = (i: number) => <path d="M27 46q0-23 23-23t23 23v14q0 24-23 24T27 60z" fill={SK[i]} stroke={INK} stroke-width="4" />;
const hair = (d: string, c: string) => <path d={d} fill={c} stroke={INK} stroke-width="4" stroke-linejoin="round" />;

/** Twelve regulars from the pub, back layer to front. */
export const FACES: { name: string; el: any }[] = [
  { name: 'Afro', el: <>{<circle cx="50" cy="41" r="35" fill="#4a2417" stroke={INK} stroke-width="4" />}{head(1)}{shades}{smile}</> },
  { name: 'Tash', el: <>{head(0)}{hair('M26 46q-3-28 24-28t24 28q-8-13-24-13t-24 13z', '#c4522d')}{eyes}{tache('#c4522d')}</> },
  { name: 'Mullet', el: <>{hair('M22 88q-2-68 28-70 30 2 28 70-12 4-14-10H36q-2 14-14 10z', '#f0c14a')}{head(2)}{hair('M27 44q2-23 23-23t23 23q-12-10-23-7-11-3-23 7z', '#f0c14a')}{eyes}{smile}</> },
  { name: 'Beehive', el: <>{hair('M26 60q-6-54 24-54t24 54q-6-22-24-22T26 60z', '#8c3b9e')}{head(5)}{hair('M27 46q6-22 23-22t23 22q-10-9-23-9t-23 9z', '#8c3b9e')}{specs}{eyes}<path d="M42 70q8 7 16 0q-8-5-16 0z" fill="#e3364e" stroke={INK} stroke-width="2.5" /></> },
  { name: 'Headband', el: <>{hair('M23 66q-6-48 27-48t27 48z', '#3b2a22')}{head(3)}<path d="M26 40h48v9H26z" fill="#ff6f59" stroke={INK} stroke-width="3.5" />{eyes}{smile}</> },
  { name: 'Flat cap', el: <>{head(2)}{hair('M22 42q2-24 30-24 24 0 26 18l8 6q-30-4-64 0z', '#7b8a5a')}{eyes}<path d="M36 70h28" stroke={INK} stroke-width="4" stroke-linecap="round" />{hair('M31 62q19 34 38 0 2 26-19 26T31 62z', '#ddd6cb')}</> },
  { name: 'Curls', el: <>{<g fill="#d9482b" stroke={INK} stroke-width="4"><circle cx="27" cy="50" r="12" /><circle cx="73" cy="50" r="12" /><circle cx="29" cy="68" r="11" /><circle cx="71" cy="68" r="11" /><circle cx="34" cy="31" r="13" /><circle cx="66" cy="31" r="13" /><circle cx="50" cy="24" r="14" /></g>}{head(2)}{eyes}{smile}<g fill="#e8916d"><circle cx="35" cy="63" r="2" /><circle cx="65" cy="63" r="2" /><circle cx="39" cy="66" r="2" /><circle cx="61" cy="66" r="2" /></g></> },
  { name: 'Mohican', el: <>{hair('M40 34 36 8l9 9 5-13 6 13 9-9-5 26z', '#35c9a5')}{head(0)}{eyes}<path d="M38 71q12 5 24-3" fill="none" stroke={INK} stroke-width="4" stroke-linecap="round" /><circle cx="73" cy="62" r="4" fill="#ffc23d" stroke={INK} stroke-width="2.5" /></> },
  { name: 'Turban', el: <>{head(3)}{hair('M22 44q2-30 28-32 26 2 28 32-14-14-28-14T22 44z', '#ff9e45')}<path d="M34 22q18 2 30 14" fill="none" stroke={INK} stroke-width="3" />{eyes}{hair('M29 60q21 14 42 0 0 28-21 28T29 60z', '#2f2320')}<path d="M43 71q7 5 14 0" stroke="#fff4dc" stroke-width="3" fill="none" /></> },
  { name: 'Hijab', el: <>{hair('M20 90q-4-76 30-76t30 76z', '#62b6ff')}<path d="M31 50q0-19 19-19t19 19v10q0 20-19 20T31 60z" fill={SK[5]} stroke={INK} stroke-width="4" />{eyes}{smile}</> },
  { name: 'Bald', el: <>{head(4)}{hair('M27 62q-9-2-7-14l7-3zM73 62q9-2 7-14l-7-3z', '#5f3826')}{specs}{eyes}{smile}</> },
  { name: 'Bob', el: <>{hair('M20 76V44q2-28 30-28t30 28v32H66V44H34v32z', '#2b2b46')}{head(0)}{hair('M27 48V36q10-15 23-15t23 15v12z', '#2b2b46')}{eyes}{smile}</> },
];
const Robot = () => <><path d="M50 22V8" stroke={INK} stroke-width="5" /><circle cx="50" cy="9" r="6" fill="#ff6f59" stroke={INK} stroke-width="3" /><rect x="22" y="22" width="56" height="60" rx="12" fill="#c9d3dc" stroke={INK} stroke-width="4" /><rect x="30" y="38" width="40" height="18" rx="9" fill={INK} /><circle cx="41" cy="47" r="5" fill="#b5dd4c" /><circle cx="59" cy="47" r="5" fill="#b5dd4c" /><path d="M36 68h28M43 63v10M50 63v10M57 63v10" stroke={INK} stroke-width="3" /></>;

export function Face({ pl, size = '100%' }: { pl: Pick<Player, 'face' | 'colour' | 'photo' | 'bot'>; size?: string }) {
  return (
    <svg class="face" viewBox="0 0 100 100" style={{ width: size, height: size }} aria-hidden="true">
      <circle cx="50" cy="50" r="48" fill={pl.colour} />
      {pl.photo
        ? <><clipPath id="fc"><circle cx="50" cy="50" r="47" /></clipPath><image href={pl.photo} width="100" height="100" preserveAspectRatio="xMidYMid slice" clip-path="url(#fc)" /></>
        : <g transform="translate(6 10) scale(.88)">{pl.bot ? <Robot /> : FACES[pl.face % FACES.length].el}</g>}
      <circle cx="50" cy="50" r="47.5" fill="none" stroke={INK} stroke-width="5" />
    </svg>
  );
}
