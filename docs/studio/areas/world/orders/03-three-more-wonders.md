# World 03 Three more wonders: the Upside-Down City, the Sky Village, the Colossus      (core)
Model: Opus   Branch: studio/world/03-three-more-wonders   From: lights/main (World 01, 02 merged)
Browser: yes, one, port 5375. Slice 01 runs beside on 5377 and owns `src/life/lights/lighthouses/`, the camera
(`src/render/` view and the helm's), `src/life/lights/home/` and the mist. About 130 turns, stop at 150.

## Why
Read `docs/studio/FIRST-PRINCIPLES.md` (the world chart) and World 01's Result
(`docs/studio/areas/world/orders/01-the-hand-made-world.md`): the chart is `src/world/big/chart.ts`, the wonders
`src/world/big/wonders.ts` and `src/life/lights/wonders/`, the streaming `src/render/stream.ts`. Derek wants "the
crazy builds, like stuff even beyond these": each one wilder than its Global Village showcase picture, not a copy.

## Build, in its chart slot, each with its lighthouse and a scene like World 01's
1. **The Upside-Down City** (`ready=upside-down`): a whole city hanging under a stone stalk over its island,
   roofs pointing down, a stair down the stalk, its light at the stalk's top. Start from `server/showcase-fantasy.ts`
   `upsideDown`; bigger and taller.
2. **The Sky Village** (`ready=sky-village`): houses on tall pillars high over the sea, joined by arch bridges in
   tiers, its light on the highest pillar. Showcase picture: `sky-village.png`.
3. **The Colossus** (`ready=colossus`): a giant figure of stone blocks standing astride a harbour mouth, one foot on
   each side, the sea channel between its legs wide enough for her ship, the light held up in its raised hand. New.
World 01's tree was tidier than its showcase picture: if a bough or tier would collide, move it rather than drop it.
Judge each one against `prague/.context/wt-showcase/.context/showcase/` pictures; if it isn't as striking, it isn't
done.

## Not yours
Lighthouse rules, the camera, the mist (Slice 01's). No new mechanics. Free line
`78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` unchanged.

## Done when
Per wonder, pictures at 1440 × 900 in `.context/world-03/`, every one opened: `<id>-far.png` (from far off),
`<id>-near.png` (from her ship, a camera of your look tool pulled back if the helm can't see it all), and one by
dusk; the Colossus also `colossus-under.png` (her ship between its legs). Frame time in each. Targeted tests
(`src/world/big`, `src/life/lights/wonders`), eslint on your files, every-scene for your scenes on seed 7. A commit
after each wonder.

## Asks

- **Camera (Slice/camera owner).** The helm camera cannot frame a wonder 50 to 62 levels tall from where her ship
  lies; at the helm you see its foot. Every picture here leaves the helm (`look.mjs --leave 1 --pose`). A pulled-back
  eye when she lies off a wonder would show players what the pictures show.
- **Far silhouettes (World 02 / render).** Seen from near the Colossus, the Sky Village's far silhouette (coloured
  blocks on pillars) and the Cathedral's spires stand in the foreground and clutter the view: the near/far line
  is drawn by distance from her, not by what the camera looks at.
- **Lighthouse rules (not mine).** The Colossus slot stays `guarded: true`, with no guns built; its scenes lie
  off it unguarded. The middle sea still has no light of the chain's (the scenes light their water with
  `addSeaLight` as World 01's did).
- **A second ship by the Colossus.** A dark low ship (a wreck or a nation's boat, not mine) lies beside her in
  both Colossus scenes; whoever owns it may want it kept clear of the channel.

## Result   (the builder fills this in, then stops)

**Built** (branch `studio/world/03-three-more-wonders`, three commits, one per wonder):

- **The Upside-Down City** (`src/life/lights/wonders/upside-down.ts`, slot 48 → 64): a crag, a 3×3 marble stalk
  with a stair winding round it, a city of 40 squares (church, spire, clock tower, four windmills, fountains,
  stalls, gardens, ladder huts bracketed over the drop) on a ten-tier arch pyramid stood on its point; the stalk
  goes on up through it to a second, smaller city balanced on the first, and the light on top at level 56.
  6346 blocks. Scene `ready=upside-down`.
- **The Sky Village** (`sky-village.ts`, slot 56 → 64): some fifty houses on marble slabs at the tops of tall
  pillars out of the sea, in three rings climbing in tiers six levels apart to a hub, arch bridges along each
  tier and up the four spokes; a stone stair tower from the island to the hub; out of the hub the highest pillar,
  the light on its slab at level 50. 2749 blocks. Scene `ready=sky-village`.
- **The Colossus** (`colossus.ts`, slot 56 → 64): a stone giant astride the mouth of a ring harbour, facing home,
  a foot on a pedestal on each headland, legs leaning in to an arch at the hips, skirt, belt, chest, a crowned
  head with a face (two hollow eyes, a nose), one arm at its side and the other raised out over the harbour, the
  lighthouse in its hand at level 62 (it beams at dusk). The channel between its feet is open water 13 columns
  wide, nothing in it below level 12 (her hull is 1.25 wide). A harbour town round the basin behind it: houses,
  landing stages, palms. 2515 blocks. Scenes `ready=colossus` and `ready=colossus-under` (her ship in the channel
  between its legs, bow to the harbour).

Every part that would hang steps out one square a level beside one standing, so nothing grows a post: a test
(`wonders.test.ts` `posts`) checks it for all three, with slot size, light at the top under level 64, and the
Colossus's channel.

**Pictures** (`.context/world-03/`, 1440×900, all opened; posed camera, `--leave 1`; frame mean / p95):

| picture | ms |
|---|---|
| upside-down-near.png | 31.4 / 50.0 |
| upside-down-dusk.png | 31.4 / 50.0 |
| upside-down-far.png | 53.2 / 66.7 |
| sky-village-near.png | 16.7 / 16.7 |
| sky-village-dusk.png | 16.7 / 16.8 |
| sky-village-far.png | 20.7 / 50.0 |
| colossus-near.png | 16.7 / 16.7 |
| colossus-dusk.png | 16.7 / 16.7 |
| colossus-far.png | 19.3 / 33.4 |
| colossus-under.png | 16.8 / 16.8 |

The Upside-Down pictures were taken while other sessions shared the graphics card; the later ones on a quiet card.

**Tests** (all through `tools/turn.sh heavy`, all pass): `src/life/lights/wonders/` (wonders.test.ts, 10 tests),
`src/world/big/*.test.ts` (empire-world, finds, lighthouses, nations, save, towns: 286 with the wonders),
`no-throw/001-010`, `opening/before`; every-scene seed 7 parts 1, 4, 5, 6 (the parts holding upside-down,
colossus-under, colossus, sky-village); `tsc --noEmit` clean; eslint clean on my files. Free line still
`78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`. No fingerprints re-taken.

**Tool:** `src/life/lights/wonders/testing/look.mjs` gained `--out <dir>` (picture folder under `.context`) and
`--url` (use a running preview server instead of starting one).

**Traps:** a picture command looped in zsh over `$VARS` does nothing (no word splitting), so write the commands
out. In the look tool a higher zoom is closer (0.9 frames a 64 wonder, 0.45 is far). Run every-scene with
`--project unit` (without it the e2e global setup is started and the run hangs); each part takes about 150 s, so
run one part at a time. To find which part holds a scene, list `ALL` from `every-scene/check.ts`
(index mod 6).

**Unfinished:** nothing in the order. The Colossus is blocky by nature of the blocks (it reads as a giant, a
little robot-like); a later pass could give it a cape or a shaped helmet.

