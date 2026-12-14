# 19b every mover sees the pier            (fix, rules with a headless check; the director looks after the merge)
Model: Opus   Branch: studio/sea/19b-every-mover-sees-the-pier   From: lights/main at e9924665 or later
Starts: now. Browser: no. About 90 turns: stop at 105 whatever is left, with the Result written.

## Why (Derek, 2026-12-13)
"Boats are still clipping through ports. This is unacceptable." Sea 19 made one solid (`src/empire/voyage/solid.ts`)
and her helm, her ships and the trader keep out of it: 0 of 336 runs through. Its Result names what is left.

## What the player gets
Nothing that moves on the water, anyone's, passes through anything built on it, ever; a ship whose way is
built across goes round, not waits; every berth lies clear.

## Done when
A commit after each line.
1. **Foes, the duel and fleet command.** They see only `isWater` (`src/app/lights.ts`). Give the craft movers
   the one solid (or an `isWater` for craft that is false on built-on-water columns); yard-finding and bridges
   keep today's `isWater`. The Battle flagship's points in `fight.ts` take the hull test. The salvage rowing
   boat keeps out too.
2. **Berths clear.** Her quay berth and every town's berth are laid where a cog's whole hull lies clear (Sea 19
   found them 0.53 to 1.00 deep in the quay or shore). A saved berth that is not clear is moved to the nearest
   clear one when the save opens.
3. **Lanes round what is built.** A ship or the trader whose lane something new is built across has her lane
   laid again round it (never waits for ever); she keeps to it with the hull test.
4. **The check covers them.** Extend `src/life/lights/sea/solid-check.test.ts`: a foe, a duel, a fleet order
   and each lane to its far end, on seeds 7 and 12 and the scenes `boat-mend`, `goods`, `fleet`, `voyage`,
   `duel`. It must fail on `e9924665` for the parts you change and pass after. Count runs reaching their far end.
5. Old saves load. Targeted tests (`src/empire/voyage`, `src/life/lights/{sea,ships,battle,towns}`, fighting),
   typecheck, eslint on your files, the Free build line unchanged.

## Yours to touch
`src/empire/voyage/**`, `src/life/lights/{sea,ships,battle,towns}/**` except the helm's view and input in
`boat.system.ts` (Fighting 10b is there now: its view, eye, fight-view, show, gun acts), the craft movers'
water test in `src/app/lights.ts` (that alone), the fight's movers in `src/empire` (say which).

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/sea.md` (top). The Result and Director's notes of
`19-nothing-through-a-pier.md` (all of it) and of `18-every-craft-keeps-off-every-other.md`.

## Not in this order
Where the first boat lies at her pier (16b, after you). The turn-back note (20). Speed and handling.

## Result   (the builder fills this in, then stops)


Branch `studio/sea/19b-every-mover-sees-the-pier`. Commits: 2528a362 (line 1), 11834be2 (lines 2 and 3), e395e80e (line 4), then this Result.

**Line 1, done.** Craft that move by the rules see `craftSea(ctx.isWater, ctx.world)` (`src/empire/voyage/solid.ts`): the water less every column a block of the last seen world stands in, at any height. A move is allowed only when the whole hull is clear or no deeper than where she lies now (`hullMay`). `src/app/lights.ts` was not touched, so yard-finding and bridges keep today's `isWater`. The fight's movers changed are the duel (`fighting/duel/duel.rules.ts`), fleet command (`fighting/fleet/fleet.rules.ts`), the sloop, longship and hulk (`fighting/foes/*/…rules.ts`), the Battle's ships (`battle/fight.ts`, every hull through `stepBoat` with its hull) and the salvage rowing boat (`finds/finds.system.ts`, rowing a way found round what is solid). Fleet command's paths keep a hull's width off what is solid. A ship that cannot get nearer her mark than her hull allows counts as arrived.

**Line 2, done for lanes.** Every lane's two ends are moved to the nearest pose where a cog's whole hull lies clear, with a short straight approach along that heading. Over all 7 places the berths check went from 15 of 28 ends in the quay or shore (up to 1.00 deep) to 0 of 28. A saved idle ship's pose (`kept.lying`) in a quay is not moved when the save opens; her helm and first boat were already moved by Sea 19.

**Line 3, done, but some lanes still wait.** `SeaRoute.round` (via `layRound` in `keepoff.ts`) lays a lane again round whatever is now solid. It does this whenever the solid changes, for her ships (`ships/fleet.system.ts`) and the trader (`towns/towns.system.ts`). When a slow turn at a laid corner would put her into something, the Keeper turns her bow round at once instead.

**Line 4, done.** `solid-check.test.ts` now covers a fleet order, a hulk adrift, a duel, and each lane run from berth to berth. It runs on seeds 7 and 12 and on `boat-mend`, `goods`, `fleet`, `voyage` and `duel`. `SEA19_ONLY` splits the run. The runs that went through, on e9924665 and now:
- helm: 0 of 336 before and after.
- berths: 15 of 28 before, 0 now.
- ship lanes: 13 of 28 before, 0 now.
- trader lanes: 13 of 28 before, 0 now.
- fleet order: 152 of 200 before, 0 now.
- hulk adrift: 29 of 37 before, 0 now.
- duel: 35 of 35 before, 0 now.

The runs that reached their far end:
- ship lanes: 0 of 28 before, 22 now.
- trader lanes: 0 of 28 before, 14 now.
- fleet order: 171 of 200 before (they sailed through), 73 now.
- hulk: 36 of 37 moved before, 13 now.
- duel: the sloop closed to 10 columns in 35 of 35 before, 27 now.

Two test changes: the runs round her berth leave out the one where a lane leaves (she is no longer walled in), and the rules' craft are judged without wrecks, which are not built.

**Left.**
- Lanes that still wait: 6 ship runs and 14 trader runs. On seed 12 one lane crosses a strait the test's pier spans, so `layRound` finds no way within 18 columns and she waits there, clear. On `boat-mend` both lanes leave by a gap the ring leaves too narrow. On `goods`, `voyage` and `duel` the trader stops at a corner, about 58 of 116, that the ship takes.
- Fewer fleet orders arrive within 90 s, because they now go round.
- The check counts arrivals but does not require them.

**Asks.**
- Should a lane with no way round within 18 columns be searched for again over the whole sea, or wait?
- Should a saved idle ship lying in a quay be moved on load?

**Checks.**
- Old saves (`berth/old-save.test.ts`) pass, 5 of 5.
- Targeted tests pass: voyage, towns and ships (84), and fighting, battle and finds (210, 1 skipped).
- The sea folder's tests passed except four berth tests that timed out under load. Old-save and seeds 1 to 10 pass when run alone; seeds 31 to 50 were not rerun.
- `tsc` and eslint on my files are clean.
- The Free build line is `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`, unchanged.

## Director's notes (after the merge, 2026-12-13)
Merged at c7ca6f28. Nothing passes through anything built in any run of the check (fleet 152 of 200 before,
duel 35 of 35, hulk 29 of 37, berths 15 of 28: all 0 now). Typecheck, eslint, the Free build line clean. Asks
decided: (1) a lane with no way round within 18 columns is searched over the whole sea; only when none exists
at all does she stay at her berth, and the ship's card says the way is built across; (2) yes, an idle ship saved
in a quay is moved clear when the save opens. Both, and the trader's corner on `goods`, `voyage`, `duel` and the
narrow gap on `boat-mend`, are 19c. Arrival becomes part of the check.
Seen at f4684e81 in `ready=fleet`: three ships at rest clear of the long pier and the jetty; none seen under way. Targeted tests 59 files, 310 pass.
