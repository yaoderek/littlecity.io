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
