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

Branch studio/home/06b6-the-ripe-arrow. Commits: a91a5432 (ripe scene), 54991cf8 (arrow above the bubble), 4a1f7de4 (bubble lit at night), 23215161 (ripe note only over a drawn bubble), then this Result.

Look first (before-day.png, before-night.png, seeds 7 and 12, new scene `?empire=new&ready=ripe`, add `&at=night`). By day the arrow stood below or beside the bubble because the target was the cell at height 1.5, while the bubble hangs above 1.9. It could also point at a crop that was being gathered, which is still in `e.ripe()` but has no bubble. That was 06b5's 51 s stall at a bare tree on seed 12. At night the card was unlit and took the night grade, so it showed dark violet outside the firelight.

Done and seen:
- arrow-day.png: the arrow targets the bubble's drawn top (`ripeTop` in ripe.system.ts) and stands 8 px clear above it.
- bubble-night.png: the card and its pop are drawn self-lit (TOKEN, like the gold coin), so they keep their white with a soft halo at night.
- Seed 12, timed as 06b5 did (first-sale scene, warp 4, bot to the raised Flag; log in .context/home-06b6/e12b.log): every ripe note had an arrow and cleared in 2 to 13 s, under 45 s. The Flag went up at 390 s, against 441 s before.

Still wrong:
- Near lit windows the night bubble reads warm cream, not white, because of the lamp tint.
- Its ink outline is faint at night.
- After a tap with Auto in hand, a pale ghost of a House shows under the pointer. That is the existing hover preview.
- The ripe note still trades places with chain-save and town-homes as bubbles come and go.

Tests: src/ui/lights/guide, ripe.test.ts and the new scene test pass (91 in 6 files). tsc and eslint are clean on my files. The digest prints 78d81893…. No new player lines; old saves are untouched.

Shared file: src/life/lights/ripe.system.ts, a *.system.ts, was edited as the ripe bubble's drawing (TOKEN params, a `top` in drawnAt, the `ripeTop` export).

## Director's notes (after the merge, 2026-12-14)
Merged at faa0fb4c (the Free build line, typecheck, eslint clean; guide, ripe and home scene tests pass). Seen by
the director: `arrow-day.png` (the arrow stands clear above the bubble) and `bubble-night.png` (the bubble lit at
night, easy to find): right. The edit to `src/life/lights/ripe.system.ts` is Empire's and stays. Left for fix
cards: the pale House hover ghost after taps with Auto in hand (a visible bug), and the ripe note swapping places
with other notes as bubbles come and go. The night bubble's cream near lit windows and its faint outline stand.
