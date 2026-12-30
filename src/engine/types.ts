import type { ComponentType } from 'preact';

/** One dart. n: 1-20, 25 for bull, 0 for a miss. m: 1 single, 2 double, 3 treble, 0 miss.
 *  Outer bull is {25,1}, inner bull is {25,2}. x/y are board coordinates, for drawing only. */
export interface Hit { n: number; m: 0 | 1 | 2 | 3; x?: number; y?: number }

export type Action =
  | { t: 'd'; h: Hit; b?: 1 }      // a dart
  | { t: 'n'; b?: 1 }              // end the turn (unthrown darts count as misses) and pass the oche
  | { t: 'c'; v: string; b?: 1 }   // a choice offered by the game, e.g. "bank"
  | { t: 's'; v: number; b?: 1 };  // a whole-turn total typed on the keypad (X01-style games)

/** Things the UI should celebrate. Games emit them; the UI turns them into sound and motion. */
export type FxKind =
  | 'good' | 'great' | 'bad' | 'bust' | 'win' | 'legwin' | 'boom' | 'coin' | 'climb' | 'slide'
  | 'splat' | 'gallop' | 'tick' | 'out' | 'heal' | 'claim' | 'pop' | 'alarm' | 'splash' | 'zap';
export interface Fx {
  k: FxKind;
  /** Big on-screen callout, at most ~16 characters. */
  text?: string;
  /** Spoken by the caller. */
  say?: string;
  /** Player the effect is about; defaults to the current player. */
  p?: number;
}

export interface OptionDef {
  key: string; label: string;
  choices: { v: string | number; label: string }[];
  def: string | number;
  help?: string;
}

export interface Score { main: string | number; sub?: string }

/** Which segments the board should light, dim or paint. Keys come from `segKey`, e.g. "T20", "S5", "D16", "OB", "IB".
 *  A bare number key such as "20" means every bed of that number ("25" = both bulls). */
export interface BoardPaint {
  lit?: string[];
  /** The lit bed is only a suggestion: don't fade the rest. */
  hint?: boolean;
  /** segment key -> player index whose colour fills it */
  own?: Record<string, number>;
  /** segment key -> css colour */
  tint?: Record<string, string>;
}

/** What a game sees. Everything here is deterministic, so a game can be rebuilt by replaying its log. */
export interface G {
  readonly n: number;                 // number of players
  readonly p: number;                 // current player index
  readonly opts: Record<string, string | number>;
  readonly round: number;             // 1-based
  readonly darts: readonly Hit[];     // darts thrown this turn, including the one being scored
  readonly dartsPerTurn: number;
  readonly out: readonly boolean[];   // eliminated players
  readonly over: boolean;
  readonly winners: readonly number[];
  readonly awaiting: boolean;         // turn finished, waiting for the next player
  readonly names: readonly string[];
  rand(): number;                     // seeded 0..1
  int(n: number): number;             // seeded 0..n-1
  fx(fx: Fx): void;
  endTurn(): void;                    // stop the turn now (bust, banked, exploded...)
  extraDarts(k: number): void;        // give the current player k more darts this turn
  eliminate(p: number): void;
  revive(p: number): void;
  /** End the game. One index = winner; several = tie or co-op win; [] = everybody lost. */
  win(players: number[]): void;
}

/** The rules page. Every game must have one, complete enough to settle an argument at the oche. */
export interface Rules {
  goal: string;                       // one sentence
  turn: string[];                     // what you do, step by step
  scoring?: [string, string][];       // [what you hit, what it does]
  win: string;                        // how it ends, including ties
  notes?: { q: string; a: string }[]; // edge cases and what each option changes
  tip?: string;                       // one bit of friendly strategy
}

export interface GameDef<S = any> {
  id: string;
  name: string;
  /** One plain sentence: what you do. Shown on the menu. */
  tag: string;
  group: 'classic' | 'party' | 'practice';
  /** Poster colour on the menu. */
  colour: 'tomato' | 'mustard' | 'teal' | 'pink' | 'sky' | 'grape' | 'lime' | 'tangerine';
  min: number; max: number;
  coop?: boolean;
  mins: string;                       // "10 min"
  rules: Rules;
  options?: OptionDef[];
  darts?: number;                     // per turn, default 3
  init(g: G): S;
  dart(s: S, h: Hit, g: G): void;
  /** Runs once when a turn is complete, before play passes on. */
  turnEnd?(s: S, g: G): void;
  /** Runs once when the last active player of a round has finished. */
  roundEnd?(s: S, g: G): void;
  /** Runs when a player steps up, including the very first turn. */
  turnStart?(s: S, g: G): void;
  score(s: S, p: number, g: G): Score;
  /** Short instruction for the current throw, e.g. "Hit any 15". */
  prompt?(s: S, g: G): string;
  paint?(s: S, g: G): BoardPaint;
  /** Where a sensible player would aim next. Drives bots. */
  aim(s: S, g: G): Hit;
  /** Buttons to show beside the board. */
  choices?(s: S, g: G): { v: string; label: string }[];
  choose?(s: S, v: string, g: G): void;
  botChoice?(s: S, g: G): string | null;
  /** Handle a typed turn total. Returns the points that counted (0 for a bust). */
  total?(s: S, v: number, g: G): number;
  /** Why a typed total can't be right, or null if it's fine. */
  checkTotal?(s: S, v: number, g: G): string | null;
  /** Per-player numbers worth keeping: shown on the results screen and saved. */
  stats?(s: S, p: number, g: G): Record<string, number>;
}

export interface StageProps<S = any> { s: S; g: G; colours: string[] }

export interface GameModule<S = any> {
  def: GameDef<S>;
  /** The left-hand play area. */
  Stage: ComponentType<StageProps<S>>;
  /** Poster picture. Must fill an <svg viewBox="0 0 120 120"> child tree. */
  Art: ComponentType;
  /** Menu order within the group; lower comes first. */
  order?: number;
  /** Stage already shows every player's score, so hide the shared score rail. */
  ownRail?: boolean;
}
