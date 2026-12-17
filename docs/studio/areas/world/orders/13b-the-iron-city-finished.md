# World 13b The Iron City finished: ironclads and walls to the bar      (core, Fable)
Branch: `studio/world/13b-iron-finish`   Worktree: `prague/.context/wt-studio-world13b`   From: lights/main (latest)   Port 5397.
Model: **Fable 5.2** (Derek's call for quality-critical art). No turn cap. Commit as you go, no attribution lines.

## Why
World 13 (read its order and Result) built the Iron City and the Iron Fleet. The director's full-size look found two parts
below the bar of Little City (Derek, 2026-12-16: "not the bar of quality the rest of Little City is … unacceptable";
judge by full-size frames beside the Free game's own art):
1. **The ironclads and turret ships** read as dark slabs with plain grey cylinders for turrets and funnels
   (`docs/studio/areas/world/pictures/13-ironclads-close.png`). Make them handsome, detailed steam-and-sail warships in the
   game's hand: an iron-plated hull with rivet lines and a ram bow, a tall raked funnel with a band and smoke, real gun
   turrets (domed or drum with ports and barrels), masts with furled or set sails (Look 02's billow), deck houses, rails,
   the iron/rust/brass livery (`src/parts/actors/ships/empire/style.ts` IRON_LOOK). They must sit beside her ships and
   the Grey Court's as one family.
2. **The city's walls and towers** are long plain grey faces and grey block stacks; the steampunk character barely shows
   from the sea (`13-city-from-the-sea.png`). Give the walls rhythm and depth (buttresses, machicolations, gun embrasures,
   courses of darker stone, iron bands, gates with portcullis), and the high city its character visible from the helm at
   the distance she fights from: copper and slate roofs with verdigris, chimneys smoking, gantries and cranes on the
   wharves, clock faces, lit windows at night, warm accents against the grey so it reads Sky-warm, not drab.
3. While there: the drop to the town view and the burst of "New building unlocked!" cards after lighting the Iron Light
   (World 13's Ask 3): lighting a wonder should keep her at the helm with one clear reward moment.
Keep the city's rules, guns, tuning and the siege as they are. Performance: the memory in sight (World 13: +27 MB at ×2)
no worse; far away its silhouette cheap.

## Hard requirements
Free build unchanged (`78d81893…`), `tools/free-graph.test.ts` passes. Full-size before/after pictures (from far, from
the helm at fighting distance, an ironclad close beside her frigate and a Grey Court frigate, night) and a real-speed
sequence of an ironclad under way, in `docs/studio/areas/world/pictures/13b-*.png`; open each. `ready=iron-city`,
`iron-fleet`, `iron-breach`, `iron-light`, `iron-far` still open. Targeted tests; typecheck via
`tools/turn.sh heavy npm run -s typecheck`. Read `docs/studio/HOW-TO-WORK.md`, `STUDIO.md` §3 first. Write the Result.

---

## Result (2026-12-16, branch `studio/world/13b-iron-finish`, four commits on lights/main `8ab01522`)

Free build unchanged: `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` after every unit; `tools/free-graph.test.ts` passes. No new
line for the player (nothing to translate). Every picture below is from the built game at 1440 × 900, 1x, and I opened each.

### What the game now does
1. **The ironclad and the turret ship are redrawn** (`src/parts/actors/ships/ironclad.ts`, their rigs in `rig.ts`, the
   iron livery in `empire/livery.ts`). Steam and sail, in the one ship style's pen:
   - the hull: iron over red-lead bottom paint, a ram bow tipped in brass (the stem leans aft as it rises from it), a brass
     wale and rail, the armour belt a step lighter with its plates' butts as pencil lines and rows of rivets, brass-rimmed
     scuttles, a brass sun at each bow, anchors, cabin windows across the stern, hammock nettings on the waist's rail, a poop
     and a forecastle;
   - the ironclad: an armoured battery amidships whose sides rise from the hull's own and lean in (riveted plates, a brass
     band, three ports a side with their lids up and the guns run out); on its roof two tall raked funnels (buff, a rust
     band, a brass ring, a sooted flaring top, a steam pipe, stays), the flying bridge and its chart house under a copper
     roof, two white boats on chocks, ventilator cowls with red mouths, rails; a conning tower, capstan, hatches, a
     companion, the wheel and a skylight on the poop; two masts with course and topsail and a spanker;
   - the turret ship: a great riveted drum turret fore and aft on its barbette (brass band, domed roof, sighting hood, two
     banded guns run out), the deckhouse with brass ports under a wide hurricane deck (boats, cowls, the funnel, a
     wheelhouse under a copper roof);
   - their funnels trail the game's drawn smoke cloud astern as they steam (`iron-fleet.show.ts`).
   Their hulls on the water (length, beam: what the rules fight with) are World 13's to the last digit; a test holds it.
2. **The city's walls and towers are the game's own castle stone.** World 13 coursed every stone mass in bands so that
   none was a keep (a hundred and fifty keeps made the castles' search cost seconds a minute); that also switched off
   the game's castle drawing, which is why the walls were plain slabs. Now each wall stretch, bastion, gate tower, stone
   tower and the spire is of one tone, so the game draws it as a keep: coursed stone, string courses, arrow slits, top
   windows, battlements. The ring wall's bounds hold the whole city, so all of it is ONE castle to the search (one gate
   found, not 150). On top of that (`src/life/lights/wonders/iron-city.ts`, recipe version 4):
   - the outer wall: buttresses every few columns, eleven bastions, and along its top a covered walk of timber under red
     and orange tiles with a copper-roofed guardhouse between each two bastions (lit windows at night all round);
   - the gate towers: a broad lower stage, a roofed hoarding and four turrets round its step, the gun and two banners on
     the upper stage;
   - the inner ring: the same stone under a slate and blue covered walk;
   - the high city: more roofs (copper, slate, orange, red), stone towers crowned with a copper-roofed house and a
     steeple, the spire one embattled keep.
3. **The ironworks, drawn over the blocks while she is near** (`fighting/iron-city/iron-works.show.ts`,
   `iron-works.meshes.ts`; where each stands is `wonders/iron-city.plan.ts`): eight tall brick stacks banded in stone,
   each smoking a drawn plume; eight wharf cranes (braced iron tower, lit cab under a copper roof, red-oxide jib, hook);
   a great clock on each face of the spire's last stage, over every roof, its face glowing at night; and the **sea gate**
   between the gate towers: an iron girder bridge with a winding house and brass toothed wheels, and a portcullis hung
   from it down to the water while the boom holds. When the gate towers' guns fall the portcullis goes with the boom.
   Each piece stands on a block of the city and is not drawn while that block is rubble; none is drawn under the mist
   or beyond 170 columns (far off the city is its silhouette as before).
4. **Lighting a wonder keeps her at the helm, with one reward moment.** Two causes, both fixed:
   - the helm lifted to "the whole shore" after any relight (`sea/start.ts`): a wonder's light is no landfall now;
   - the burst of "New building unlocked!" cards was real Discoveries, paid in Blocks and gold, for buildings she never
     made: a wonder's light, lit, clears the whole wonder, its plazas and paths then lay on "her land" and counted as
     her own ground, so everything of its dressing beside them counted as hers (`empire/lights/shared/own.ts`). A
     wonder's own ground is now never hers (`look.ts` hands in each lit-or-unlit wonder's slot box). Checked in the
     built game: before, 2 cards and the helm left; after, no card, the helm kept, the light's beam, the treasury
     floating out round her and "New: iron plate".
5. Bugs found on the way and fixed: a dark phantom tower painted over the city's wall (the next lighthouse's far shape,
   drawn at the wonder light's foot: it now thins away within 78 columns of a wonder's light, `sea/start.ts`);
   `ready=iron-city` and `ready=iron-breach` laid her fleet inside the Maw whirlpool, which sank her ships in the
   scene (moved to bearings 204 and 191); `ready=iron-light` stood the helm's eye beyond the outer wall, which hid her
   (she now lies along the lagoon).

### How each part compares (judged at full size beside the game's own)
- **Ironclads** (`13b-ironclads-beside-after.png`: Grey Court frigate, ironclad, turret ship, her frigate; `-close-`,
  `-helm-`, `13b-compare-ironclads-helm.png`): they now carry as much drawing as her frigate and the Court's and read as
  one family (same hull kit, masts, canvas and ink), told apart at a glance by funnels, turrets and iron. Weakest: from
  the builder's view the tan decks are still broad; the funnel smoke is the game's white cloud (no grey).
- **The city from the helm at fighting distance** (`13b-city-helm-after.png`, `13b-city-whole-after.png`,
  `13b-compare-city-helm.png`): a walled city of the game's castle stone with tiled walks, banners, stacks, cranes, the
  sea gate and the clock; close up (`13b-wall-close-after.png`, `13b-sea-gate-close-after.png`,
  `13b-high-city-after.png`, `13b-spire-clock-after.png`) it is at the bar of the Free game's own castles. Weakest: by
  day she comes at it from the west and sees its shaded faces, so the stone is the shade's grey-lilac (as the Great
  Lighthouse's is); the colour is in the roofs, banners, stacks and cranes. A few far towers still show a blank face.
- **Night** (`13b-city-night-after.png`, `13b-city-whole-night-after.png`): lit windows along both walls, the cranes'
  cabs, the gate's winding house.
- **Real speed** (`13b-ironclads-under-way-sheet.png`, frames `-00`, `-05`, `-11`): the squadron steaming and turning;
  no pops.

### Pictures (`docs/studio/areas/world/pictures/`)
Before and after pairs: `13b-ironclads-beside-`, `13b-ironclads-close-`, `13b-ironclads-helm-`, `13b-iron-fleet-`,
`13b-city-helm-`, `13b-city-far-`, `13b-city-night-`, `13b-iron-light-lit-` (`…-before.png`, `…-after.png`).
Side by side sheets: `13b-compare-ironclads-helm.png`, `13b-compare-city-helm.png`, `13b-compare-city-night.png`.
After only: `13b-city-whole-after.png`, `13b-city-whole-night-after.png`, `13b-breach-after.png`,
`13b-wall-close-after.png`, `13b-sea-gate-close-after.png`, `13b-high-city-after.png`, `13b-spire-clock-after.png`,
`13b-iron-light-lagoon-after.png`, `13b-ironclads-under-way-sheet.png` and `-00/-05/-11.png`.
(The "before" city pictures are World 13's scene, which lay in the whirlpool; the like-for-like numbers below are not.)
Scripts: `.context/world-13b/shoot.mjs` (`--tele fov,dyaw,dpitch` is a long lens on the helm's eye), `go.sh`, `light.mjs`.

### Scenes
`ready=iron-city`, `iron-fleet`, `iron-breach`, `iron-light`, `iron-far` open (tested as the shell opens them).
New: `ready=lineup-iron` (the two beside her frigate and the Grey Court's) and `ready=lineup-helm-iron`.

### Numbers (built game, seed 7; the Mac was shared with two other agents' browsers, so frames are noisy)
- Like for like (the old game built with the scene at the same place):

  | | live heap at ×2 after a collection | graphics | frames, 25 s, quality 0 |
  |---|---|---|---|
  | before | 208, 208 MB | 337 MB | p95 66.7 ms, 74 frames over 50 ms |
  | after | 213, 215 MB | 343 MB | p95 50.0 ms, 29 frames over 50 ms |

  Open sea, the city far: 177 MB (as before). So frames are no worse, and **memory in sight is 5 to 7 MB worse**
  (about 3%): not "no worse". The covered walks are about 5 MB of it (a walk one column deep measured the same and
  looked worse, so I kept two). World 13's "+27 MB" compared a scene 30 columns nearer the Iron Hills with the open
  sea; most of that was the place, not the city.
- The garrison's patrol search (`src/life/people/troop.ts` `far`) walked the ring once for every ring node; for a castle
  the size of this ring wall that was 1.6 s of a 34 s profile, again at every change in the town. It now walks it once
  (the same answer: the same lengths compared in the same order; Free digest unchanged, `troop` and `garrison` tests pass).
- An ironclad's hull is under 16,000 triangles (tested), at most eight drawn.

### Tests run (all pass)
`wonders/` (iron-city, wonders, in-place), `fighting/iron-city` (with the new `iron-works.test.ts`), `foes/iron-fleet`,
`fighting/wonder-guns`, `pins`, `conquest`, `towers`, `wreckage`, `parts/actors/ships` (new: the Iron Fleet's drawings
and hulls), `look/lineup` (two new scenes), `lighthouses/`, `life/people`, `empire/lights/shared` (new `own.test.ts`),
`empire/lights/home`, `world/big/no-throw/001-010`, `opening/before`, `app/ready/scene`, `tools/free-graph`; typecheck;
eslint on every touched folder. No fingerprint was re-taken. `lighthouses/gift.test.ts` timed out once at 60 s beside
eleven other files and passed alone in 30 s. `npm run perf:edit` reports over budget here, by the same amounts on
lights/main itself (the machine was loaded): not from this work.

### Shared files touched (small)
- Look: `empire/livery.ts` (the iron livery's colours), `empire/finish.ts` (`seams: false` for a plated hull),
  `frigate.part.ts` (the iron branch's finish), `rig.ts` (the two iron rigs, `IRON_PLAN`), `look/lineup/*` (an `iron` group).
- Sea: `sea/start.ts` (a wonder's far shape thins near it; no view lift after a wonder's light).
- Rules: `empire/lights/shared/own.ts` (`worlds`), `look.ts` (the wonders' boxes).
- Free game, behaviour unchanged: `life/people/troop.ts` (`far` in one walk).

### Not done / traps
- Memory in sight: +5 to 7 MB (above).
- I did not play the siege through, and did not watch a stack or crane fall with its block in the game (a test holds
  that each stands on a real block; the breach scene shows the bridge standing and the portcullis gone with the boom).
- Being a castle now, the city may muster the game's own garrison (a troop marching its walls, a rider). I did not see
  them in my pictures and did not go looking.
- The helm's eye still stands beyond the outer wall when she lies in the lagoon bow-on to the city: the wall hides her.
  The walls are the height they were (9, 12 at the bastions) plus the walk's roof.
- A keep's top must stay clear but for a gun, a turret or a house: a quarter of it put to other use (pillars, another
  stone) makes the whole mass a plain podium (R-M08). That is why the spire's corner pillars and the iron-framed tops
  are gone.
- The boom is still timbers; the ironclad is still not offered at her yard (World 13's Ask 1 stands).

### Asks
1. **Sea 30:** the Maw (780, 448, reach 18) lies nine columns off the Iron City's harbour mouth, on the straight way in
   from home; her fleet sails into it making for the gate. Meant, or laid before the city stood there?
2. **Sea / Platform:** inside a walled lagoon the helm's eye wants to stay on the water side of a wall.
3. **Derek / Director:** the changes of point 4 and 5 hold for every wonder, not only the Iron City: no view lift
   after lighting, no Discoveries from a wonder's ground, the far shape thinned near the wonder. Say if another wonder
   wants the old way.
4. **Look:** a grey puff for coal smoke (`puff.part.ts` has white and dust only) for funnels and stacks.
5. **At merge:** the recipe is version 4, so every kept Empire's outer sea is laid anew round the city.
6. **Platform:** the 5 to 7 MB; and `perf:edit` over budget on lights/main as measured on a loaded machine.
