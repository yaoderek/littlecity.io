# Look 01 A boat that looks good, sails that fill      (core)
Branch: `studio/look/01-boat`   Worktree: `prague/.context/wt-studio-look01`   From: lights/main (`54e1a8aa` or later)   Port 5395.

## Derek, 2026-12-16 (his words)
"Sailing is a bit unsatisfying: the sail doesn't really billow when you're sailing in it, and overall the quality of the
boat, even the base boat, just looks really really bad. I understand that's the basic boat, but you can still make it,
not detailed, but good. A lot of the old Little City textures are very simple but they look good; this one just does not
look good, it looks like slop."

## What the player gets
1. **Her first boat redrawn** (the mended wreck she sails first, the *Hope*, and the skiff family it shares): simple, in the
   Free game's own manner (look at its boats: `src/parts/actors/ships/`, the harbour boats, the Free shipyard's ships;
   flat warm colours, clean ink outlines, chunky readable shapes), with a proper hull shape (sheer, a bow and a stern that
   read), a mast and yard, a sail with a little shape, a few honest details (a rudder, a bench, a lantern). Judge it at
   1x from the builder's view and at the helm, side by side with the Free game's boats: it must look like it belongs.
   The wreck on the sand (before the mend) matches it, broken.
2. **Sails that fill.** Under way the sail bellies out with the wind (a curve, not a flat plane), flutters a little, and
   luffs (goes slack, flaps) when she slows or turns into the wind; furled at rest as now. Same for every ship of hers.
3. Keep every upgrade's look from Slice 05b working on the new hull (bands, guns, the bigger sail).

## Yours to touch
The boat's and ships' meshes and drawing (`src/life/lights/sea/meshes.ts`, `src/life/lights/ships/*` drawing, `src/parts/
actors/ships/*` only for Empire kinds), the sail motion. Not how she moves (Sea 25).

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

## Result (2026-12-16)

**Done.** Branch `studio/look/01-boat`, three commits on lights/main `3f97ee64`. Free build unchanged (digest
`78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`, `tools/free-graph.test.ts` passes).

What the player gets:
1. **Her boat redrawn** in the Free game's manner, one drawing shared by the boat in the storm, the wreck, the mended
   *Hope* and the duel's holes (`src/parts/lights/hope.ts`): the same lofted hull kit as the Free sailboat and fishing
   boat, with a real sheer (low amidships, a high bow, a little rise aft), a fine raked stem and a narrow raked transom;
   warm cream topsides, a blue sheer strake, red bottom paint as a boot stripe, plain wood inside (the Free boats'
   scheme); a proud rubbing strake along the sheer and a stem post (pen lines), a small foredeck, the mast thwart, a
   middle thwart and a stern bench (the helmsman sits on it), a rudder in the strake's blue with its tiller, a barrel and
   a coil of rope; a mast with its truck, two shrouds and a forestay. The wreck is the same boat broken (faded, grimed
   paint, no rudder or stores, the old snapped mast, rags and sprung plank); the storm's boat wears the same faded
   paint (the town repaints her when it mends her). The settlers' skiff and the rowing dinghy take her hull's lines.
   She fits the rules' `HULL` (3.1 × 1.25) as before (hulls.test.ts).
2. **Sails that fill** (`src/life/lights/sea/canvas.ts`): the sail is cut as a square sail fills (wider at the foot, the
   foot lifted, deepest below the middle, flat on the yard) with soft normals and five curved seams, so its belly reads
   from the helm as light across the cloth and as the seams and the red band curving. With the wind on her quarter and
   her way it swells full over about half a second and breathes a little (two slow uneven beats) and its foot trembles
   in the wind (mesh sway). Headed closer than about sixty degrees to the wind, or losing her way, it luffs: its belly
   pumps and its foot kicks fore and aft about once a second, smoothly, easing as she bears away or gathers way.
   Furled at rest as before. The yard is now its own instance, so squeezing the cloth flat never squeezes the yard.
