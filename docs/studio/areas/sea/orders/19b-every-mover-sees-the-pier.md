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

