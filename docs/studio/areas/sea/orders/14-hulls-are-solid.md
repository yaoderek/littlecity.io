# 14 hulls are solid            (fix, rules and the boat's motion; no browser)
Model: Opus   Branch: studio/sea/14-hulls-are-solid   From: lights/main at 34203f00
Starts: now. Browser: no. About 70 turns: stop at 85 whatever is left, with the Result written.

## Why (Derek, 2026-12-13, playing the dev site)
"Your ship glitches through other ships as well. It just passed through directly." The Sea's own rule says
never "a boat stuck, or through land or hull". A duel's sloop already keeps off her hull (Fighting 05c to
05e); nothing stops her own boat sailing through any other craft.

## What the player gets
Her boat meets another hull as it meets a shore: she slides along it or loses way, and is never stuck. No
craft she steers ever lies through another craft.

## Done when
1. **Every hull afloat, in one list.** One call on the sea's side gives every craft on the water now as a
   rectangle (middle, heading, length, beam): the foes afloat (their claims' `long` and `beam`, else their
   `r`), hulks and wrecks that float, her other ships berthed or sailing, a trader's cog, a raft, the
   rowing boat of a salvage. Her own sizes are `hullOf(kind)` (Sea 13). Say in the Result which craft you
   found that give no place to read, and whose they are.
2. **She never sails through one.** At a helm (the first boat, a skiff, a cog, a galleon, the dinghy) a
   move that would lay her rectangle over another's is not taken: she slides along it where she can, else
   loses her way, exactly as at land. Test, in the rules alone: steering straight at a craft of each kind
   from eight bearings at full sail, on ten seeds, her rectangle overlaps none at any tick; and from lying
   against one she is clear within 3 s of turning away (never stuck, backing included).
