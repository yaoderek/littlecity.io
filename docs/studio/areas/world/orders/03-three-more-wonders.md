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

## Result   (the builder fills this in, then stops)