3. **Every ship of hers** does the same (`src/life/lights/ships/billow.ts`, called by `fleet.system.ts` in place of
   `growSails`, which it replaces: it grows her canvas by the dress's scale as before). The Free game's ships are untouched.
4. **Slice 05b's upgrades** sit right on the new hull: bands from the water over the rail, guns on their carriages
   over her rails and the bow gun, the larger sail and fatter furl (picture `v6-upgrades-*`).

Scenes: `?empire=new&ready=sail` (at the helm in open water, turned to run with the wind on her quarter, the scene
holding W: the sail lets fall and fills) and `?empire=new&ready=sail-luff` (the same; three seconds in it puts her helm
over until she is headed into the wind: the sail empties and flaps). Both open as the shell opens them in
`src/life/lights/sea/canvas.test.ts`. The upgrades are seen at `ready=dock-card` after buying them; her boat beside
the Free ship kinds at `ready=harbour`.

Pictures (built game, `vite preview` on 5395, 1440 × 900 at 1x), in `.context/look-01/` of this worktree:
- side by side: `compare-harbour.png` (before | after at the builder's view, the cogs beside her) and
  `compare-helm.png` (before | after at the helm under sail, from astern).
- before: `before-harbour-45-35-5.png`, `before-harbour-200-25-6.png`, `before-helm.png`, `before-wreck.png`.
- after: `after-harbour-45-35-5.png`, `after-harbour-200-25-6.png`, `after-harbour-45-35-10.png` (close),
  `after-helm.png`, `after-sail-0.png` (the `sail` scene, her quarter), `after-luff-sheet.png` (four frames 130 ms
  apart while luffing), `v5-dock-45-35-7.png` / `v5-dock-250-30-7.png` (at her dock), `v5-wreck-45-35-7.png` /
  `v5-wreck-150-30-7.png` (the wreck), `v6-upgrades-45-35-7.png` / `v6-upgrades-250-30-7.png`, `after-storm-0.png`.
- the Free game's own boats for comparison: `free/part.boats-sailboat-close.png`, `free/part.boats-fishing-close.png`.
Judged at 1x: at the builder's view she now reads as one of the Free game's painted boats, a size up, among the cogs;
from the helm the full sail reads as bellied (curved seams and band, light across it), though from dead astern the
curve is quieter than from her quarter.

Not done / traps:
- The luff is motion; the stills show it only frame to frame. Look at `ready=sail-luff` in a browser.
- Headed into the wind she still makes about 4 columns a second (the sailing rules, Sea 25's): the sail luffs while she
  keeps her way, which looks a little odd. If Sea 25 slows her in irons, the luff will match.
- `npm run perf:edit` reported every part over budget on a loaded machine (four other agents running); this order
  touches nothing an edit runs (resolve, look, dressing, mist), only the per-frame drawing of her boat and her ships
  (a few sines per ship), so the numbers are the machine's. Not re-run on the base.
- Four tests fail on the base files as well as here (checked by checking the base's `src` out and back):
  `src/app/ready/ships.test.ts` (shipyard: 3 vs 5) and `src/life/lights/sea/scenes.test.ts` (fitout, boat-pier,
  boat-oil: the guide's step order). Not this order's.

Files outside the order's list, kept small: `src/life/lights/opening/boat.ts` (the storm's hull drawn by `drawHope`),
`src/life/lights/fighting/duel/duel.show.ts` (one line: her holes on `hopeSpec()`), `src/parts/lights/landfall.ts` (the
wreck by `drawHope`; the skiff on `hopeSpec()`).

Tests run: `src/life/lights/sea/canvas.test.ts` (new, 8), `src/life/lights/fighting/fleet/hulls.test.ts`,
`src/life/lights/ships/{way,harbour,dress}.test.ts`, `src/life/lights/settlers.test.ts`, `src/app/ready/scene.test.ts`,
`tools/free-graph.test.ts` pass; typecheck and eslint on the changed files clean.

Asks:
- Sea 25 (how she moves): slow her right down headed into the wind, so the luff and her way agree.
- Derek: is the blue strake and cream hull the *Hope* you want, or should she carry the settlers' red?
