# 11 her sail in a fight, and a word that follows its ship            (card, by eye)
Model: Opus   Branch: studio/sea/11-her-sail-in-a-fight   From: lights/main with Fighting 05c merged
Starts: when a browser is free and no other Sea order is running. Browser: yes. About 50 turns: stop at 60.

## What the player gets
Her own boat shows the fight she is in: a rent in her sail at each hit, and when she is crippled the sail
comes down and she rows. A line said over a ship stays over that ship as it sails.

## Done when
Seen in the built game at 1440 × 900, pictures opened, in `.context/sea-11/`:
1. **Her sail torn.** One rent more at each hit she has taken (the same count her holes use), plain from
   the helm's view. `sail-1.png`, `sail-3.png` in `ready=duel` (`ready=duel-lost` opens with three).
2. **Her sail down when crippled**: lowered on the yard, not gone, while the oars are out; set again when
   she is mended at her pier. `crippled.png`, `mended.png`.
3. **A said line can follow its ship**: `sayAtSea` takes a ship to follow; "No sail, no gun: home to be
   mended.", "Grapnels! Turn away." and the gun's words ride with her. `line-follows.png`, two pictures
   five seconds apart.
4. A way for a show outside Sea to ask for her rig's state (torn n, lowered) without reaching into
   `boat.system.ts`: Fighting's duel calls it.
5. Targeted tests (`src/life/lights/sea`), typecheck and eslint on your files, the Free build line
   unchanged; her frame cost at the helm no worse (say the number before and after).

## Yours to touch
`src/life/lights/sea/**` (her rig in `boat.system.ts`, the said lines), and the two or three calls in
`src/life/lights/fighting/duel/duel.show.ts` that say a line or tell her rig.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/sea.md` (top). The Result (Asks 1, 2) and Director's notes
of `docs/studio/areas/fighting/orders/05b-the-duel-seen.md`; its pictures `6-crippled-oars.png` and
`4-grapnels.png` in `../wt-studio-duel/.context/fighting-05b/`.

## Not in this order
The sloop's own look. The duel's rules. The sea's other loose ends (03e's Asks).

## Result   (the builder fills this in, then stops)

Done:
- **Torn sail.** Each hit adds one rent, up to three (`SAIL_RENTS`). The rents are cuts with flaps of a darker cloth, `meshes.ts sailMesh(torn)`. All four cloths are spawned up front and kept hidden, and `boat.system.ts` shows the one that matches `rigOf(stage).torn`. Seen from the helm in duel (1 rent) and duel-lost (3 rents).
- **Struck while crippled.** When she is crippled the sail comes down fast and lies furled on the yard while the duel's oars are out. It is set again once she is whole: `struck = hove || rig.lowered` in boat.system.ts.
- **Rig query.** `src/life/lights/sea/rig.ts` has `tellRig(stage, {torn, lowered})` and `rigOf(stage)`, a WeakMap per stage that is never saved. Shows outside Sea call `tellRig` and never reach into boat.system.ts. The duel calls it every frame from `mine.hits` and `mine.crippled`, and resets it to whole on its early return and on dispose.
- **Lines follow a ship.** `SeaLine.follow?: () => {x,y,z} | null`. A said line keeps the offset it had from the ship when it was said and is moved with the ship every frame (`start.ts`). These lines ride with her:
  - the crippled line, which now lasts 6 s (`SAID_HOME`, 3 s before) so it stays with her while she turns for home;
  - "Grapnels! Turn away.";
  - boarded;
  - "No blocks to mend her";
  - the gun's "Not enough gold" and "short".
  A gun's "hit" line rides with the foe it struck. "Strikes" still stands at the prize, which lies still.
- Tests: the sea folder plus duel.show.test pass, 30 files and 259 tests. tsc is clean, and eslint is clean on the 7 files changed. The Free build line is still `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.
- Frame cost at the helm, as mean / p95 in ms:
  - duel before: life 1.28/1.6 and 1.03/1.6, draw 0.57/0.8 and 0.50/0.9.
  - duel after: life 1.21/1.7 and 1.24/1.8, draw 0.57/0.8 and 0.57/0.9.
  - duel-lost before: life 0.96/1.2 and 1.12/1.5, draw 0.47/0.6 and 0.55/0.9.
  - duel-lost after: life 1.26/1.6 and 1.14/1.9, draw 0.56/0.8 and 0.56/0.9.
  - The before and after ranges overlap, and the swing is about what other sessions' renders add.

Not done:
- `mended.png`. In three duel-lost runs, she rowed home to 2.1 then 1.05 from her berth and the helm was left, but the mend pill (`sea-mend`) never showed, even after 9 s of looking. So the "set again when mended" picture was not taken. `mended-still-crippled.png` is that run's last frame, with her still crippled under oars. The code path is plain: `lowered` is `mine.crippled`, which goes false when `mendHull` clears the hits. But it has not been seen in the game. `railTag` hides the tag when `inJob()` or when the camera is zoomed in tighter than `flatStart`. Most likely one of those held after `job-leave` in my runs (05b's s6 got it at an overview camera).

Pictures (`.context/sea-11/`, 1440×900):
- `before-duel.png` and `before-duel-lost.png`: before my change.
- `sail-1.png`: duel, first hit. One rent at the upper left of the sail.
- `sail-3.png`: duel-lost before the fourth hit. Three rents across the sail.
- `line-follows-a.png` and `line-follows-b.png`: 5 s apart. The crippled line sits over her masthead in both, while the camera has swung round and she has turned for home.
- `crippled.png`: under oars, sail furled on the yard, the town ahead.
- `mended-still-crippled.png`: see Not done.

Tests run: `tools/turn.sh heavy` running vitest on `src/life/lights/sea` and `src/life/lights/fighting/duel/duel.show.test.ts`, then `tsc --noEmit`, then eslint on the changed files. The digest line was checked before and after.

Traps:
- `ready=duel-lost` opens with 3 hits, and the 4th comes about 3 s after holding w. Take any sail-3 picture before that.
- The furl bundle shows once `set` is below 0.3, so a lowered sail needs about a second before it reads as furled.

Asks:
- Fighting: please check why the mend pill does not show after leaving the helm at her berth in `ready=duel-lost` when the scene is driven as `.context/sea-11/lost.mjs` does it. Maybe that is only the camera zoom gate in `railTag`. Once it shows, a `mended` picture would close line 2.

## After the merge (director, 2026-12-14)
Merged. The Free line unchanged, typecheck and eslint clean; sea and fighting: 69 files, 423 passed. Opened the
builder's `sail-3.png` (three rents plain from the helm) and `crippled.png` (furled on the yard, oars out). The mend
after a lost fight was never seen: a player who loses may be unable to mend her. Card Fighting 05g, first in line.
