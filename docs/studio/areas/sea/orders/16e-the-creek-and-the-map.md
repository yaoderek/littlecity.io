# 16e the creek take-on, and the map's sea            (fix card, by eye)
Model: Opus   Branch: studio/sea/16e-the-creek-and-the-map   From: lights/main at 4f47adcc or later
Starts: now. Browser: yes (one of two; Fighting 03b runs beside on 5338). About 70 turns: stop at 90.

## Why
16d (read its Result and after-merge note) left two things. On seed 12 the guide's pier for the take-on lands in a
narrow creek (built at 70,64–66 in `ready=take-on`); on E, `comeAlongside` says yes, then `alongside` fires with ok
false at 67.4,63.5 and she lies four columns off while the crates hang at her yard. And on the map (M), seed 7's
Haverstock sits in a dark plum ring: the explored sea's dark water drawn on the map.

## What the player gets
On seed 12 she comes alongside the pier the guide marks and takes on her apples as on seed 7. The map's sea round a
town is the map's own sea colour.

## Done when
Seen in the built game at 1440 × 900, each picture opened, in `.context/sea-16e/`. A commit after each line.
1. **The pier she can reach.** The guide's run (`herRuns` / `pier-run.ts`) never offers a run whose berth her hull
   cannot come alongside (test it the way `alongside` will: her hull, her turn). On seed 12 the run moves to one she
   reaches; seed 7's run stays where it is (no change there: check its cells before and after). `ready=take-on` on
   seeds 12 and 7: `take-on-12-e.png`, `take-on-7-e.png`, each after E, her alongside, the crates on her deck.
2. **A unit test for `ready=take-on`** on seeds 7 and 12: the pier stands, E brings her alongside (ok true) within
   the time a player would wait (say 20 s of frames).
3. **The map's sea.** `before-map-7.png` first. No dark plum ring round a town on the map; explored sea on the map in
   the map's own colours; the helm's dark water (Sea 03b's wine and plum) untouched. `map-7.png`, `map-12.png`.
4. Targeted tests (`src/life/lights/sea` with `solid-check.test.ts` whole, `src/empire/voyage`, `src/app/ready`'s
   ships test, `src/render/mapmarks.test.ts`), typecheck, eslint on your files, the Free build line unchanged. Old
   saves load; worlds already made stay the same.

## Yours to touch
`src/life/lights/sea/**` (the pier search, the take-on and its scene), the pier part of `src/ui/lights/guide/**`,
the map's drawing of explored sea (`src/render/mapmarks.ts` and what draws the map's water, Empire only).
`src/empire/voyage/alongside.ts` only for a fix the pictures prove, named in the Result.

## Read
`docs/studio/HOW-TO-WORK.md`. `16d-the-ways-seen.md` (Result, after-merge note), `16c-her-pier-in-sight.md` (Result),
`19i-the-pier-search-in-slices.md` (Result).

## Not in this order
The seed 7 give behind rock pillars, the salvage boat's oars. "Make them happy" in the route scene's goal card.

## Result   (the builder fills this in, then stops)
