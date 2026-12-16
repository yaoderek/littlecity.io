# World 10 A real world: continents, mountain ranges, deep and shallow water      (core)
Branch: `studio/world/10-real-world`   Worktree: `prague/.context/wt-studio-world10`   From: lights/main (`945a0b63` or later)
Model: Opus 5.5. Browser: yes, one, port 5396, only through `tools/turn.sh gpu`. About 150 turns, stop at 180.
Beside you: Sea 25 (`wt-studio-sea25`: invisible hull stops, the burned longship moved far off, birds in the mist, the
explored chart's haze on the map and in the world) and Platform 19 (`wt-studio-platform19`: the dig spike). Never touch
their worktrees. Keep out of the mist/explored haze (Sea 25's): you own the land and the water's colour.

## Derek, 2026-12-16 (his words)
"Draw more distinction between deep water and shallow water, just a shades thing; it would correspond to the biomes.
And take inspiration from geography: if you look at the map from above, it doesn't really look like a real continent or
a real island archipelago. It looks like a bunch of big dots, which is not how natural geography is. I want to be able to
zoom out on the map and it could feasibly be a real satellite view, a pixelated version of a map. I want to see some
semi-real-looking geographical features, and more elevation. There are not really mountains that jut out of the water;
if there are, they're very isolated things, not part of a cohesive landscape. It doesn't feel like a world right now. It
feels like small pimples on the top. That's the primary criticism I have for the ocean."

## What the player gets
1. **Land that reads as real geography from above**: a few large landmasses (a continent or two, big islands) and real
   archipelagos, made the way land is: tectonic-style ridgelines and mountain ranges as each landmass's spine; ground
   falling from the ranges through hills and valleys to coastal plains; rivers' valleys and fjord-like inlets; peninsulas,
   capes, gulfs, straits, barrier islands, atolls in warm water. The test: `node tools/chart-look.mjs` of the whole chart,
   squinted at, could pass for a pixelated satellite picture of a real place. Look at real maps (the Aegean, Japan, the
   Philippines, Norway's coast, the Caribbean) for proportion: many small islands near big ones, coasts fractal at every
   scale, land clustered, not spread evenly.
2. **Elevation**: mountain ranges that rise high out of the sea and run on (the game's terrain heights to its top levels,
   with rock and snowy crag tops where the ground allows), a cohesive landscape, never lone stacks.
3. **Deep and shallow water as shades**, on the map and in the 3D sea: deep ocean dark, continental shelves turquoise,
   shoals and lagoons pale, banded by depth; each region's water its own (warm turquoise lagoons, temperate blue-green,
   cold dark northern water) following its biome. The 3D water's colour is in the shared surface shader
   (`src/render/shaders/surface.ts`, where the Windows shader freeze lived: memory `little-city-windows-shader-freeze`):
   add depth tint only behind an Empire-only define or uniform that the Free build never sets, keep the Free digest and
   its pixels identical, and add no new render target.
4. **Keep fixed**: the near sea (0..256 each way, her home island and its harbour: Slice 04's start depends on it), every
   wonder's own recipe and slot, every place's reachability by water (`geography/reach.test.ts`), the lanes between
   regions (or replace them with natural straits that still connect), and speed (Platform 17/18's numbers; the geography
   is baked once per build: `geography.worker.ts`, `soon.ts`).
5. **Mountains worth defending, later**: leave in `chains.ts` (or its successor) named peaks and passes per region, so a
   later order can put lookout towers on them; list them in the Result.

## Read first
`docs/studio/HOW-TO-WORK.md`, `STUDIO.md` §3; World 09's order and Result (`09-the-map-reads-as-a-map.md`, all of it:
how the geography is made and its traps); `src/world/big/geography/*`, `src/world/big/chart.ts`, `src/render/worldmap.ts`.

## Hard requirements
1. Free build unchanged: `node tools/digest.mjs | grep -v '^empire\.' | shasum` prints
   `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`; `tools/free-graph.test.ts` passes.
2. Pictures, before and after, in `docs/studio/areas/world/pictures/10-*.png`: the whole chart from above, two regions up
   close, and the built game at the helm in three regions (water shades visible) and from the survey (`?empire=new&survey=1`).
   Open each; judge by them.
3. Empire old saves need not be kept; must open without throwing. Raise the geography version.
4. Speed: start time and sailing frames measured before and after (`tools/empire-speed.mjs`), memory at ×2
   (`tools/page-memory.mjs`): no worse beyond noise.
5. Targeted tests only; typecheck via `tools/turn.sh heavy npm run -s typecheck`. Commit after each unit, no attribution.

## Result (write it at the end of this file)
What you made, the pictures, scenes, the named peaks and passes, numbers, what is not done, tests, Asks.
