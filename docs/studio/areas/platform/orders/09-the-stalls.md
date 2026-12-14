# 09 the stalls            (fix, by measure)
Model: Opus   Branch: studio/platform/09-the-stalls   From: lights/main with Platform 08 merged
Starts: when a browser is free and the first ten minutes' orders are not waiting for it. Browser: yes
(short measured runs only). About 100 turns.

## What the player gets
The game does not hitch. A ship setting out, the first dawn, a scene opening and a hulk sinking each pass
without a frame she can feel, and an edit to a town with chains keeps its room to grow.

## What has been measured (each by a different agent; measure again before you mend)
- A ship sets out: one frame of 60 to 100 ms. `stepShip` (`src/life/lights/ships/fleet.system.ts`) →
  `planDeparture` → the sea graph in `src/rules/life/ship-routes.ts` (Platform 02's Result, line 92 on).
- The first dawn on seed 7: the `harbour` step (`src/life/ships/harbour.system.ts`) takes 97 ms at sky
  455 s and 41 ms at 469 s, most likely a ship's visit beginning (Home 05d's Result).
- A scene opening: 180 to 230 ms of stalls before anything is done. Never looked at.
- A hulk sinking: one frame of 47 to 84 ms (Sea's and Fighting 02b's Results).
- An edit with chains costs 3.68 ms of the 4 allowed (`npm run perf:edit`).

## Done when
- For each of the first four: the cause named in a sentence, and on seed 7 in the built game, with
  `--vsync`, no frame over 33 ms in that moment, measured three times (the numbers in the Result). Where
  a cause cannot be mended inside this order, say what would mend it and move on.
- An edit with chains costs 3.0 ms or less, or the Result says what the 3.68 is spent on and what it
  would take.
- **Free build does not change.** `ship-routes.ts` and `harbour.system.ts` are Free build's too: the
  same answers, sooner or spread over frames, never different ones. The Free build line prints
  `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`, and Free build's own ship tests pass.
