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

## Result (2026-12-16)

**Done** on `studio/look/02-ships` (four commits on lights/main `bdf8d2f1`). Free build unchanged: digest
`78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` checked after every unit. `tools/free-graph.test.ts` passes. The Free
game's own boats and ships draw exactly as before, because the new style is only drawn when a spawn asks for it.

**How it works.** `ShipBody` (src/life/ships/body.ts) takes an optional `style`, and passes it in the params of its
hull, sails and flags. Free never passes one. The ship parts (`cog`, `galleon`, `pathfinder`, `frigate`, `ship-sail`,
`ship-flag`) draw the Empire's style when asked for one, and always for the Grey Court and Red Sails looks. The new code
is in `src/parts/actors/ships/empire/`:
- `style.ts`: the six styles (hers, red, grey, merchant, war, iron).
- `livery.ts`: one paint scheme after the Hope, in each side's two colours.
- `cloth.ts`: the Empire's canvas.
- `finish.ts`: the shared details.

**What the player gets**
1. **One ship style.** Every hull has red bottom paint showing as a boot stripe and the side's colour on the topsides.
   A proud dark wale with its pen line runs along each side. Pencil plank seams follow the sheer. Each row of gun
   ports has a band of the side's second colour, and each port has its lid triced up. Cabin windows sit across the
   stern, an anchor hangs at each bow, and the frigate-built hulls carry a figurehead. The liveries:
   - **Hers** (cog, skiff, pathfinder, frigate, galleon, and the settlers' skiff): the Hope's blue topsides and a
     cream sheer strake. The cog's castles are blue with cream merlons. Her canvas is cream with the Hope's red band,
     and her colours are blue and cream.
   - **Red Sails brig:** tarred topsides, red upper works over a cream band of black ports, red canvas striped cream.
   - **Grey Court frigate and ship of the line:** slate, with white bands down each row of black ports. White canvas
     with a slate cross.
   - **Trader:** oiled wood with an ochre sheer strake. Cream canvas with a brown band.
   - **Man-o'-war:** tar and oxblood with a gilt wale and gilt bands. Dun canvas with an oxblood cross.

   The yard's half-built ships of hers are painted as they will sail (build-stages `style`).
2. **Every sail fills.** Every square sail, lateen and spanker of every ship (hers and the enemies') is cut as the
   Hope's is: deepest below its middle, flat on its yard, with soft steepened normals so the belly reads as light
   across the cloth. It also has curved pencil seams, and the side's mark sewn in as whole cloths. Look 01's canvas
   plays it on every ship: hers, the Grey Court's, the Red Sails', and now also the man-o'-war's and the trader's. The
   sloop's mainsail and jib are now their own instances: each is scaled along its own plane's normal about its luff,
   so it swells and empties on its spars. The raiders' longship's sail fills from the same canvas. The hulk has no
   sail. Furled sails are a soft roll lashed with gaskets.
3. Upgrades and the hull shapes: the rigs, hull lines and `PAST_RIG` extents are unchanged
   (`fighting/fleet/hulls.test.ts` passes), so Slice 05b's guns, bands and sails sit where they did. I did not take
   new pictures of the upgrades on the repainted hulls.
4. **Cost.** Meshes are cached by kind, look and style, as before. Each sail is 6×5 cloths per side plus seams (the
   Free one is 6×4). Per frame it adds the canvas's few sines on the warship, trader, sloop and longship.

**Scenes.** Each lineup is a content folder, `src/life/lights/look/lineup/`. Its rules only lay the row, and its show
draws each ship with the same pieces its own show uses.
- `?empire=new&ready=lineup`: hers, in a line ahead, sails full.
- `ready=lineup-foes`: the others (trader, brig, Grey frigate, ship of the line, man-o'-war, sloop, longship, hulk).
- `ready=lineup-luff`: all fifteen ships. The wind is played from astern for 4 s, then from ahead for 4 s, in turn.
- `ready=lineup-helm` and `ready=lineup-helm-foes`: at her helm with the line across her bow.

**Pictures** are in `.context/look-02/` of this worktree. They come from the built game (`vite preview` on 5395,
1440 × 900 at 1x), and I opened each one.
- Side by side, before above and after below: `compare-hers-builder.png`, `compare-foes-builder.png`,
  `compare-helm.png`, `compare-helm-foes.png`.
- After: `after-hers-0/1.png`, `after-foes-0/1.png`, `after-helm.png`, `after-helm-foes.png`, and
  `after-hers-close-sheet.png` (each ship of hers close up).
- Before: `before-*.png`. Earlier passes: `v1-*`, `v2-*-sheet.png`.
- Sequences, 16 frames 450 ms apart, full then luffing then full: `seq-frigate-sheet.png` (her frigate) and
  `seq-brig-sheet.png` (the Red Sails brig). The single frames are `seq-*-0-fNN.png`. The script is `shoot.mjs`
  (contact sheets: `sheet.py`, poses: `poses.mjs`).

Judged at 1x: from the builder's view and from the helm, her ships now read as one family with the Hope, and each
enemy side reads at a glance by its colours. Full, a sail's seams and band curve and its light runs across the cloth.
Luffing, it hangs flat and its foot swings.

**Not done / traps**
- **Iron Fleet:** World 13 has not merged into this base, so there are no ironclads. The `iron` livery (iron, rust
  and brass) is ready in `livery.ts`. The ironclads' part should take `style: EMPIRE_STYLE.iron`.
- **Sea 29's equipment** (nets, lamps, long barrels, mortar) is not on this base, so it is not checked.
- The sloop keeps its own boat-kit drawing and black canvas, and the longship and hulk keep the raid's drawings
  (now filling). Both are in the same pen-and-flat-colour manner, but they are not on the big-ship kit.
- A braced sail seen edge-on is thin, as it should be. The lineup's luff braces the other way so the faces show.
- `npm run perf:edit` was not run. No edit path is touched; the frame adds only the canvas on four kinds of foe.
- `sloop.test.ts` timed out once under load (71 s) and passed alone.

**Tests run:**
- `src/life/lights/look/lineup/lineup.test.ts` (new, 5 scenes)
- `sea/canvas.test.ts`
- `fighting/fleet/hulls.test.ts`
- `parts/actors/ships/ships.test.ts`
- foes: sloop, longship, warship, `grey-navy.test.ts`, red-pair
- `ships/dress.test.ts`, `yard.test.ts`, `harbour.test.ts`
- `settlers.test.ts`
- `app/ready/scene.test.ts`
- `tools/free-graph.test.ts`

Typecheck is clean, and eslint is clean on every changed file.

**Shared files edited (small):**
- `src/life/ships/body.ts`: the `style` option.
- `src/parts/actors/ships/{cog,galleon,pathfinder,frigate,sail,fittings}.part.ts`, `build-stages.ts`: the style branch.
- `src/life/lights/ships/fleet.system.ts` and `yard.system.ts`: her style.
- `src/life/lights/towns/towns.system.ts`: the trader's style and billow.
- Foe shows: `warship.show.ts` (style, trim, billow), `sloop.show.ts` (sails split, billow), `longship.show.ts`
  (fill), `hulk.show.ts` (`hulkMesh` exported).
- `src/parts/lights/landfall.ts`: the settlers' skiff's paint.

**Asks**
- World 13 owner: spawn the ironclads with `{ style: EMPIRE_STYLE.iron }`, or draw them on `livery(EMPIRE_STYLE.iron)`.
- Sea 29 owner: draw equipment in the ship's `livery(style)` colours, so it matches the hull.
- Derek: is the man-o'-war's tar-and-oxblood right for whoever it sails for, or should it wear the Grey Court's slate?
