# Treble Trouble: spec and game rules

A darts scorer and party-game box for the iPad beside a real dartboard. Players throw real darts and tap in what they hit.
Static site, offline-capable, no accounts, no server. Hosted on GitHub Pages.

## Look
70s game show meets pub. Backdrop is a giant 20-wedge dartboard sunburst in the current player's colour; it turns one wedge when play passes.
Ink (`--ink` deep aubergine) outlines 4px, hard offset shadows with no blur, flat saturated colour. Shrikhand for titles and callouts,
Bricolage Grotesque ExtraBold for scores and UI. Sentence case. No emoji: everything is drawn in SVG.
The active score and target must read from 2.4 m: 120px minimum, 200px+ where possible; secondary text for the thrower 55px+.
Animate only `transform` and `opacity`. No blur, no backdrop-filter, no SVG filters.

## Global rules
3 darts a turn. S/D/T = 1x/2x/3x. Outer bull = 25 (a single), inner bull = 50 (a double of 25). Miss = 0.
Fixed-round games with a tie for first: tied players share the win unless stated otherwise.
Classic race games end the instant someone finishes. Party races play the round out so going first isn't an advantage.
Every game has a round cap so it always ends; each game's rules page says what happens at the cap.
**Each game's in-app rules page (`rules` in its `logic.ts`) is the final word.** The notes below are the starting design; numbers were tuned by simulation.

## Classics
- **X01** (tiles: 501, 301, 701 & more). Exactly 0. In: straight/double/master. Out: straight/double/master. Bust: below 0, or 1 left with double/master out, or 0 on a wrong bed; restore the turn-start score (and not-in state). Legs/sets alternate the starter. Double-out max 170; impossible 169 168 166 165 163 162 159. Master max 180. Checkout route from darts remaining.
- **Cricket**: 20-15 + bull. S1 D2 T3; outer 1, inner 2. Surplus marks score face value while any opponent is open. Win: all closed and points >= all. Cut-throat: surplus goes to each opponent still open; win with points <= all. No-score: first to close.
- **Round the Clock**: 1-20 in order, each hit advances at once, +1 whatever the ring (option: D+2, T+3, never past the finish). Optional bull finish. Doubles-only / trebles-only options.
- **Shanghai**: round n targets n, face value. S+D+T in one turn wins instantly. 7 rounds (10, 20).
- **Killer**: unique numbers. Party (default): own number +1/+2/+3 up to 3; at 3 you're a killer; killers hit others -1/-2/-3; below 3 you stop being a killer; a killer hitting their own number loses that many; being hit while on 0 (or taken past 0) puts you out. Classic option: 3 lives, one own double makes you a killer, doubles cost 1 life, own double as a killer costs 1.
- **Halve-It**: 20, 16, any D, 17, 18, any T, 19, 20, bull. Add value on target. No hits halves your total, rounding down.
- **Baseball**: 9 innings, S1 D2 T3; tie = extra innings on bull (outer 1, inner 2). Option: scoreless 7th halves.
- **High Score (count-up)**: 8 rounds, highest total.
- **Golf**: hole n = number n, 9 or 18. Up to 3 darts, only the last dart counts, "Stop here" choice. D1 T2 S3 miss 5. Lowest wins.
- **Noughts & Crosses** (2): 3x3, bull in the middle. Hit claims. Line wins; full = draw. Options: any bed / doubles; steal with a treble.
- **Knockout**: 3 lives. Beat the previous player's turn total or lose a life; ties lose. Your total is the new target. First turn free.
- **Sudden Death** (3+): lowest total each round is out; if several tie for lowest nobody goes out that round. Option: 3 lives.
- **Scram** (2): stopper closes numbers 1-20 with any hit, scorer scores on open ones; swap when all are closed; higher total wins.
- **Fifty-One by Fives**: turn total divisible by 5 scores total/5. A miss voids the turn. Exactly 51 (option: 51 or more).
- **Mickey Mouse**: close 20-12, doubles, trebles, bull, 3 marks each. A D/T counts for its number and for the category. Inner bull = 2 bull marks. First to close all.
- **Football** (2): a bull gains possession, then each double is a goal. Opponent's bull steals possession. First to 10 (5).
- **Chase the Dragon**: T10-T20 in order, outer bull, inner bull. Easy option: any bed. Option: three laps.
- **Nine Lives**: Round the Clock where a turn with no hit costs a life. 3/5/9 lives.
- **Gotcha**: count up to exactly 301 (option 201/501). Over = bust. After each dart, landing on an opponent's total (>0) sends them to 0.

## Practice
- **Bob's 27**: start 27; three at each D1-D20 then inner bull. Hits add the double's value each; no hits takes it off once. 0 or less = out (easy option: keep going).
- **Checkout trainer**: given a finish, up to 3 darts (option 6) to take it out; ladder of finishes; points for each.

## Party
- **Snakes & Ladders**: 50 squares. A lit number per player per turn: S/D/T moves 1/2/3, bull 5.
- **Donkey Derby**: own number = forward 1/2/3; hitting a rival's number pushes them back 1. 15 lengths.
- **Zombies** (co-op): zombies on lanes, 5 steps away. S/D/T 1/2/3 damage; outer bull hits all for 1, inner 2. Step after each turn. 5 shared lives, waves.
- **Castle Clash**: own number builds 1/2/3 bricks, rivals' knock them off (theirs, if they have any). 12 wins.
- **Time Bomb**: shared bomb with a hidden fuse; every turn total shortens it; whoever makes it blow loses a life; bull cools it.
- **Bank Heist**: push your luck: points build in the bag dart by dart; bank or go on; hitting an alarm number loses the bag.
- **Turf War**: claim the board's 20 numbers; treble locks; most turf at the end.
- **Whack-a-Mole**: moles pop up on numbers and move; hit them for points.
- **Space Invaders** (co-op or score): columns of aliens descend; hit the column's number.
- **Buried Treasure**: hidden loot, skulls and grenades under numbers.
- **Dart Bingo**: 3x3 card of numbers each; full line (option: full house).
- **Limbo**: score lower than the bar with all three darts on the board or lose a life; your score becomes the bar.
- **Demolition**: 180 tower, exact zero, no double needed; past zero busts.
- **Balloon**: shared total and a hidden bursting point; the player who pops it loses a life.

## Adding a game
One folder `src/games/<id>/` with `logic.ts` (pure `GameDef`, no imports from ui) and `index.tsx` (default-exports a `GameModule`).
The registry finds it. Never use Math.random or Date in logic: use `g.rand()`/`g.int()`. State must be plain data.
Look at `src/games/clock` (small) and `src/games/killer` (animated stage) as patterns.
