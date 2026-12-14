# 06b8 the Flag scene true, and seed 7's moment seen            (card, by eye)
Model: Opus   Branch: studio/home/06b8-the-flag-scene-true   From: lights/main with 06b4 merged
Starts: when the browser is free. Browser: yes. About 50 turns: stop at 60, Result written.

## What the player gets
The Flag's moment, on every seed, ends with the town's name on its cream plate in view; and `ready=flag` opens
with its past behind it, as `ready=town` now does.

## Done when
Seen in the built game at 1440 × 900, pictures opened, in `.context/home-06b8/`.
1. **Seed 7's moment.** Planting the Flag on seed 7 brings the view to the Flag, so the name plate shows (06b4 saw the
   view stay on the boat at the far pier for 16 s). Find why seed 7 differs from seed 1 and mend it at the cause.
   `plate-7.png`, `plate-1.png`, `plate-12.png`.
2. **`ready=flag` has its past behind it.** The same `pastMarks` as `town()` in `src/app/lights-ready.ts`: no
   "Chapter 2: Staying" note, and the card never says "Repair the boat and relight a dead beacon" while the town
   gathers. `flag-7.png` at 2 s.
3. Targeted tests (the flag and town scene tests, `src/app/ready/every-scene` for seed 7), `src/ui/lights/lights.e2e.test.ts`
   once, typecheck and eslint on your files, the Free build line unchanged.

## Yours to touch
`src/ui/lights/flag-moment.ts` and its css, `src/life/lights/flag.system.ts`, the `flag` scene in
`src/app/lights-ready.ts`, `src/life/lights/home/scenes/**` (not the sweep).

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/home.md` (top). 06b4's Result and the director's notes after it.

## Not in this order
Rules. The world. Goods at a glance (06c).

## Result   (the builder fills this in, then stops)

Done.

- **Why seed 7 differed:** the planted Flag meets chapter 2's goal, so it is chapter 3 at once. On seed 7 the
  wreck has a way in to her pier, so the sea floats her round and eases the view to the tow
  (`src/life/lights/sea/start.ts` `stepTow`, about 1 s after the plant). The flag moment had already had its
  one ease, so the view stayed on the pier. The plate is drawn at the Flag, off screen. Seed 1's wreck has no tow
  way, so she is laid at her berth unwatched and the view stays put.
- **The mend (mine to touch):** in `src/ui/lights/flag-moment.ts`, as the banner starts up, if the view is more
  than 4 columns from the Flag and the player has not pressed, scrolled or keyed since the plant, it eases back
  once. A player who moved the view keeps it.
- **The goal card:** it would say "Repair the boat and relight a dead beacon" through the gather, because chapter 3
  has begun. It is now put away with the boat's pills under `.lc-flag-hush`, in `src/ui/lights/guide/guide.css`.
  That is the flag moment's css, where 06b4 put the hush. It comes back at the cheer.
- **`ready=flag`:** it gets the same `pastMarks`, the bought block and the taught wish as `town()`
  (`src/app/lights-ready.ts`). At 2 s the card reads "Pick the Flag from the tray and plant it", with no chapter
  note.
- **Pictures, at 1440×900, all opened and judged:**
  - `.context/home-06b8/plate-7.png`: Tidewell, at the cheer, the view back on the Flag.
  - `plate-1.png`: Marrow.
  - `plate-12.png`: Barrowby.
  - `flag-7.png`: 2 s.
  - `f7-12s.png`: the gather, the goal card away.
- **Tests:**
  - tsc clean; eslint clean on flag-moment.ts and lights-ready.ts.
  - Vitest unit: flag.test, town.test, guide-kept, lights-ready.test and scene.test, 23/23 passed.
  - All of `src/app/ready/every-scene`: 25/25 passed.
  - `src/ui/lights/lights.e2e.test.ts` (gpu): 2/2 passed.
  - The Free line is unchanged (78d81893…).
- **Traps:**
  - On seed 7 the gather is slow: 6 there only at about 15 s after the plant, so the raise often comes at
    GATHER_MOST. The plate shows about 19–22 s after load. Take pictures from about 23 s.
  - zsh rejects `grep --include=*.ts`.

**Asks**
- **Sea (`src/life/lights/sea/start.ts` `stepTow`):** while `flagOn(view.stage)?.phase` is set, hold the tow, or
  at least its `easeView`. The view would then never leave the Flag, and my second ease could go. On seed 7 the
  player now sees the view swing to the pier and back.
- **Sea, bubbles:** at the cheer on seed 7, the wreck's "Mend 150" pill sits at the screen's top-left edge, under
  the menu buttons (`plate-7.png`). World pills near the edge should keep clear of the HUD.

## After the merge (director, 2026-12-14)
Merged. Free line unchanged, typecheck and eslint clean, flag, home scenes, sea and guide-kept tests (40 files, 307)
pass. The Ask done on the trunk (`c3f02f48`): `stepTow` in `src/life/lights/sea/start.ts` waits while `flagOn` has a
phase, so the wreck is floated round after the moment, not in it. Seen on the preview, seed 7 `ready=flag`:
`d-flag7-2.png` (the card, the Flag in the tray), `d-flag7-24.png` (Tidewell on its plate, the crowd, the wreck still
on the beach). Still: at 9 s (`d-flag7-9.png`) the view has eased toward the pier with the Flag at the screen's
edge; find what moves it (the moment's gather view?) in a later card. The wreck's "Mend 150" pill under the menu
buttons at the cheer: also a card.
