import type { Hit } from '../src/engine/types';
import { Session, defaults } from '../src/engine/session';
import type { GameDef } from '../src/engine/types';
import { IB, OB, MISS } from '../src/engine/hits';

/** "T20" "D16" "5" "OB" "IB" "-" */
export function h(t: string): Hit {
  if (t === '-') return MISS; if (t === 'OB') return OB; if (t === 'IB') return IB;
  const m = t[0] === 'D' ? 2 : t[0] === 'T' ? 3 : 1;
  return { n: Number(t.replace(/^[DTS]/, '')), m };
}
export function play<S>(def: GameDef<S>, n = 2, opts: Record<string, string | number> = {}, seed = 1) {
  const s = new Session<S>(def, Array.from({ length: n }, (_, i) => 'P' + (i + 1)), { ...defaults(def), ...opts }, seed);
  /** Throw darts like "T20 T20 5". A "/" passes the oche. */
  const go = (line: string) => { for (const t of line.trim().split(/\s+/)) if (t === '/') s.apply({ t: 'n' }); else s.apply({ t: 'd', h: h(t) }); return s; };
  return { s, go };
}
