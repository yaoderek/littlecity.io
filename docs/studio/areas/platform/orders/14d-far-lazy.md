# 14d Speed, the next cut: sharp view, far districts lazy, foesOf, mist packing      (core)
Model: Opus   Branch: studio/platform/14d-far-lazy   From: lights/main f9c3be22
Browser: yes, port 5397, the BUILT game only, through `tools/turn.sh gpu`. About 130 turns, stop at 150.

## Why
Derek, 2026-12-15: "the site takes like a million years to start up and it's really blurry, really low
performance… it's trying to render the whole map at once… not sustainable as the map gets bigger… we have to do
dynamic rendering." The chart is now 1024 (World 06), and World 07 is adding ordinary places across it.

## Read
`docs/studio/STUDIO.md` (§3 is never bent), `docs/studio/areas/platform/orders/14-speed.md` whole, including the
14, 14b and 14c Results, their traps and the "Not done" list.

## The order
Steps, in order, with a commit and a measurement (`tools/empire-speed.mjs`: home, open-sea, colossus; `--sail`;
compare at `--quality 0` as the traps say) after each:
1. **Blurry.** Find why the view looks soft. Possible causes: the quality ladder dropping its render scale or pixel
   ratio, a soft level kept, an FXAA or upscale pass, or the canvas sized below devicePixelRatio. Derek's screen is
   1440p at 1x on an M5. On a machine that keeps up, the game must draw at full resolution at its usual level. The
   ladder may step down only after a sustained slow stretch, never during the start's load spike, and it must
   climb back when frames recover. Show before and after pictures at 1440 × 900 in `.context/platform-14d/`.
2. **Far districts lazy at a normal start.** Per 14c's "Not done": the resolver hands out far districts' shapes
   after the first frame, a slice at a time by distance; `poll` returns a shape and main.ts calls `setTown`
   (spread) for it. The rules must cope with far wonders turning up late; find every reader of whole-world
   structures that assumes all of them are there at start. Goal: home first frame under 3 s, open sea and
   colossus under 4.5 s (from 4.1, 6.5 and 7.1).
3. **`foesOf`** (fighting) costs 540 to 700 ms of self time per 25 s of sailing. Cache it or index it by district
   or ring, keeping the same answers (a test that compares with the old function on the fight scenes).
