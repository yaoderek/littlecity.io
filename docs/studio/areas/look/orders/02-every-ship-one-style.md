# Look 02 Every ship in one style, high quality, sails that fill      (core)
Branch: `studio/look/02-ships`   Worktree: `prague/.context/wt-studio-look02`   From: lights/main (latest)   Port 5395.
Model: Opus 5.5. No hard turn cap; the highest quality bar; commit after each unit, no attribution lines.

## Derek (2026-12-16, his words)
"All the boat textures are okay, but not really fantastic. The sails on the different boats don't billow in the wind;
only the starter boat billows. I want all the textures to be pretty consistent: all the boats should come out of the same
style, but they should all be very high-quality assets; they should all look pretty good."

## What the player gets
1. **One ship style** for every craft in Empire, hers and the enemies': the Hope (Look 01's redraw is the reference: the
   Free game's boat kit, cream/blue paint, clean ink), the skiff, cog, pathfinder, frigate, galleon, the Red Sails' brigs,
   the Grey Court's frigates and ship of the line, the sloop, the longships, the hulk, the settlers' skiff, the trader, and
   the Iron Fleet's ironclads if World 13 has merged (else leave a note). Each: a proper hull shape (sheer, bow, stern,
   tumblehome for the big ones), planking and wales, gun ports where they have guns, rigging that reads, flags; each
   faction its livery (hers blue and cream; Red Sails red and cream stripes; Grey Court slate and white; Iron Fleet iron and
   rust and brass). Judge side by side at 1x from the builder's view and at the helm, and against the Free game's boats.
2. **Every sail fills** (Look 01's `billow.ts` / `canvas.ts`: today only the starter boat billows, by Derek's eye): every
   ship's every sail, hers and enemies', bellies with the wind under way, flutters, luffs when slow or head to wind;
   square sails, lateen and fore-and-aft alike.
3. Upgrades (Slice 05b bands, guns, bigger sails) and equipment (Sea 29: nets, lamps, long barrels, mortar, if merged) sit
   right on every hull.
4. Cheap: shared materials, instancing where many; frames and memory at ×2 no worse with a fleet battle in view.

## Read first
`docs/studio/HOW-TO-WORK.md`, `STUDIO.md` §3; Look 01's order and Result, Slice 05b's, Fighting 15/16's (enemy ships);
`src/parts/actors/ships/`, `src/parts/lights/hope.ts`, `src/life/lights/ships/`, `src/life/lights/sea/canvas.ts`.

## Hard requirements
Free build unchanged (`78d81893…`; the Free game's own boats untouched), `tools/free-graph.test.ts` passes. A lineup
picture of every ship side by side (builder's view and helm), before and after; frame sequences of sails filling and
luffing on a frigate and an enemy brig; in `.context/look-02/`, opened. Targeted tests; typecheck via
`tools/turn.sh heavy npm run -s typecheck`. Other agents beside you: never touch their worktrees; small edits to shared
files said in the Result. Write the Result.
