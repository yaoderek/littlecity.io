# World 13 The Iron Fleet's city      (core)
Branch: `studio/world/13-iron-city`   Worktree: `prague/.context/wt-studio-world13`   From: lights/main (latest)   Port 5397.

## Derek (2026-12-16, his words)
"Maybe we could add a new civilization in the furthest corner away from the player where they have literally
skyscraper-type builds, really strong city walls, multi-layered city walls: an outer ring, and an inner ring that's
elevated, and the outer ring has guns all across it that are actually dangerous, better, faster, stronger guns; you need
good guns to defeat. They have battleships and warships more advanced than just the sail. I don't want it crazy modern,
that might kill the immersion, but formidable ocean craft with a lot of guns that pose a threat … an enemy fleet that
requires a lot of effort to defeat, that you chisel down over time, that requires you to bring your own fleet. And inside
they'll have an almost skyscraper-esque city that you can try to go defeat." Today: "I would like to see [the Iron Fleet]
now." And: "it can almost be steampunk … a fusion."

## What the player gets
1. **The Iron Fleet's city** in the chart's corner farthest from home (the `iron-fleet` band / the Iron Anchorage region
   of `src/world/big/`; World 10's geography: give it a great natural harbour or a fortified headland), a true wonder at
   Global Village scale and beyond: tall towers of stone, brick and iron (steampunk-tinged: chimneys and smoke, iron
   frames, copper roofs, clock faces, gantries), packed and soaring, the tallest building in the world bar the Great
   Lighthouse, seen through the mist from far off. Built with the game's blocks and pieces (`server/showcase-kit.ts` /
   the wonders' recipes), so the one blast breaks it.
2. **Two rings of walls**: an outer sea wall round the harbour lined with many guns (faster reload, longer reach and harder
   hits than any other guns in the world; reuse World 11's armour so they take real effort), and an inner, raised ring
   with its own heavier guns above it; the harbour mouth closed by a boom or chain until its gatehouse falls.
3. **The Iron Fleet**: ironclads (steam and sail, iron-plated hulls, a funnel smoking, turret or broadside guns) patrolling
   its waters in squadrons stronger than the Grey Court (Fighting 15's persistence: damage stays, they mend, they come
   back), outranging her early guns.
4. **A siege over several sorties**: what she breaks stays broken (walls, guns, ships), so she chisels it down with her
   fleet over many visits; when the inner ring's guns are silenced, its lighthouse (at the heart, on the tallest tower) is
   hers to light: the campaign's last stage before the Great Lighthouse. Missions lead it step by step ("Breach the outer
   wall", "Sink the ironclads", "Silence the inner ring", "Light the Iron Light"); the reward is the biggest so far (gold,
   Blocks, and an unlock: e.g. the ironclad for her own yard).
5. Performance: a city this big must stream and draw far away as its cheap silhouette (Platforms 17–25); memory at ×2 no
   worse when it is in sight.

## Read first
World 09–12's Results, the wonders (`src/life/lights/wonders/`, `src/world/big/chart.ts`), World 11's towers and armour,
Fighting 15's navy (persistence, `helmsman.ts`), Fighting 19's hits.

## Scenes
`ready=iron-city` (her upgraded fleet before the outer wall), `ready=iron-fleet` (an ironclad squadron), `ready=iron-breach`
(the outer wall breached), `ready=iron-light` (the inner ring silenced). Pictures from far (through the mist), from the
helm, from above, and the city at night.

## Every order of this batch
Model: Opus 5.5. No hard turn cap; the highest quality bar; commit after each unit, no attribution lines. Read
`docs/studio/HOW-TO-WORK.md`, `STUDIO.md` §3 and `FIRST-PRINCIPLES.md` first. Browser only through `tools/turn.sh gpu`, at
1440 × 900 (the Mac is shared by up to six agents: keep browser runs short). Free build unchanged:
`node tools/digest.mjs | grep -v '^empire\.' | shasum` prints `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`;
`tools/free-graph.test.ts` passes. Every player line through `t()` / `*.lines.ts` in nine languages, same change. The early
game's progression carries through (a Mission and its tuckable hint, the tutorial hand on what to click, an unlock moment,
gold and Blocks). Empire old saves need not be kept (must open without throwing). Memory at ×2 and frames no worse
(`tools/page-memory.mjs`, `tools/empire-speed.mjs`): everything far away sleeps and streams. Targeted tests; typecheck via
`tools/turn.sh heavy npm run -s typecheck`. Prepared `ready=` scenes; pictures and short frame sequences from the built
game in `.context/<order>/`, opened before saying a thing is in. Other agents work beside you in
`prague/.context/wt-studio-*`: never touch their worktrees; keep edits to shared files small and say them in the Result.
Write the Result at the end of the order: what changed, tuning as played, scenes, pictures, what is not done, tests, Asks.