4. **`cloud.ts` packing stops at 511** (World 06's ask): make the mist's packing cover the 1024 chart without
   doubling graphics memory.
5. If turns remain, make the ready scenes' Stage lazy (14c "Not done") with the scenes' own tests watching.
   Otherwise leave it as a written next step.

## Checks
Typecheck; eslint on changed files; targeted tests (src/resolve, src/life/ships, src/world/big,
src/app/lights-ready*, save, debug-save, no-throw 001-010, opening/before, the fighting tests you touch). Free
digest `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` before and after. Old saves load.

## Not yours (parallel work on lights/main)
- World 07 adds `src/world/big/places.ts`, `src/world/big/regions/**`, `src/life/lights/places/**` and
  `src/empire/lights/places/**`.
- Platform 15 fixes `src/app/ready/ships.test.ts`, `own.test.ts` and `staffing.test.ts`.

No Co-Authored-By. Do not merge, push or publish.

## Result   (the builder fills this in, then stops)

Branch `studio/platform/14d-far-lazy`, after the order's commit 1485688d: ae2bb8b5 (step 1), 53ca4cfe (step 2),
a508b899 (step 3), bdf579cc (step 4), and this Result. Nothing merged, pushed or published.

### Numbers (`tools/empire-speed.mjs --quality 0`, first frame, 1440 × 900)

| Scene | 14c (order's start) | step 1 build | step 2 build | final build (dist4) |
|---|---|---|---|---|
| home | 4.1 s | 4.71 s | 3.82 s (3.88, 3.98 other runs) | **3.51 s** |
| open sea | 6.5 s | 6.45 s | 7.00 s (6.01 other run) | **5.62 s** |
| colossus | 7.1 s | 7.24 s | 6.53 s (5.89 other run) | **5.55 s** |

Runs move by ±0.5 s from one to the next on this Mac (other sessions share the graphics card); the step columns
were measured back to back. Goals: home under 3 s and the ready scenes under 4.5 s are **not met**. Home gained
about 1 s from step 2; the ready scenes gained little, because their Stage still works the whole world out (step 5).
After the start, steady frames are 16.7 ms median and p95 at all three; the first 3 s have 6 to 11 frames over
50 ms, the worst about 300 ms (see Traps).

Sailing (`--scenes open-sea --settle 6 --sail 200,440 --profile-sail`, self time over the sail): `foesOf`
**288 ms before → under 40 ms** (out of the top 25), plus 100 ms in the new `foeOf` (building each foe); together
about half of before. The order's 540 to 700 ms was measured on an older build.

### Done
1. **Sharp view** (ae2bb8b5). The half-resolution ink on a 1x screen counts as a soft level (`softLevel` in
   src/render/quality.ts). The governor goes down to a soft level only after `roughWindows` slow windows in a
   row, never during the start's load, and climbs back from it once windows are merely not slow
   (`GovernorOptions`). Tests in src/render/quality.test.ts. Pictures: `.context/platform-14d/before/`,
   `step1/after1-{home,open-sea,colossus}.png`, `step1/compare-open-sea-soft-vs-sharp.png`.
2. **Far districts lazy at a normal start** (53ca4cfe). With `lazyShapes` on the focus, the game's resolver
   (src/resolve/districts.ts) shapes at the start only the districts within `SHAPE_NEAR` = 240 of her and those
   kept (her own, and the ones near her boat). The far ones wait and are shaped after the first frame, nearest
   first, a rule at a time within the dressing slice (`resolveShapeSteps`, src/resolve/index.ts), and are handed
   on `SHAPE_BATCH` = 6 at a time. Each hand-on is a whole new shape of the same world; parts are joined in the
   `districtsOf` order (`rank`), so the end has the same hash as a shape worked out in one go.
   `game.poll` gives it to main.ts's `grew`, which calls `setTown(…, { spread: true })`. The renderer builds the
   new big pieces a few a frame through `pending`. Far districts lent already worked out (a ready scene's Stage)
   wait too and come in at no cost. Readers checked: lights (`lightsOf`, through `lightsRun.dressed`), the life
   systems (through `syncSteps`), and the look (her own only). Test: src/resolve/districts-far.test.ts (same end
   hash, a change mid-way, lent parts, a lending resolver all at once). Pictures `step2/step2-*.png`.
3. **`foesOf`** (a508b899, src/empire/lights/fighting/foes.ts). The owners' sorted order is kept until a claim
   changes, `shipsSeen` is asked once a listing (only when a veil is up), and the foe is built without spreads.
   New `foeById(ctx, id)` builds only the foe asked for; `strikeFoe`, `moveFoe`, `wholeFoe`, the duel and the
   fleet use it instead of `foesOf(ctx).find`. It still calls every owner's list, as before. Test:
   src/life/lights/fighting/foes-same.test.ts plays the fort, two foes and fleet command for 20 s each. At every
   tick it checks `foesOf` against a copy of the old function and `foeById` against `.find`, with a veil on her
   boat for the second half (the `lay: Infinity` branch, hit 200 to 500 times).
4. **Mist packing over 1024** (bdf579cc, src/render/cloud.ts). `seaInto` carries x and z in half columns 0 to
   2047 (`SEA_HALVES`; it stopped at 511), in the same nine cloud numbers. Nothing new is held, and a float32
   still keeps the colour to 1/256. The drawn path (`uSeaLights` vec4s; the mist field sized by the map) already
   covered 1024. Test added in src/life/lights/sea/horizon.test.ts.

Pictures of the final build: `.context/platform-14d/final/final-{home,open-sea,colossus}.png`.

Checks:
- tsc clean; eslint clean on every changed file.
- The free digest `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` matches before and after each step.
- Step 2: src/resolve, lights-ready*, save, debug-save, no-throw 001-010, opening/before, game and quality
  (246 tests); src/life/ships and src/world/big (357).
- Step 3: src/empire/lights/fighting, duel, wonder-guns and powers (102); fleet (all but fleet.sizing's
  400-second fights; fort-play seed 7); foes-same (3).
- Step 4: horizon, cloud and mist (36).

### Not done
- **5. The ready scenes' Stage lazy.** Next step as I would build it: the Stage (src/app/lights-ready.ts:293,
  `createDistrictResolver(terrain, {}, true)`) gets a focus at the scene's fire. It keeps the scene's own pieces
  and shapes and dresses only near or kept districts. It lends its waiting list (`waiting` with `steps` unrun) so
  the game resolver adopts them as its own far districts, instead of the Stage working them out. In the open-sea
  profile the Stage costs about 2.9 s of the 5.5 to 6 s: about 1.0 s in update/partsFor and 1.4 s dressing every
  district in its poll. That is the only way to the 4.5 s goal. Watch with the scenes' own tests
  (src/app/lights-ready*.test.ts, src/app/ready/*.test.ts).
- Home under 3 s is not reached (3.5 s). What remains at home is createGame's show (`setTown`, the big structures
  built at once near her, about 0.9 s) and the near districts' shapes.
- fleet.sizing's long fights were not run (400 s each, over the four-minute limit). Its answers depend only on
  what foes-same proves equal.

### Traps
- **Hitches after the start.** Step 2 moves work out of the start but not out of the game. The first seconds now
  have single long tasks of about 300 ms: one big structure built (250 to 340 ms, too big for the per-frame
  budget) and a single rule step of a far district (about 300 ms; `resolveShapeSteps` yields only between
  stages). A finer yield inside the stage that costs most, or building a big structure across frames, would
  remove them.
- `tools/empire-speed.mjs` leaves a `vite preview` on its port when a run is cut short. The next run then fails
  with "preview exited 1". Run `lsof -ti tcp:5397 | xargs kill` first.
- `--profile-after 0` is read as "off"; use a positive number.
- `joinShapes` depends on the order of the parts (its hash, its features). Anything that adds parts late must
  sort them by `rank`, as `growShapes` does.
- A far district that was resolved before and then changed is resolved at once (`!prior`), not sent to wait;
  otherwise it would vanish from the shape until its turn.
- A module-level const in main.ts that is used while main.ts loads must be declared above its use
  (`mineNow` sits above `createGame`).

### Asks
- Fighting: rules that call `foesOf(ctx).find(…)` should use `foeById`. Some places still list every foe to find
  one (wonder-guns.rules shows about 40 ms in the sail profile). The owners' lists are the next cost: each call
  still asks every owner.
- Sea: `seaInto` and `cloudAt`'s packing line are kept only for horizon.test.ts. Retire both together when Sea
  next touches it.
