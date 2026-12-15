# Slice 02 One blast: the cannonball is a bomb, wonders' guns fall, wreckage is picked up   (core)
Model: Opus   Branch: studio/slice/02-one-blast   From: lights/main (World 03 merged)
Browser: yes, one, port 5379. Slice 01b runs beside on 5377 and owns the UI's cards and lines, the camera, the mist,
`src/life/lights/lighthouses/` and `home/`. About 130 turns, stop at 150.

## Why
Read `docs/studio/STUDIO.md` section 0 and `docs/studio/FIRST-PRINCIPLES.md` (the primitives). Derek: "when you shoot a
cannon, it should just be like a bomb explosion. So this would allow it to generalize to blowing up a building ...
if I shot a bomb out of a cannon, it could blow up buildings. And that's a good mechanic that's fun."

## Build, in this order
1. **Her cannonball is a blast.** Where her shot lands on blocks (any: a wonder, a town, her own), it makes the Free
   game's mischief blast there (`src/life/mischief/engine.ts` `blast`, `src/world/damage.ts`): blocks crack, break
   and fall as rubble with flying chunks, smoke. A ship within the blast takes a hit (the existing hits; enough and it
   sinks). One blast size for her long gun; say it under Result. Shots at sea still hit ships as today. The Red
   Fort's meshes keep their own hits.
2. **Guarded wonders have guns of blocks.** The Colossus (its chart slot is guarded) gets gun towers of blocks round
   its harbour, each a block tower with a gun on top. A gun fires the same blast at her ship in reach. A tower blasted
   to rubble, its gun is gone. While any gun of a wonder stands, its light cannot be lit (Slice 01's E); all gone, it
   can. `ready=colossus-guns` (her galleon and fleet off the harbour, guns firing).
3. **Wreckage is picked up.** A sunk ship (hers, a foe's) and a fallen gun tower leave floating wreckage on the
   water for a minute. Sailing through it adds its gold and blocks to her store at once: the coin, "+N gold" as a
   passing line. Delete the salvage boat, the tow and the heave-to; the old salvage scenes open on this.
4. **Her sunk ship is gone**, she is home, she buys another (already so after Fighting 12: check it holds).

## Not yours
UI cards and lines' rules, the camera, the mist, lighthouses' rules (Slice 01b's). The wonders' shapes (only add the
Colossus's gun towers, in its wonder file). Free line `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` unchanged (the
mischief engine is the Free game's: use it, don't change its behaviour). Nine languages for anything said.

## Done when
Pictures at 1440 × 900 in `.context/slice-02/`, every one opened: `blast.png` (her shot breaking a wall, chunks in the
air), `tower-falls.png`, `guns.png` (a gun tower firing at her), `pickup.png` (wreckage and the "+N gold" line).
Frame time during a blast. Targeted tests (one: a shot on a block tower at range breaks it; one: sailing through
wreckage adds to the store), eslint, every-scene on seed 7 for scenes you touch. A commit after each line.

## Asks

## Result   (the builder fills this in, then stops)
