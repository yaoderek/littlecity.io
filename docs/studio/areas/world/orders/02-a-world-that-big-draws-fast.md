# World 02 A world that big draws fast: streaming and far silhouettes      (core)
Model: Opus   Branch: studio/world/02-draws-fast   From: lights/main
Browser: yes, one, port 5373. World 01 (the chart and wonders) runs beside on 5371 and owns `src/world/big/`. About
130 turns, stop at 150.

## Why
Read `docs/studio/FIRST-PRINCIPLES.md` first. The Empire world becomes 512 a side with ten or more wonders of
thousands of blocks each (World 01). Derek: "you might need dynamic rendering because otherwise, if you're loading in
a giant world like that, it might like crash the computer". Design for it now, before the wonders are all in.

## Build
1. **Measure first.** A test world (yours, under `src/render/testing/` or a scene): 512 a side with eight showcase
   builds stamped in as stand-ins (any from `server/showcase-*.ts`). Measure frame time, draw calls, GPU memory and
   load time at her helm and from above, today. Write the numbers under Result.
2. **Stream it.** Only what is near her is built as full blocks; chunks build as she comes near and are freed as she
   goes, without a hitch at the helm (no frame over 50 ms while sailing at full speed). Far wonders are drawn as a
   cheap silhouette (a low-detail mesh or impostor) so they are seen from across the sea through the mist; the mist
   hides the swap.
3. Same numbers after. Goals at 1440 × 900 on this Mac: 60 fps at the helm, load under 5 s, memory flat over a
   two-minute sail across the whole world.
Choose the method yourself (chunked meshes, LOD, instancing, impostors); say what and why under Result. The Free
game's rendering must not change: anything new is used by the Empire only, and the Free line
`78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` stays.

## Not yours
`src/world/big/` (World 01's). No game mechanics.

## Done when
The numbers before and after; pictures in `.context/world-02/`: `far.png` (three wonders' silhouettes from the
helm), `near.png` (one up close, full detail), every one opened. Targeted tests, eslint on your files, every-scene on
seed 7 for the Empire scenes. A commit after each line.

## Asks

## Result   (the builder fills this in, then stops)
