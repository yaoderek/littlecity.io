# 08b the tide seen, and its keepsakes            (core)
Model: Opus   Branch: studio/home/08b-the-tide-and-its-keepsakes   From: lights/main at the Home 08 merge or later
Starts: now. Browser: yes, port 5349 (Fighting 06b runs beside on 5350). About 110 turns: stop at 140, Result written.

## Why
Home 08 made the tide's slot (`src/life/lights/home/visits/`, rules in `src/empire/lights/home/visits.ts`) and the
fire circle (`src/life/lights/home/moments/`). Seen in `ready=tide`: the barrel came to rest up on the bank behind a
house, its tag over the roof (`.context/home-08/08-on-the-sand.png` in Home 08's old worktree; read 08's Result). And
the pieces do nothing once carried up but pay.

## What the player gets
At dawn something glints on the wet sand at the water's edge, in plain view. Two people from the nearest doors wade
out knee-deep and carry it up between them. What it was stays in the town and does something you can see.

## Done when
Seen at 1440 × 900, every picture opened, in `.context/home-08b/`. A commit after each line.
1. **Where it lands.** `tidePoint` picks wet sand at the waterline, in the fire's light where it can, never hidden
   behind a building from the default view, clear of piers, berths (`berths()`) and hulls. Seeds 7, 1 and 12.
   `sand-7.png`, `sand-1.png`, `sand-12.png`.
2. **The wading.** A tap sends two walkers from the nearest doors; they wade out, lift it between them and carry it
   to the fire. No wait or cost to the player: the gold or Blocks rise at the tap. `08-wading.png`.
3. **The keepsakes**, each seen: the ship's bell on a post by the fire, ringing (a sound already in the game) as each
   of her boats comes in (`08-bell.png`); the cask, the next Stall free (its price reads 0 in the tray); the
   figurehead standing in the town; the stern lantern at the pier, lit by night (`08-lantern.png`). The figurehead's
   green: at most a small glow on nearby homes' wish, no happiness number anywhere (Derek: population only).
4. **The first night's circle**: the landing's two sit at the fire through the first night (`landfall.system.ts`).
   `08-first-night.png`.
5. **Windows**: while the circle sits, its people's windows are dark; each lights amber as its people go in, as the
   town's lamp code allows. `08-going-in.png`.
6. `ready=tide` and `ready=keepsakes` (all eight given, by day and by night) as prepared scenes; every-scene for
   your scenes by seed; targeted tests; typecheck; eslint on your files; the Free line unchanged.

## Yours to touch
`src/life/lights/home/visits/`, `src/life/lights/home/moments/`, `src/empire/lights/home/visits.ts`,
`landfall.system.ts` for line 4, the Stall's price read for the cask.

## Not in this order
The storyteller (08c), the lamplighter (08d). The save keeps only what 08 keeps, plus nothing new unless a keepsake
needs a place: then one small field, old saves loading with it empty.

## Result   (the builder fills this in, then stops)
