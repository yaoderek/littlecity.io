# 06b6 the ripe arrow            (fix card, by eye)
Model: Opus   Branch: studio/home/06b6-the-ripe-arrow   From: lights/main at b5385c06 or later
Starts: now. Browser: yes (the only one; Derek plays on this Mac). About 50 turns: stop at 70.

## Why
Home 06b5's builder left two things (its Asks, item 2): the guide's arrow for a ripe thing (a good ready to
take) sits under its bubble instead of pointing at it, and the bubble does not show at night, so on seed 12 the
player stalls 51 s not knowing where to tap.

## What the player gets
At any hour the ripe thing's bubble is seen, and the guide's arrow points at the bubble, clear of it.

## Done when
Seen in the built game at 1440 x 900, each picture opened, in `.context/home-06b6/`. A commit after each line.
1. **Look first.** `ready=` the ripe step by day and by night on seeds 7 and 12: `before-day.png`,
   `before-night.png`, a line each on what is wrong and the cause.
2. **The arrow points at the bubble**, standing above it, never covering it: `arrow-day.png`.
3. **The bubble is seen at night** as by day (the same look; lit, not hidden by the dark): `bubble-night.png`.
4. **The stall.** Seed 12's ripe step timed again (the same way 06b5 timed it): under 45 s, said in the Result.
5. Targeted tests (`src/ui/lights/guide`, the bubble's own folder), typecheck, eslint on your files, the Free
   build line unchanged. Any new player line through t() in nine languages.

## Yours to touch
The guide's ripe target in `src/ui/lights/guide/**` and the ripe bubble's drawing and css (find them; name them
in the Result). Nothing in `src/empire/voyage`, `src/life/lights/fighting` or `src/life/lights/sea`.

## Read
`docs/studio/HOW-TO-WORK.md`. `06b5-the-chains-loose-ends.md`: its Result and every Director's note.

## Result   (the builder fills this in, then stops)
