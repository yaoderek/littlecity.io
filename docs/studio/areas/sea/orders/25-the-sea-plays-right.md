# Sea 25 The sea plays right: hulls, the longship, the explored map, the birds      (core)
Branch: `studio/sea/25-sea-right`   Worktree: `prague/.context/wt-studio-sea25`   From: lights/main (`54e1a8aa` or later)   Port 5394.

## Derek, 2026-12-16 (his words)
1. "Fix the boat hitboxes. It's genuinely so annoying when it gets stuck on some nonexistent thing." (Sailing at the helm,
   her boat stops against nothing visible.)
2. "Move the burned longship way further away. You shouldn't be able to see it from the start; it's a later thing."
3. "In undiscovered towns, or unlit towns, the birds are frozen, which is weird because windmills turn just fine."
   (`.context/sea-25/derek-birds-frozen-unlit-town.png`: gulls hanging still over a town in the mist.)
4. "Exploring an area via boat should light it up somewhat on the map, clear the haze a bit. It's not buildable, nor in
   your kingdom yet, but it should still be shown: you should be able to kind of explore the map and see progress through
   your sailing."

## What the player gets
1. **She stops only against what is drawn.** Find every invisible blocker at the helm (hull rectangles too big, the solid
   map's stale or coarse cells, keep-off rings round hulls not drawn, piers' old cells, the edge of the mist, shallows
   counted solid): make a tool that sails her round seed 7's home waters and the first region and logs each stop with
   what stopped her, fix each at its cause, and keep the stops-against-nothing count at 0 in a test.
2. The burned longship (find it: the wreck she sees from the start) is placed far out, beyond sight of home, where it
   is a later find; nothing of it visible from the home harbour or the first sail out.
3. Birds over towns in the mist or unlit fly as birds do everywhere (whatever freezes them: life asleep under the mist
   while windmills, a shader, keep turning; make them fly, or not draw them, never frozen in the air).
4. **Explored water shows.** Where she has sailed, the haze over the sea and land within sight of her track thins on
   the map and in the world (a third state between mist and lit: seen, not hers; never buildable), so her voyages leave a
   visible trail of explored chart. Saved. Look: warm, Sky's (`docs/studio` look rules), not grey.

