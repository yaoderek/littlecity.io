# 19c every lane gets there            (fix, rules with a headless check; the director looks after the merge)
Model: Opus   Branch: studio/sea/19c-every-lane-gets-there   From: lights/main at c7ca6f28 or later
Starts: now. Browser: no. About 80 turns: stop at 95 whatever is left, with the Result written.

## Why
Sea 19 and 19b made everything built on the water solid to every craft: 0 runs through. But 20 of 56 lane runs
now wait for ever (6 of her ships', 14 of the trader's), and an idle ship saved in a quay stays there. A ship
that never arrives is as broken to the player as one through a pier.

## What the player gets
Every ship and the trader reach the far end of their lane, going round whatever she has built; if she has
walled a lane off entirely, the ship stays at her berth and its card says so.

## Done when
A commit after each line.
1. **Look first.** Name each of the 20 waiting runs from 19b's check and why it waits (the strait on seed 12,
   the narrow gap on `boat-mend`, the trader's corner halfway along a 116-column lane on `goods`, `voyage`,
   `duel`). In the Result before any code.
2. **The trader's corner.** She gets past the corner her own ship gets past (the trader's turn or her hull test
   differs: find it, make them one).
3. **The whole sea.** A lane with no way round within 18 columns is searched over the whole sea (cached; the
   search must not stall a frame: say the time on seed 12). Only when no way exists does she stay at her berth;
   her ship's card says the way is built across (a new line in nine languages, through `t()`).
4. **Gaps a cog fits.** Where 19b's check left too narrow a gap (`boat-mend`), find whether the test's pier or
   the lane is at fault; a real player's pier layout must leave the lane a way or say so (line 3).
5. **Saved in a quay.** An idle ship saved lying in a quay or a pier is moved clear when the save opens (as
   Sea 19 does for her helm). A test.
6. **The check counts arrival.** `solid-check.test.ts` fails when a lane run neither arrives nor is walled off
   with the card's line. Numbers before and after. Old saves load. Targeted tests, typecheck, eslint, the
   Free build line unchanged.

## Yours to touch
`src/empire/voyage/**`, `src/life/lights/{ships,towns}/**`, `src/life/lights/sea/solid-check.test.ts`, the
ship's card's line (say where it lives).

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/sea.md` (top). The Results and Director's notes of
`19-nothing-through-a-pier.md` and `19b-every-mover-sees-the-pier.md`.

## Not in this order
Where the first boat lies at her pier (16b). The salvage (17). Speed and handling.

## Result   (the builder fills this in, then stops)


## Director's notes (after the pause, 2026-12-14)
Line 1 is good. A fresh agent carries on from this Result on the same branch (lights/main merged in first).
Decided: at a corner where a slow turn would touch, she brings her bow round in place before she stays put
(never wait for ever where turning works); the search never lays a hairpin (a lane doubling back on itself
is laid again); the strait is line 3. Ask: yes, `src/app/main.ts` may hand the shipyard card each ship's
"way built across" state, a few lines only; `src/ui/lights/shipyard.ts` and `ships/way.lines.ts` are yours.
