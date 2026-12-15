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
- **To Slice 01b (lighthouses' rules):** the Colossus's light must not be lit while a gun stands. The test to put on
  Slice 01's E is `gunsStanding(ctx, 'colossus') === 0`, from `src/life/lights/fighting/wonder-guns/wonder-guns.rules.ts`.
  I have not wired it, because the lighthouses' rules are not mine.
- **Dead salvage code to delete (main.ts and *.system.ts are not a card's to edit):**
  - `finds.system.ts`: the rowing boat, the davit, the heave-to and its road.
  - `main.ts`: the Esc salvage recall.
  - The voyage's tow and raise.
  Nothing reaches them since item 3 rewrote `salvage.act.ts`.
- **Fleet area (`empire/voyage/keepoff.ts`):** `wayRound` has no budget. When a ship's point cannot be reached, it
  searches the whole field every tick: 2.5 s frames by the Colossus. My fix keeps a land foe's station on water she
  can reach (`fleet.rules.ts` `stationOn`), but any other unreachable point would stall the same way. Two more fleet
  notes:
  - Even now, the fleet's pathing is about 10% of the main thread while four ships close on a shore battery.
  - In the fleet API, `drop` and `add` do nothing (the scene used them, uselessly).
- **Camera / render (Slice 01b):** in the headless browser, the helm's eye view opens low and cut off. Each picture
  needed four wheel notches out and a cursor-look turn. A horizontal cut line across the lower screen shows in most
  shots (see `blast.png`).

## Result   (the builder fills this in, then stops)
Commits on `studio/slice/02-one-blast`:
- `97f9d59a` item 1
- `ae9a98ad` item 2
- `b306c863` item 3
- `2aab07bb`: her fleet's station on a gun tower, wreckage floating off a tower's shore, bigger rafts, and the guns'
  scene laying all her ships astern

1. **Her cannonball is a blast** (`fighting/blast/`).
   - Her ball flies an arc (`arc.ts`) and comes down on the first block it meets, or else on the water. Where it
     lands on blocks, the Free game's mischief blast goes off: `blastNow`, power `SHOT.power = 1.5`.
   - Blast size for her long gun: power 1.5. Any ship within 1.4 columns of it takes one hit.
   - Shots at sea hit ships as before, and the Red Fort's meshes keep their own hits.
2. **The Colossus's guns** (`fighting/wonder-guns/`; towers in `colossus.ts`).
   - Four stone towers with a cannon on each, either side of the harbour mouth.
   - Each is an armed foe: reach 18, lays in 2.4 s, reloads in 6 s. It fires the same blast at her.
   - A tower whose top storey is rubble has lost its gun. Its cannon is knocked down with a small blast (0.5).
   - `gunsStanding(ctx, wonder)` says whether any gun still stands (see Asks).
   - `ready=colossus-guns`: her galleon at the helm within her reach of the west tower, every other ship astern.
3. **Wreckage** (`fighting/wreckage/`).
   - It is left by a foe's ship sunk, a ship of hers sunk, or a gun tower fallen. A tower's wreckage floats off to the
     nearest water within 10 columns.
   - It floats 60 s. Any ship of hers within 2.4 columns takes it at once. The gold and blocks go to her store, the
     coin and blocks rise from where it floated, and "+N gold" passes (`wreckage.took`, in all nine languages).
   - Worth: a gun 50 gold and 6 blocks; a foe 30 and 3; hers by kind (galleon 45 and 8).
   - The salvage boat, the tow and the heave-to are gone from `salvage.act.ts`. The dead code they leave is listed
     under Asks.
4. **Her sunk ship is gone**, she is home, and she buys another. This holds: the duel tests pass.

**Frame time during a blast** (1440 × 900, colossus-guns, guns firing, her cogs closing):
- Before her shot: median 16.7 ms.
- The 2 s after her ball breaks tower 0: median 16.7 ms, 95th 33.3 ms, longest 50 ms.
- The 2 s after that: longest 16.8 ms.
- Before the fleet fix, the same blast gave a 2.5 s frame. The profile showed it was all fleet pathing round the
  towers (see Asks), not the blast.

**Tests:**
- `blast.test`, including "her ball laid past a tower at range comes down on the tower, and the blast breaks it".
- `wreckage.test`, including "sailing through wreckage adds its gold and blocks to her store at once".
- `wonder-guns.test`, `acts.test` and the duel tests.
- The fleet tests: `fleet`, `fort-play`, `fort-hulls`, `hulls`, `old-fight`, `pier-helm` and `fleet.scene`.
  `fleet.sizing` (300 seeds against longships on water) was not run: it does not reach the land-foe change.
- 13 touched scenes opened on seed 7: colossus-guns (four guns standing), colossus, colossus-under, duel, duel-lost,
  duel-two, fleet-command, fleet-fort, gun, gun-chase, red-fort, squads-fort and wreckers-rock.
- eslint and tsc are clean. The Free line is unchanged (`78d81893…`).

**Pictures** (`.context/slice-02/`, each opened):
- `blast.png`: her ball breaking the west tower by the Colossus's leg, with dust and dark chunks in the air.
- `tower-falls.png`: one place before and after. On the left, the tower and its cannon; on the right, dust and
  chunks where they stood.
- `guns.png`: the guns' balls in the air over her galleon and cogs in the harbour mouth, and gun tower 3 standing
  east of the leg. The two towers in reach of her are behind the legs in every view the headless helm camera gives.
  So this shows their fire, not a muzzle.
- `pickup.png`: one raft taken, "+50 gold", the coin rising, and a second raft afloat by her bow. The script laid
  both rafts ahead of her (`leave`), then she sailed through the first.