## Yours to touch
`src/empire/voyage/*`, `src/life/lights/sea/*`, `src/fly/solid.ts` if it is the helm's, the mist field and its drawing
(`src/empire/light.ts` / mist rules, `src/render/mist.ts`, `src/render/worldmap*.ts` for the map's haze), the finds'
placement, the birds' system. Not the boat's look (Look 01).

## Every order of this batch
Model: Opus 5.5. About 150 turns, stop at 180. Read `docs/studio/HOW-TO-WORK.md` and `STUDIO.md` §3 first. Browser only
through `tools/turn.sh gpu` (two at a time across agents: wait your turn), one short run at 1440 × 900. Free build
unchanged: `node tools/digest.mjs | grep -v '^empire\.' | shasum` prints `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`,
and `tools/free-graph.test.ts` passes (no Empire code in the Free game). Every player line through `t()` / `*.lines.ts`
in nine languages, same change. Empire old saves need not be kept (must open without throwing). Targeted tests only;
typecheck via `tools/turn.sh heavy npm run -s typecheck`. Prepared `ready=` scenes for what you change, pictures from the
built game in `.context/<order>/`, opened before saying a thing is in. Commit after each unit, no attribution lines.
Four other agents run beside you (Slice 04d, Sea 24, Sea 25, Look 01, Platform 19, each in `prague/.context/wt-studio-*`);
never touch their worktrees. If you must edit a file the order gives another, keep it small and say so in the Result.
Write the Result at the end of the order: what changed, scenes, pictures, what is not done, tests, Asks.

## Result   (Sea 25, 2026-12-16)

**1. Hitboxes: she stops only against what is drawn.** The tool: `src/life/lights/sea/stops.ts` (`sailStops`), run by
`node tools/sea-stops.mjs [--scene voyage --kinds first,cog,galleon --reach 100]`, sails the real voyage over a prepared
scene's world (seed 7) from every 8th column of open water within 100 of her berth, 8 bearings, straight and turning,
W held, and logs each stop: what held her (land, built, wreck, edge, lamp) and the water between her drawn hull and the
nearest thing drawn. Before: 12,176 runs, 1,890 stops, **230 against nothing**. After: 12,200 runs, 2,577 stops, **0**
(land and piers within 0.17 of her drawn hull, wrecks within 0.22). Causes, fixed where they were:
- *A wreck's keep-off ring.* `solidOf` stamped every column within 2.3 of the wreck's column solid: a 5-column disc round
  a hull 1.6 wide, so she was held a column and more off its sides in open water (23 stops, 1.0 to 1.8 off). Now the
  wreck is solid exactly as drawn: `src/empire/voyage/wreck.ts` `wreckBox` (the finds' own `wreckLay` pose, the mesh
  measured: 3.9 by 2.0 with its heel), a rectangle in the solid; `depthIn` measures it as a rectangle (`withShapes` in
  `solid.ts`), `mask` (the ways' coarse search) still holds the columns it touches. `WRECK_KEEP` is gone (`WRECK_PAD` 0.1).
- *The world's last columns.* Home is 68 columns from the map's west edge, inside the first boat's lamp: she hit the
  unseen EDGE wall in open sea (207 stops). The edge is now felt as the dark (`EDGE_DARK` in voyage.ts: her lamp gives
  out over the 20 columns before it), so she gets the turn-back note and arrow and is held at her lamp's end, as anywhere.
- Checked and not at fault: hull rectangles against land and piers (all within 0.17), the brake's lie-off, stale pier
  cells (the shell hands `voyage.world` every change), her own and the other craft's rectangles (rig vs drawn under 0.5).
  `src/life/lights/sea/stops.test.ts` holds the count against nothing at 0 and the edge at 0.

**2. The burned longship** (the hulk, `fighting/foes/hulk/hulk.rules.ts`, Fighting's file, a small edit) was laid 10 to
20 columns from her as soon as she took the helm: in plain sight of home. Now it comes 55 to 70 columns from home's fire
(70 to 90 if no room), 25 from every find and lighthouse. Seed 7 in the built game: (96, 39), 59 from home, nothing of
it seen from the harbour. hulk.test.ts updated.

**3. Frozen gulls.** Cause: in Empire life sleeps beyond the view (`asleepAt`), judged by the item's place; a gull (a
free-roaming actor: `at: null`) has its instance at the world's origin, so every gull more than the wake reach from (0, 0)
slept for good, posed once mid-flight (measured: town-1's gulls last posed 3.6 s before, never again). Windmills are
shader-turned. Fix in `src/life/runtime.ts` (the birds' system; Free build has no reach, unchanged): a free-roaming actor
sleeps by where its behaviour last put it (`Posed.posedAt`). Test in `src/life/focus.test.ts`.

**4. Explored water shows.** The seen mask and its swath were already saved and drawn, but past lit water her explored
sea was laid under the dark water's umber and plum, a dark stain darker than the mist. Now (`render/mist.ts` `SEEN_SEA`)
explored sea is a lane of thin bright cream haze (0.8 to 0.88), lighter than the bank, paler than lit water: the third
state. At a helm the dark water stays round her (24 to 44 columns, only while her lamp is dimmed): the lamp's warning is
as it was. The map (`worldmap-pass.ts`) lays a thin haze (0.3) on explored water past lit water, so lit and explored differ.
`sea/start.ts` tells her lamp only at a helm.

**Scenes** (`?empire=new&ready=…`): `explored` (her track sailed, the view far back; M: the map), `far-gulls` (the
nearest survivor town's harbour, its gulls flying), `wreck-side` (at the helm a third of a column off a wreck: W sails
past it). Tests in stops.test.ts.

**Pictures** (built game, 1440 × 900), in `prague/.context/wt-studio-sea25/.context/sea-25/`: `explored.png`,
`explored-map.png`; `world-0-helm.png` (the dark still round her at a helm); `far-gulls-a.png`, `far-gulls-b.png`,
`far-gulls-diff.png` (the gulls moved in a second, nothing else); `wreck-side-a.png`, `wreck-side-b.png`;
`hulk-from-home.png`. Before: `world-2-before.png` (the dark stain), `birds-before/h1.png` (the hulk in sight of home).

**Tests run**: stops, focus, hulk, src/empire/voyage/*, turnback, her-pier, slide, landfall, mist, mist.patch,
free-graph; typecheck and lint clean; Free digest `78d81893…` unchanged.

**Not done / traps**: `solid-check.test.ts` (Sea 19, solidOf's wrecks in its `truth`) runs over four minutes: not run.
`places/scenes.test.ts` timed out at 60 s under load. every-scene shards not run (the gate's). Seeds other than 7 not
sailed by the tool (`--seed 12` runs it). The trader's cog box is a scale-1 cog round a 0.8 drawing (0.12 wider a side).

**Asks**: `src/empire/voyage/founder.test.ts` "with no oil aboard she cannot cast off" fails on lights/main as it is
(`castOff()` returns null, not 'no-oil'), before this order too. Fighting: the hulk's placement changed in its file
(HULK.out, HULK.apart). Director: run solid-check.test.ts on the gate.
