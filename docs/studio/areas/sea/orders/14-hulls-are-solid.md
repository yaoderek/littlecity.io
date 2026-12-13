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
