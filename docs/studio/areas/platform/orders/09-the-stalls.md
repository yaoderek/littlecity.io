# 09 the stalls            (fix, by measure)
Model: Opus   Branch: studio/platform/09-the-stalls   From: lights/main with Platform 08 merged
Starts: when a browser is free and the first ten minutes' orders are not waiting for it. Browser: yes
(short measured runs only). About 100 turns.

## What the player gets
The game does not hitch. A ship setting out, the first dawn, a scene opening and a hulk sinking each pass
without a frame she can feel, and an edit to a town with chains keeps its room to grow.

## What has been measured (each by a different agent; measure again before you mend)
- A ship sets out: one frame of 60 to 100 ms. `stepShip` (`src/life/lights/ships/fleet.system.ts`) →
  `planDeparture` → the sea graph in `src/rules/life/ship-routes.ts` (Platform 02's Result, line 92 on).
- The first dawn on seed 7: the `harbour` step (`src/life/ships/harbour.system.ts`) takes 97 ms at sky
  455 s and 41 ms at 469 s, most likely a ship's visit beginning (Home 05d's Result).
- A scene opening: 180 to 230 ms of stalls before anything is done. Never looked at.
- A hulk sinking: one frame of 47 to 84 ms (Sea's and Fighting 02b's Results).
- An edit with chains costs 3.68 ms of the 4 allowed (`npm run perf:edit`).

## Done when
- For each of the first four: the cause named in a sentence, and on seed 7 in the built game, with
  `--vsync`, no frame over 33 ms in that moment, measured three times (the numbers in the Result). Where
  a cause cannot be mended inside this order, say what would mend it and move on.
- An edit with chains costs 3.0 ms or less, or the Result says what the 3.68 is spent on and what it
  would take.
- **Free build does not change.** `ship-routes.ts` and `harbour.system.ts` are Free build's too: the
  same answers, sooner or spread over frames, never different ones. The Free build line prints
  `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`, and Free build's own ship tests pass.
- The other helm checks (`jobs.frame.active === 'helm'`) move to `atHelm()` (Platform 07's ask).
- Targeted tests for what you touch, typecheck and eslint on your files.

## Yours to touch
`src/rules/life/ship-routes.ts`, `src/life/ships/harbour.system.ts`, `src/life/lights/ships/fleet.system.ts`,
the scene opener in `src/app/ready/**`, the sinking's drawing where the frame is lost; the helm checks.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/platform.md` above its Log. Platform 02's Result (how
the freeze was measured; `perf.mjs` without `--vsync` shows false stalls).

## Not in this order
New drawing, new rules, any number the player meets. The Windows shader freeze (mended, live).

## Result   (the builder fills this in, then stops)
