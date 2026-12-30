import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { defaults } from '../src/engine/session';
import { D, S, T } from '../src/engine/hits';
import { gameById } from '../src/games/registry';
import { act, commit, leave, nightNext, pause, rematch, sess, startGame } from '../src/store/play';
import { history, live, players, settings, tallies, type Live, type Player } from '../src/store/store';

vi.mock('../src/audio/audio', () => ({ sfx: vi.fn(), say: vi.fn(), riff: vi.fn(), clearCaller: vi.fn(), stopRiff: vi.fn() }));
vi.mock('../src/ui/fx', () => ({ burst: vi.fn(), shake: vi.fn() }));

const human: Player[] = [
  { id: 'a', name: 'A', colour: '#ffc23d', face: 0, riff: 0 },
  { id: 'b', name: 'B', colour: '#35c9a5', face: 1, riff: 1 },
];
const game = (extra: Partial<Live> = {}): Live => ({
  game: 'x01', opts: { ...defaults(gameById('x01')!.def), start: 101, out: 'straight' },
  seed: 123, first: 0, players: human, log: [], ...extra,
});
function win() {
  act({ t: 'd', h: T(20) }); act({ t: 'd', h: D(20) }); act({ t: 'd', h: S(1) });
  expect(sess!.g.over).toBe(true);
}
beforeEach(() => {
  vi.useFakeTimers(); leave(); players.value = human; history.value = []; tallies.value = {};
  settings.value = { ...settings.value, auto: 3 };
});
afterEach(() => { leave(); vi.clearAllTimers(); vi.useRealTimers(); });

describe('party-night reliability', () => {
  it('holds a bot at the end of its turn until the pause sheet closes', () => {
    startGame(game({ players: [{ ...human[0], bot: 'b1' }, human[1]] }));
    for (let i = 0; i < 3; i++) act({ t: 'd', h: S(1), b: 1 });
    expect(sess!.g.awaiting).toBe(true);
    pause(true); vi.advanceTimersByTime(5000);
    expect(sess!.g.p).toBe(0);
    pause(false); vi.advanceTimersByTime(1500);
    expect(sess!.g.p).toBe(1);
  });
  it('holds human countdowns on pause, then gives a full fresh countdown', () => {
    startGame(game()); for (let i = 0; i < 3; i++) act({ t: 'd', h: S(1) });
    vi.advanceTimersByTime(1000); pause(true); vi.advanceTimersByTime(5000);
    expect(sess!.g.p).toBe(0);
    pause(false); vi.advanceTimersByTime(2999); expect(sess!.g.p).toBe(0);
    vi.advanceTimersByTime(1); expect(sess!.g.p).toBe(1);
  });
  it('banks a completed match only once, including after a reload', () => {
    startGame(game()); win(); commit(); commit(); startGame(live.value.v!); commit();
    expect(history.value).toHaveLength(1); expect(tallies.value.a.wins).toBe(1);
    rematch(); expect(live.value.v!.committed).toBe(false); expect(sess!.g.over).toBe(false);
  });
  it('keeps the party leaderboard after reopening, without counting its last game twice', () => {
    startGame(game({ night: { games: ['x01'], i: 0, points: [0, 0], players: ['a', 'b'] } })); win();
    expect(nightNext()).toMatchObject({ i: 1, points: [1, 0] });
    startGame(live.value.v!);
    expect(live.value.v!.night).toMatchObject({ i: 1, points: [1, 0] });
    expect(nightNext()).toMatchObject({ i: 1, points: [1, 0] });
    expect(history.value).toHaveLength(1); expect(tallies.value.a.wins).toBe(1);
  });
  it('does not skip the next party game on a double tap', () => {
    startGame(game({ night: { games: ['x01', '301'], i: 0, points: [0, 0], players: ['a', 'b'] } })); win();
    expect(nightNext().i).toBe(1); expect(nightNext().i).toBe(1);
    expect(live.value.v!.game).toBe('301'); expect(history.value).toHaveLength(1);
  });
});

it('plays walk-ons on first turns, not on repeated rounds; supports silent mode', async () => {
  const { riff } = await import('../src/audio/audio');
  const calls = vi.mocked(riff); calls.mockClear();
  settings.value = { ...settings.value, walkOns: 'first', sound: true };
  startGame(game()); expect(calls).toHaveBeenLastCalledWith(human[0].riff);
  act({ t: 'n' }); expect(calls).toHaveBeenLastCalledWith(human[1].riff);
  act({ t: 'n' }); expect(calls).toHaveBeenCalledTimes(2);
  calls.mockClear(); settings.value = { ...settings.value, walkOns: 'off' };
  startGame(game()); act({ t: 'n' }); expect(calls).not.toHaveBeenCalled();
});