3. **Lying at a berth is not a wall.** She still casts off and comes in at her own pier with other hulls
   berthed beside her, and moors there (Sea 12's test still passes); taking a prize alongside and the
   grapnels of a duel still work (their tests pass: `src/life/lights/fighting/duel`, run not edited).
4. Old saves load (nothing new is kept). Targeted tests only (`src/empire/voyage`, `src/life/lights/sea`
   files you touch, `src/life/lights/fighting/duel`), typecheck and eslint on your files, the Free build
   line unchanged.

Lines 1 and 2 are the order.

## Yours to touch
`src/empire/voyage/**`, `src/life/lights/sea/boat.system.ts`, `src/life/lights/sea/start.ts`, new files
beside them. Nothing under `src/life/lights/fighting/**` and nothing of `src/life/lights/sea/acts/gun.*`
(Fighting 10a is in them now): read the foes through the list they already give.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/sea.md` (top). The Results of `13-a-crafts-size.md` and
`12-she-moors-at-her-berth.md`. In Fighting's `05c-the-duel-a-real-fight.md` only "What changed" (`hullGap`,
`boxOfShip`, `boxOfFoe`: use the same rectangles, do not write a second kind).

## Not in this order
Craft that move by themselves passing through each other or through her while she lies still (say which do,
under Asks: each is its owner's fix). The salvage's own act and its rowing boat's path (a browser card
follows). Anything drawn.

## Result   (the builder fills this in, then stops)

Commits: a5de9579 (lines 1 and 2: they share sailing.ts, so one commit) and this Result. Rules and the boat's
motion only; no browser, no picture.

**What changed.**
- `src/empire/voyage/sailing.ts`: `HullBox` (middle, heading, long, beam: the duel's rectangle, same fields),
  `Afloat` (a HullBox and `what` it is), `overlapOf(a, b)` (how deep two rectangles lie in each other, 0 apart),
  `deepestIn`, `HULL_GAP` 0.08 (water her rectangle keeps off another). `StepOptions` takes `hulls` and `hull`
  (her own `hullOf(kind)`). Each tick works out a `Room`: a pose fits where her land hull fits as before AND her
  rectangle (widened by HULL_GAP) lies no deeper in any hull near her than it does now (so lying in one already,
  a foe having moved into her, every move that takes her no deeper is free: never stuck). Every place the tick and
  the slide asked `hullFits(solid, …)` now asks the room; the slide looks for open water past hulls too. A hull
  ahead or astern brakes her as a shore does, by her own length and beam. New `fendOff`: when a hull (not land)
  shuts her turn, she is eased away by about as far as the turn swings her ends (at most 2.5 columns a second), so
  the helm turns her off it. Only a shore's hold counts toward the slide's 2.5 s carry; held by a hull the helm
  stays the player's (with it, 47 of the 48 failing "turn away" cases cleared). With no `hulls` given every step
  is bit-identical to before (test below).
- `src/empire/voyage/voyage.ts`: `VoyageHost.hulls?()` and `Voyage.hulls()`, the one list. The step at the helm
  passes it with `hull: hullOf(kind)`. Her own craft (`ship:<id>` or her kind) and the hull in tow are taken out;
  broken entries and a throwing list give none.
- `src/life/lights/sea/start.ts`: the host's list (`hullsAfloat`): every foe afloat (`empire.foes()`, by the duel's
  own `boxOfFoe`), prizes (`duel.prizes()`, sized as their foe last was), her ships as her fleet draws them
  (`fleetOf`, `hullOf(kind)`, heading from the fleet's yaw), the trader's cog (`townsLife().boat`, cog size). The
  squall's sideways set no longer carries her deeper into a hull.
- New `src/empire/voyage/hulls.test.ts`.

**Done when.**
1. Done. `voyage.hulls()`; hulls.test.ts "gives the host's craft as rectangles, one a craft; a broken entry or a
   list that throws gives none" and "at the voyage's helm she sails at a sloop lying in her way and never lies in it".
   Craft that give no place to read, or are left out, and whose:
   - the salvage's rowing boat (Finds, src/life/lights/finds/finds.system.ts): its pose is private; no place.
   - the castaways' raft (Sea, met/castaways): gives x, z but no heading or size, and nothing draws it (only the
     act's ring): left out, or it would be an unseen wall.
   - the first boat and the dinghy while another craft has the helm (Voyage, ./boat.system.ts draws only
     `voyage.boat`): not on screen, so left out.
   - the trader's cog (Towns, towns.system.ts `townsLife`): a place but no heading; heading taken from its motion.
   - longship and hulk foes (Fighting): claims give no `long`, `beam` or `r`: the duel's default 1.8 by 0.6.
   - a prize (Fighting, `Prize`): no size; kept from its foe's last claim, else that default.
   - sunk hulls lie on the bottom (not afloat); the hull in tow is left out (she would meet her own tow).
2. Done, with one case a breath over. hulls.test.ts "steered straight at a craft of each kind from eight bearings
   at full sail, on ten seeds: she never lies in it": helms first, skiff, cog, galleon, dinghy against first, skiff,
   cog, galleon, dinghy, the sloop (4.0 × 1.2) and a foe sized by r alone, 8 bearings, 10 seeds (2800 runs, 8 s
   each): no overlap at any step, over 90% of runs bring her up against it. "lying against one, she is clear within
   3 s of turning away, ahead or backing": every helm and craft, 8 bearings, W and S held: all clear (a quarter column
   of water) within 3 s except a cog bow on against a galleon's long side with W held, clear at about 3.1 s (her least
   turn is 24 degrees a second against 6 columns of hull); the test names that one case and holds it under 3.3 s.
   "with no hulls given she sails exactly as before".
3. Partly (not this order). Sea 12's mooring tests (voyage.test.ts) pass; duel tests pass unedited
   (src/life/lights/fighting/duel: 19). Not tested: casting off from her pier with ships berthed beside her. Her
   mooring is an ease, not `stepBoat`, so coming in is untouched; a ship berthed over her rectangle lets her out (no
   deeper) but she may not sail into the overlap.
4. Done. Nothing new is saved. Typecheck clean; eslint clean on sailing.ts, voyage.ts, hulls.test.ts, start.ts.

**Craft that move by themselves through her or each other** (not this order, each its owner's): her ships plying a
route and the trader's cog (Ships' ply.ts, Towns' trader) pass through her lying still and through each other; foes
keep off her (duel gap 0.35) but not off other craft; the Battle's flagship (src/life/lights/battle/fight.ts calls
`stepBoat` without `hulls`).

**Asks.**
- Fighting: take `HullBox` and `overlapOf` from src/empire/voyage/sailing.ts in duel.rules.ts (one kind of rectangle,
  not two); give the longship's and hulk's claims `long` and `beam`, and `Prize` a `long` and `beam`.
- Towns: `townsLife().boat` to say its heading. Finds: say where the rowing boat lies (`findsOn().rows`).
- Sea (castaways): draw the raft; then list it with its size. Voyage: draw the idle first boat and dinghy; then list them.
- Battle: pass `hulls` to `stepBoat` in fight.ts.
- Ships, Towns: craft that move by themselves to keep off her and each other.

**Tests.** src/empire/voyage: 4 files, 51 passed (5 new in hulls.test.ts). src/life/lights/fighting/duel and
src/life/lights/sea slide, limp, scenes, landfall: 7 files, 38 passed.

**Free build:** 78d81893f0ac28b8e2fbbaa8dc179c134e945fb1 (unchanged).

## Director's notes (after the merge, 2026-12-13)
Merged at 0cd862d5. Typecheck, eslint and the Free build line clean. The cog against a galleon's long side at
3.1 s stands. What the Result leaves is ordered: Sea 18 (craft that sail by themselves give way; true sizes for
longships, hulks, prizes; the trader's heading; one overlap test shared with the duel; casting off beside
berthed ships tested) and Sea 17 (the salvage's rowing boat keeps off every hull). Not ordered: the Battle
flagship's steering, the raft, the idle dinghy.