---

## Result (2026-12-16, branch `studio/world/13-iron-city`; lights/main merged in at the end, one conflict resolved in `frigate.part.ts`)

### What the game now does
- **The Iron City** (`src/life/lights/wonders/iron-city.ts`, its pure plan `iron-city.plan.ts`): a new guarded slot `iron-city`
  (`src/world/big/chart.ts`, appended after the Great Lighthouse so every old light number stays; its light is chain number 21,
  "The Iron City" in nine languages in `chain.lines.ts`). Middle (856, 440), 120 across, in the Iron Anchorage (3,1) off the
  south end of the Iron Hills, its mouth facing home. 18,818 blocks, built with the game's own pieces through `TownBuilder`:
  - an outer breakwater of rock walled in stone round a lagoon, eleven round bastions with a gun each;
  - an 8-wide mouth on the west between two gate towers (21 levels, a gun each), barred at the water by a boom of timbers;
  - the lower city on two terraces and a quay: brick and plaster Manor houses, stone warehouses, works with eight tall
    chimneys that smoke, four avenues climbing in flights of stairs, piers into the lagoon;
  - the inner ring on a rock plateau 13 levels up, walled, eight round bastions standing out over the first terrace with
    the heavier guns;
  - the high city: about 40 towers on a street grid, tallest toward the middle (up to level 52): brick towers banded in
    stone under slate or copper-green roofs, arcaded stone towers with corner turrets and a spike, iron-framed tops, arch
    gantries across streets, four clock towers on the spire's plaza;
  - the Iron Spire in three stages with an iron crown, its light at level 62 (the Colossus's height; only the Great
    Lighthouse's 63 is higher).
- **Its guns** (`fighting/iron-city/iron-guns.ts`, read by `wonder-guns.rules.ts`). Its cannons are split into three
  guarded boxes by where each one stands:
  - gate: 2 guns, reach 23, reload 4.6 s, 2 hits a ball, armour 6;
  - wall: 11 guns, reach 22, reload 5 s, 2 hits a ball, armour 4;
  - inner ring: 8 guns, reach 26, reload 5.6 s, 3 hits a ball, armour 6. These are the wonder's own guns, so the
    city's light and its conquest wait for the inner ring alone.

  Armour is the far lookouts' (a chip off the bastion per strike), and a bastion-sized hull lets a ball on the bastion
  strike its gun. Ball power is new in the duel: `FoeArms.power` and `DuelBall.power`.

  The inner ring is in her reach (15) from the lagoon and never from the sea outside the wall; a test holds both.
- **The boom** (`iron-city.rules.ts`). While a gate gun stands, her balls on the boom only puff high over it (a new shield
  hook, `shieldWith` in the guns' rules). When the gate's last gun falls, the drawing blows each timber up in turn, "The
  boom is blown apart: the harbour lies open!" is said, and the gate's stores float out (3 × 220 gold, 16 Blocks).
- **The Iron Fleet** (`fighting/foes/iron-fleet/`). Steam and sail, drawn on the frigate part by two new looks
  (`rig.ts` IRON_LOOK, drawing in `ironclad.ts`) in Look 02's iron livery and the one style's finish (plate seams, rust
  strake, anchors, the style's sails):
  - the ironclad has a ram bow, an armoured battery with three ports a side and two funnels; hits 200, reach 21,
    volley 3, 2 hits a ball;
  - the turret ship has a turret of two guns fore and aft and one funnel; hits 140, reach 23, volley 2, 3 hits a ball;
  - their funnels smoke while they steam near her.

  The `walls` squadron (2 ironclads, 2 turret ships) steams round the city outside the wall. The `anchorage` squadron
  runs east of the Iron Hills.

  Its rules are the Grey Court's (persistence): damage is saved, a beaten ship steams home under the east wall and
  mends, a sunk one is gone and leaves wreckage. It has its card at the helm, its pins and its lines. The city calls the
  `walls` squadron to her the first time she brings down one of its guns in a sortie ("A gun falls, and the city calls
  its ironclads to you").
- **The siege's progression** (`iron-city.show.ts`).
  - On first sight, "The Iron City!" is the caption and its hint is on the passing line. The guide's hand points at the
    gate towers for 14 s.
  - The Missions row (with its tuckable hint, ashore and at the helm, leading while she is near) steps through:
    - "Breach the outer wall: silence the gate towers (n of 2)";
    - "Sink the ironclads (n of 4)";
    - "Silence the inner ring (n of 8)";
    - "Light the Iron Light".
  - Lighting the Iron Light (E at its foot in the lagoon, for the wonder's gold) floats out the treasury, 8 × (900 gold,
    60 Blocks): the biggest pickup in the world. It also gives the unlock "New: iron plate. Every ship of yours +1 Hull
    and +1 Guns".
- **Chimney smoke** from the works while she is within 160 columns. A page handle, `__lc.ironCity` /
  `ironCityOnScreen`, is for scripts.

### Tuning as played (built game, seed 7, her frigate, galleon, frigate, galleon, all Hull 3, Guns 3, Sails 2)
- **Gate.** With the walls squadron away, her fleet broke both gate guns in about 70 s. The boom blew and the stores
  floated. The called ironclads then arrived and, with the wall guns, sank the weakened fleet over the next 40 s:
  "breach in one sortie, at the cost of the fleet unless she runs when the line says they are coming".
- **First tries were far too deadly.** The squadron called on approach, with reload 4 and armour 9, wiped her fleet in
  30 s doing nothing.
- **Inner ring.** Through the mouth into the lagoon, one sortie silenced 1 inner gun and 1 wall gun before the fleet was
  lost. The inner ring was then softened (armour 8→6, reload 5.2→5.6). It is meant to take several sorties.
- I did not play the whole campaign through. Derek's tuning is the one to trust.

### How each part compares (judged at full size, 1x, against the game's own)
- **The city.**
  - From the sea and through the mist (`13-city-from-the-sea.png`, `13-far-through-mist.png`) it is built of the same
    blocks and inks as the Great Lighthouse and Babel (`13-compare-great-lighthouse.png`), and reads as a walled citadel
    with a spire.
  - Close up, the high city (`13-high-city-close.png`) is the best of it: the Free game's own Manor houses stacked into
    towers with slate and copper roofs, turrets and clock faces.
  - Weakest: the outer wall's long face is plain grey stone, more severe than the colourful wonders (on purpose for a
    fortress, but flat). The gate towers fill the frame when she is at the mouth.
  - At night the towers' lit windows read beautifully (`13-night.png`).
- **The ironclads** (`13-ironclads-close.png`, `13-iron-fleet.png`, beside the Grey Court's ships in
  `13-compare-grey-court.png`). They are made with the same hull kit, masts, sails and ink as the Court's ships, now in
  Look 02's iron livery and finish, so they sit in the same family. Their turrets and funnels are plain turned cylinders:
  they read, but are simpler than the Court's chequered sides. I kept them: they do not look out of place beside the
  frigates.
- **Real-speed sequence:** `.context/world-13/pics/cmp-iron2-run-00…11.png` (80 ms apart): the ships ride the swell
  smoothly, with no pops.

### Scenes (tested as the shell opens them, `iron-city.test.ts`)
- `?empire=new&ready=iron-city`: her upgraded fleet before the gate, out of the guns' reach, the squadrons away;
- `ready=iron-fleet`: the walls squadron steaming at her west of the city;
- `ready=iron-breach`: the gate guns rubble, the boom blown, off the open mouth;
- `ready=iron-light`: inside the lagoon by the Iron Light's foot, the inner ring rubble, 9,000 gold;
- `ready=iron-far`: far off, through the mist. Add `&at=night` or `&at=dusk` to any of them.

### Pictures
- In `docs/studio/areas/world/pictures/`:
  - `13-far-through-mist.png`
  - `13-city-from-the-sea.png`
  - `13-helm-before-the-gate.png`
  - `13-iron-fleet.png`
  - `13-ironclads-close.png`
  - `13-breach.png`
  - `13-iron-light-lit.png`
  - `13-night.png`
  - `13-high-city-close.png`
  - `13-from-above-chart.png` (the game's map painter)
  - `13-compare-grey-court.png`
  - `13-compare-great-lighthouse.png`
- Sequences in `.context/world-13/pics/`:
  - `gate-boom-*.png`: the gate falling and the boom blowing, 3 s apart; sheet `gate-sheet.png`;
  - `inner-inner-*.png`;
  - `lit-e-*.png`;
  - `cmp-iron2-run-*.png`.

### Numbers
- Free digest is unchanged at `78d81893…`. `tools/free-graph.test.ts` passes.
- Frames, `empire-speed --quality 0`, 20 s:

  | scene | median | p95 | frames over 50 ms | first frame |
  |---|---|---|---|---|
  | iron-city | 16.7 | 33.3 | 4 | 5.7 s |
  | grey-patrol (same machine) | 16.7 | 33.4 | 11 | 6.5 s |

  Before the keep fix (below), iron-city ran at p95 50–83 ms with 100–290 ms long tasks every few seconds. Its stone is
  now coursed every third level and its sheds are two high, so no mass of it is taken for a castle keep:
  `findCastles` / `gateOf` cost seconds a minute while she was near.
- Memory at ×2 (`page-memory`, 40 s, live heap after a collection):

  | scene | live heap | graphics |
  |---|---|---|
  | iron-city | 205 MB | 343 MB |
  | grey-patrol | 178 MB | 342 MB |
  | open-sea (city far) | 174 MB | same |

  World 10b's open-sea live heap was 171 MB. So the city costs nothing far away, but about +27 MB of live heap when it
  is in sight. The order's "no worse" is **not fully met**; see Asks.

### Tests run (pass)
- `wonders/iron-city.test.ts`, `wonders.test.ts` (iron-city), `fighting/iron-city`, `foes/iron-fleet`;
- `fighting/wonder-guns`, `pins`, `conquest`, `wreckage`, `towers`;
- `parts/actors/ships`, `lighthouses/chain.scene.test.ts` (updated: name 21), `world/big/geography`, `chart`,
  `lighthouses`, `empire-world`;
- `no-throw/001-010`, `opening/before`;
- `app/ready/scene`, `src/i18n`, `tools/free-graph`;
- typecheck, and eslint on every touched folder.
- No fingerprint was re-taken.

### Shared files touched (small)
- World's own:
  - `chart.ts`: the slot;
  - `geography/chains.ts`: the Iron Gate pass moved north to (866, 298), as the city drowns its old spot.
- Lighthouses: `chain.lines.ts` and `chain.ts` (name 21, `LAST_WONDER_N` 21).
- Fighting:
  - `foes.ts`: `FoeArms.power`, carried and compared;
  - `duel.rules.ts`: a ball's power;
  - `wonder-guns.rules.ts`: a box's `pick`, `arms` and `pinBy`, and `shieldWith`;
  - `pins.ts` and `pins.show.ts`: pins keyed by a gun's own `near`, and the Iron Fleet's pins;
  - `wreckage.rules.ts`: `iron-fleet` in `NOT`.
- Sea and Look:
  - `rig.ts`: IRON_LOOK and two rigs;
  - `paint.ts`: an iron paint;
  - `frigate.part.ts`: the iron branch;
  - `empire/style.ts`: iron looks take the iron style.

### Not done
- **The ironclad in her own yard.** It is not offered. The unlock is the city's iron plate (+1 Hull, +1 Guns for every
  ship) instead; see Asks.
- **Memory in sight:** +27 MB of live heap.
- **The view after lighting.** After E lights the Iron Light, the view leaves the helm for the town view, and a burst of
  "New building unlocked!" cards appears (Rider, Pocket park, Shops in the wall). Lighting makes the wonder's buildings
  count as hers. This looks to be the existing wonder-lighting path, not mine; see Asks.
- The boom is timbers (docks), not a drawn chain.
- I did not play the campaign end to end.

### Asks
1. **Sea:** the ironclad as a ship of her yard, behind a flag the siege could set. The look and rig exist: `IRON_LOOK`.
2. **Platform:** `findCastles` / `gateOf` (`src/rules/life/castle.lib.ts`) scan the whole nav graph per castle on every
   dressing poll. A walled wonder full of marble keeps made them the top cost. Caching per plan, or bounding the
   fallback scans, would protect future wonders. Also the city's +27 MB live heap in sight.
3. **Lighthouses / Slice:** lighting a wonder from the helm drops to the town view, and the wonder's roles fire "New
   building unlocked!" cards. Please check whether that is meant.
4. **At merge:** every kept Empire's outer sea is laid anew. The outer hash folds the new slot, and the recipe is at
   version 3.
5. **Derek:** the siege's difficulty: a full upgraded fleet per gate, one or two inner guns a sortie.