- The other helm checks (`jobs.frame.active === 'helm'`) move to `atHelm()` (Platform 07's ask).
- Targeted tests for what you touch, typecheck and eslint on your files.

## Yours to touch
`src/rules/life/ship-routes.ts`, `src/life/ships/harbour.system.ts`, `src/life/lights/ships/fleet.system.ts`,
the scene opener in `src/app/ready/**`, the sinking's drawing where the frame is lost; the helm checks.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/platform.md` above its Log. Platform 02's Result (how
the freeze was measured; `perf.mjs` without `--vsync` shows false stalls).

## Not in this order
New drawing, new rules, any number the player meets. The Windows shader freeze (mended, live).

## Result   (the builder fills this in, then stops)

Built on `studio/platform/09-the-stalls`: mend 1 `30ab5629`, mend 2 `ef18f827`, this Result in the commit after.
Measured with `.context/stalls/watch.mjs` (left untracked in the worktree): headless Chromium on the real
graphics card (Metal), vsync, 1440 × 900 at 1x, rAF timestamps, every frame of 33 ms or more listed. Another
agent's browser may have been running beside it. Picture: `docs/studio/areas/platform/pictures/09-the-stalls-cog-sets-out.png`
(`ready=trader`, a deal done by the hook, at 25 s, just after the ship setting out).

### Done
- **A ship setting out: cause named, mostly mended, not yet under 33 ms every time.** Cause: in `ready=trader`
  (seed 7) a visiting ship that has finished its stay calls `planDeparture` (visit.ts, moored, once a second).
  That is the first plan on this map to cross the whole sea, so her field (a fresh one: its key holds the
  other ships' hulls) worked out all 251 tiles there and then (24–28 ms), and the plan then tried five clear
  points, each its own Dijkstra over about 50,000 columns (7–8 ms each, the first 11). Measured by timing
  each part in the page: 65–73 ms in one call. Mends, all in `src/rules/life/ship-routes.ts` and all giving
  the very same numbers:
  1. The search written out without a call per neighbour; whether a hull fits kept beside the column's room
     read once (`SeaField.col`, the very number `at(x + 0.5, z + 0.5)` gives); a big map's field remembers what
     each column is (open, blocked inside, at the water's edge) and skips a sample's hypot when it is certainly
     no nearer. Node, seed 7's world: cold field + search 56 → 21 ms.
  2. A new big-map field copies, tile by tile, the numbers of another field on the same scan box wherever no
     column within reach of the tile differs (another ship alongside changes 3–20 columns). The harbour
     (`harbour.system.ts`) works the newest field out six tiles a frame ahead (`seaAhead`), and once it is all
     worked out it lends to the fields made after it. Her departure's tiles: 25 → 2 ms.
  3. Eight sea graphs kept, not four (five clear points each their own graph thrashed a cache of four when
     she asks again each second while a lane is crossed).
  The departure now costs about 32 ms in one call, nearly all of it the five searches. Frames at her setting
  out, minified build, three runs: **50.0, 33.3, 33.3 ms** (a fourth, for the picture: 33.3). Before: 83.3 and
  66.7 ms. 33.3 is one missed vsync, so the order's "no frame over 33 ms" is met only by a hair or not at all.
- **Free build unchanged:** `node tools/digest.mjs | grep -v '^empire\.' | shasum` is
  `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` before and after. On a map of the island's size a field is
  still worked out whole when made (no tiles, no lending, `seaAhead` does nothing).
- **The first night (`ready=night`, 45 s, one run):** no frame of 33 ms or more after the opening. Whether
  the dawn came inside those 45 s was not checked: see Not done.
- **A raid (`ready=raid-cannon`, 40 s, one run):** after the opening, three single frames of 33.3 ms, none longer.

### Not done
- **Departure under 33 ms every time.** What would mend it: the five searches. Either the plan stops
  searching each clear point's whole sea (a Dijkstra that settles only until the nearest five edge points of
  the needed side are settled; the graph then needs a "settled" mark, since routeTo and the edge filter read
  `cost` directly), or visit.ts plans her way out over several frames while she waits alongside (she asks
  once a second; a resumable search started the moment her stay is over). Not in my files, or too deep for
  what was left.
- **The first dawn's harbour step (97 / 41 ms):** not measured or named. I did not find a scene that reaches
  sky 455 s quickly. Likely cause from the code read: at first light the ships alongside each wait their own
  while (`r(ship, 'dawn') * 75`) and then each plans its departure as above, so mend 2 should help it too, but
  that is not measured.
- **A hulk sinking (47–84 ms):** not measured or named; no hulk scene found in `lights-ready.ts`'s list in the
  time left.
- **A scene opening (180–230 ms; I measured 250–333 ms):** cause named from the profiles: the first frame after
  the 2.6–3.5 s boot task builds the props' meshes for everything in view (render, not my files). What would
  mend it: build those meshes inside the boot, before the first frame, or a few a frame behind a held picture.
- **An edit with chains:** not mended. `npm run perf:edit`, twice: chains' `dressed` 3.77 / 4.94 and
  3.58 / 4.65 ms (median / worst; the plain town 2.96 and 2.69). The 0.6–1.0 ms over the plain town is the
  chains' own dressing; I did not take it apart.
- **Helm checks to `atHelm()`:** not moved, on purpose. The readers in `src/life/lights/sea/start.ts` are the
  setter's own inputs (line ~1197 reads the job and calls `setAtHelm`), and the opening film sets `atHelm()`
  true with no helm job, so moving the sea's eye-dependent drawing to it would draw the horizon during the
  film. `src/life/lights/ships/start.ts:372` acts on the job (`leave()`), it does not ask. The two true
  askers are in `src/app/main.ts` (shared): see Asks.

### Tests run
`src/rules/life/sea-graph.test.ts` (new, 6: the old search kept and compared on 48, 96 and 256 maps and in
a district box; a lazy field equals the whole field sample by sample; a field borrowing tiles from one on
nearly the same shore equals its own whole field: each checked to fail on a deliberate change),
`sea-field`, `ship-routes`, `berths`, `waterway`, `L32.stranded` and all of `src/life/ships` (93 passed, 1
skipped). `tsc --noEmit`, eslint on my three files.

### Traps
- Rules code may not read the clock (eslint `no-restricted-globals`): `seaAhead` takes a count of tiles, not ms.
- A big-map field made for a harbour check reads one tile; the fields a whole voyage was planned in are soon
  pushed out of `recent` (four) by them and by the districts' fields, so lending goes through `lender`.
- `ready=trader`: `towns.here()` is null for about 7 s after the page opens; the deal must wait for it.

### Asks
1. Shell (`src/app/main.ts`): its two helm askers (`announce`, line ~433, and towns' `atHelm`, line ~749)
   may move to `atHelm()` from `src/life/lights/at-helm/at-helm.ts`.
2. Sea (`src/life/ships/visit.ts`): to get the departure under one frame, plan the way out over frames while
   she waits alongside (see Not done).
3. Render: the scene-opening frame (see Not done).

## After the merge (director, 2026-12-14)
Merged (part). The Free line unchanged (`ship-routes.ts` and `harbour.system.ts` are Free build's: the new
`sea-graph.test.ts` holds the old search beside the new); typecheck and eslint clean; rules/life, ships, lights ships,
ready/ships and every-scene seed 7: 24 files, all passed. Not seen by eye: a measure only. Rulings on the Asks:
1 yes, in 09b (`main.ts`'s two askers to `atHelm()`); 2 yes, Sea's `visit.ts` plans her way out over frames while she
waits alongside, in 09b with leave to touch it; 3 yes, the meshes in view built while the scene loads, in 09b with
leave to touch the render's first build. The dawn and the sinking want scenes of their own first.
