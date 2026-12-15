# Slice 01 Sail to a wonder and light it: the plain journey      (core)
Model: Opus   Branch: studio/slice/01-sail-and-light   From: lights/main (World 01, 02 merged)
Browser: yes, one, port 5377. World 03 runs beside on 5375 and owns `src/world/big/wonders.ts` and new wonders in
`src/life/lights/wonders/`. About 130 turns, stop at 150.

## Why
Read `docs/studio/STUDIO.md` section 0 and `docs/studio/FIRST-PRINCIPLES.md` first. Derek: "If I just press E and the
lighthouse turns on, that's good enough for me. As long as the gameplay makes sense and it works." And the wish
bubbles: "why is it a pink thought bubble ... a picture of a fish on it. I click it, it does nothing." The world is
built first (World 01, 02); this makes the journey to it plain.

## Build, in this order (stop where the turns run out; say what is left)
1. **E lights a lighthouse.** At any unlit lighthouse a tag "Light it · N gold" (E, Platform 13's `actTag`). E with
   the gold: it lights at once (the existing lighting moment, the mist clears round it). Without: a passing line
   "Need N gold". A guarded one cannot be lit while its guards stand (the existing rule). Delete, code and lines and
   scenes: casks, Carry up, the block price, the oil, the Dry Lamp, the carrier who carries the cask up. Old ready
   links of those open on the plain version. Old saves load (a half-carried price is simply unlit).
2. **The wonders' lights start dark** and are lit the same way (World 01 made them count as lit). Their prices grow
   outward on the chart.
3. **No wish bubbles.** The thought bubble over a home with a good's picture goes: bubble, tap, and its lines in the
   logbook and guide. What it gated is ungated. Then every icon over anything in the first ten minutes either does
   something visible on a click or goes. List what is kept and what a click does, under Result.
4. **The camera near a wonder**: at the helm within reach of a wonder, the view pulls back and up so the whole of
   it shows (World 01's `tree-helm.png` showed only the trunk), and eases back when she sails off. No snapping
   (Derek hates the view snapping).
5. **Far wonders over the mist**: from home and from the open sea, the wonders' silhouettes stand clear above the
   mist (World 02: "far wonders show through it only at their tall tops"). They are why she sails. Keep the warm
   mist's look (`STUDIO.md`, the Sky aesthetic); only let the tall shapes through.
6. **The old Great Lighthouse** and the generated far islands in the 256 corner: the Great Lighthouse moves to its
   chart slot (448, 448); `CHAIN.map` in `tuning.ts` follows the chart.

## Not yours
The wonders' builds (World 03's). Free line `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` unchanged. Lines in nine
languages for anything said.

## Done when
Pictures at 1440 × 900 in `.context/slice-01/`, every one opened: `light-e.png` (the tag at a lighthouse),
`lit.png` (just lit), `home-far.png` (from home, wonders over the mist), `tree-helm.png` (the camera pulled back,
the whole tree), `town.png` (the first town, no wish bubbles). A scene `ready=light-it` (her ship at an unlit
lighthouse with the gold). Targeted tests, eslint on your files, every-scene by seed (7, 1, 12, 23) for the scenes
you touch. A commit after each line.

## Asks

## Result   (the builder fills this in, then stops)
