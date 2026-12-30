import { expect, it } from 'vitest';
import { BOTS, botThrow } from '../src/engine/bot';
import { x501 } from '../src/games/x01/logic';
import { Session, defaults, rng } from '../src/engine/session';

it('computer players average roughly what their label says', () => {
  for (const b of BOTS) {
    const r = rng(9); let pts = 0, darts = 0;
    for (let k = 0; k < 60; k++) {
      const s = new Session(x501, ['B'], { ...defaults(x501), out: 'double' }, k);
      while (!s.g.over) s.apply(s.g.awaiting ? { t: 'n' } : { t: 'd', h: botThrow(x501.aim(s.s, s.g), b.sigma, r) });
      pts += s.s.scored[0]; darts += s.s.thrown[0];
    }
    const avg = pts / darts * 3;
    expect(Math.abs(avg - Number(b.avg)), `${b.name} averages ${avg.toFixed(1)}`).toBeLessThan(4);
  }
});
