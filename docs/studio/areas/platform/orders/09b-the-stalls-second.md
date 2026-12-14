# 09b the stalls, second            (fix, by measure)
Model: Opus   Branch: studio/platform/09b-the-stalls-second   From: lights/main with 09 merged
Starts: when a browser is free. Browser: yes (short measured runs only). About 100 turns: stop at 130.

## What the player gets
The same as 09: no frame she can feel when a ship sets out, a scene opens, the first dawn comes or a hulk sinks.

## Done when
Read 09's Result first: what is mended, the numbers, the Traps. On seed 7 in the built game with `--vsync`, each
measured three times, the numbers in the Result. A commit after each line.
1. **A ship setting out under one frame** (no frame over 33 ms; 09 left 50, 33.3, 33.3): her way out planned over
   frames while she waits alongside (`src/life/ships/visit.ts`), or a search that stops once the nearest edge points
   are settled. Same answers: Free build's ship tests and the Free line hold.
2. **A scene opening**: the meshes in view built while the scene loads, not in its first frame (09: 250 to 333 ms).
   Say the first frame before and after; the loading may take longer.
3. **The first dawn and a hulk sinking**: a way to reach each quickly (a debug key, a scene, or `__lc`), then the
   measure; mend what is found, or name the cause and what would mend it.
4. **The helm checks**: `src/app/main.ts`'s two askers (`announce`, towns' `atHelm`) to `atHelm()`; the opening film
   still draws no horizon.
5. An edit with chains: what the 0.8 ms of the chains' dressing is spent on, in the Result; mend it if it is cheap.
6. Targeted tests for what you touch, typecheck and eslint on your files, the Free line unchanged.

## Yours to touch
As 09, and `src/life/ships/visit.ts`, the render's first build of a scene's meshes, the two askers in
`src/app/main.ts`, and whatever a scene for the dawn or the sinking needs in `src/app/ready/**`.

## Read
`docs/studio/HOW-TO-WORK.md`. 09's Result and after-merge note.

## Not in this order
New drawing, new rules, any number the player meets.

## Result   (the builder fills this in, then stops)
