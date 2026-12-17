# Sea 31 Esc leaves, S backs; first sights of every wonder; the windmill's preview; fewer animals      (core)
Branch: `studio/sea/31-keys`   Worktree: `prague/.context/wt-studio-sea31`   From: lights/main (latest)   Port 5394.
Model: Opus 5.5.

## Derek, 2026-12-16 (his words)
1. "I don't know why you made S the exit button. S should not be the exit. Exit should always be Escape. S could be
   reverse on the boat."
2. "Sometimes I'll click Escape and it'll send me all the way back to the frigate at the start."
3. "When you meet any wonder, you should play the cutscene. I don't know if it does this, but it should definitely do this."
4. "Glitch where I click on a windmill and try to place it down but it doesn't preview the windmill itself when I'm
   hovering over the ground."
5. "The animals are all pretty good. I like the quality. They're just a little too frequent, a little too many of them …
   decrease their frequency by one half. Make them a little more rare. There's a little too many, it's kind of lagging the
   game a little."

## What the player gets
1. **Esc leaves the helm** (one press, with Sea 27's glide back up); **S slows and backs** her (as before Sea 26: brake,
   then astern slowly); the keys line says "W sail · S back · A/D steer · click fires · T target · Esc leave". Sea 26's ↓ for
   backing off a pier folds into S. The mouse is freed when she leaves (pointer lock released). Phones keep the button.
2. **Esc never jumps elsewhere**: find why Esc sometimes sends her "back to the frigate at the start" (likely: Esc while
   command had passed, or while a card/map/fly was open, takes the helm of the first ship or resets the view to a stale
   ship's spot; or the builder view's Esc "reset view" fires after the helm's): reproduce, fix at the cause, test.
3. **Every wonder's first sight plays its look-round** (the existing `firstVisit` / `seaWondersSeen` in
   `src/life/lights/sea/start.ts`): check it fires for every wonder on the chart including the Iron City, the Great
   Lighthouse and any wonder added since, on first coming within sight at the helm (not only on arriving), once; and its
   name card. Test that every wonder in the chart has one.
4. **The windmill (and every special piece) previews** its ghost on the ground under the pointer before placing, like a
   House does; find why the windmill's doesn't (Slice 04e made it a Blocks-priced special) and fix for all specials.
5. **Animals half as many**: halve the rate and the count of every sea-life and land animal (Life 01 / Look 03: pods,
   whales, turtles, fish schools, flying fish, gulls at coasts and spots, terns) so they are rarer; say the before/after
   numbers and the frame/memory cost before/after at ×2.

## Every order of this batch
No hard turn cap; high quality bar; commit after each unit, no attribution lines. Read `docs/studio/HOW-TO-WORK.md`,
`STUDIO.md` §3, `FIRST-PRINCIPLES.md` first. Browser only through `tools/turn.sh gpu`, 1440 × 900. Free build unchanged:
`node tools/digest.mjs | grep -v '^empire\.' | shasum` prints `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`;
`tools/free-graph.test.ts` passes. Player lines in nine languages. Visual changes judged by full-size frames beside the
Free game's own (`little-city-quality-bar-visuals`). Targeted tests; typecheck via `tools/turn.sh heavy npm run -s
typecheck`. Other agents beside you in `prague/.context/wt-studio-*`: never touch their worktrees; small edits to shared
files said in the Result. Write the Result at the end of the order: what changed, numbers, scenes, pictures, not done, Asks.

## Result (2026-12-17, branch `studio/sea/31-keys`, from 3dd7994a)

**Done.** Each fix was played in the built game: `vite build` into `.context/sea-31/dist`, the base built the same way into
`dist-base`, preview on 5394, `tools/turn.sh gpu`, 1440 × 900 at 1x, seed 7. Script:
`src/life/lights/sea/testing/sea31.mjs` (`--only esc,back,sight,mill,count`). The Free digest is `78d81893…` before and
after every commit.

**1. Esc leaves, S backs** (`src/empire/jobs/`: `frame.ts`, `input.ts`, `types.ts`, `helm.ts`)
- **One Escape leaves the helm**, with Sea 27's glide back up, and lets the mouse go.
  - When Chrome holds the cursor it takes that Escape itself and never passes it to the page. So a hold that is let go
    while the page still has the keys counts as Escape, and the helm is left.
  - A hold lost by switching away (the window's blur or the tab hiding, within 400 ms either way) only frees the mouse.
    The helm goes on, and a click takes the mouse back.
  - The decision is a pure function, `lockLoss` in `input.ts`, and is tested.
  - With a card open at the helm, Escape closes the card first, as before.
- **S slows, stops, then backs her gently**, as the down arrow did. `JobInput.leave` is gone. The phone keeps its Leave
  button.
- **The keys line** now reads "W sail · S back · A/D steer · click fires · T target · Esc leave". The armed and unarmed
  forms match. All nine languages are done (`gun.lines.ts`, Fighting's `target.lines.ts`).
- **Seen:**
  - One Escape at the helm left it and the view glided back over her (`now/esc-left.png`).
  - S held for 4 s took her speed 0 → −0.54 → −0.72 while still at the helm (`now/back-held.png`, which shows the
    new keys line).

**2. The Esc bug's cause.** In the Empire, an Escape with nothing open called `nav.reset()` (`src/ui/interface.ts`). That
glides the builder's view to `homeCamera()`, the opening view over the landing, which is the wreck in chapter 1. The
helm is left with an Escape (a second one before this order). So the next Escape, or one pressed while the glide back
ran, threw the view from wherever she was all the way home.
- **Reproduced on the base:** at the helm in `helm-chart`, one Escape left the helm, and a second Escape moved the view
  33 columns, from her at (61, 91) to (93.5, 84.5) at zoom 1.27, the opening view (`before/esc-after-three.png`). Far
  out at sea it is the whole way home.
- **Fix:** in the Empire, Escape never moves the view. It only closes what is open. H still goes home. The corner's
  "Esc reset view" hint is gone in the Empire; the Free build keeps both, unchanged.
- **Seen:** after the fix, three Escapes moved the view 0.0 columns (`now/esc-after-three.png`).

**3. Every wonder's first sight** (`src/life/lights/sea/first-sight/`, `sea/start.ts`)
- **Checked:** every slot on the chart has a recipe, so every wonder is built and has a look round. That is 11 wonders,
  the Iron City and the Great Lighthouse among them. The look round starts on first coming within sight: within
  `WONDER.reach` (90) columns of the wonder's edge, which is 150 columns from the Iron City's middle. It plays once and
  is kept in `seaWondersSeen`.
- **Bugs found and fixed:**
  - **The Great Lighthouse's name card was in English for every language.** Its light is the chain's `great`, not
    `wonder-great-lighthouse`, so the card fell back on the chart's English name. Now `wonderLightId` gives the right
    light.
  - **Where two wonders' waters overlap, only the nearer one counted.** The Iron City's waters reach into the Sea Wall's.
    The Iron City's first sight waited until it was the nearer, and when it began, the nearer Sea Wall cut it off in
    the same frame. Seen in the built game: no look round at all in `first-sight-iron`. Now a wonder not yet seen, or
    the one whose look round is showing, comes first.
  - **The look round showed the unexplored part of a wonder as a dark shape in the mist.** On the Great Lighthouse that
    was almost all of it. On first sight she now "has seen it whole": its footprint is explored (`seeWonder`, a few
    dozen field looks, under 1 ms), so it shows in its colours. Before and after: `probe/mist-ab.png`.
- **Tests:** `first-sight.test.ts` covers:
  - every slot has a recipe;
  - every wonder's name is its chain name;
  - sailing in toward each of the 11 wonders, its look round begins exactly once, with its name;
  - it begins on the first frame within sight;
  - a look round across the Sea Wall plays out for more than 8 s;
  - the whole footprint is explored.

  `scenes.test.ts` opens the three scenes as the shell does.
- **Scenes:** `?empire=new&ready=first-sight` (the World Tree), `first-sight-iron`, `first-sight-great`. In each, her
  frigate is at the helm 8 columns inside the wonder's sight, bow on it, by day. As the helm is taken, the look round
  plays.
- **Seen:** in all three the name card was up at 1 s ("The World Tree", "The Iron City", "The Great Lighthouse"). The
  eye went out and round the whole wonder and was back on her by about 11 s. Sheets: `now/sheet-first-sight.png`,
  `sheet-first-sight-iron.png`, `sheet-first-sight-great.png`. Full frame: `now/first-sight-iron-04s.png`.

**4. The Windmill's preview** (`src/ui/lights/gate.ts`, `src/render/index.ts`, `src/render/api.ts`, `src/ui/interface.ts`)
- **There were two causes.**
  1. **The ghost asked for the gold.** The preview asked every special piece not yet held for its gold price (the
     Windmill's is 90). Since Slice 04e the click buys it with 2 Blocks. So with the gold short, which is the bread
     chain's whole moment, the ghost showed a red refusal frame on the pale square, though the click would place the
     mill. Now a piece priced in Blocks is asked for its Blocks. The Stall's preview had the same bug and is fixed too.
  2. **The ghost had no sails.** Even when shown, it was only the tower: its cap and sails are life's parts at the
     'mill-hub', which the ghost never drew, so it was a faint white stub. In the Empire the ghost now draws them, sized
     as L03 sizes them (`Ghost.dress`). The Free build never sets `dress`, so its ghost is drawn as before.
- **Seen:**
  - `bread-mill` with the Mill in hand on the pale square: before, a red frame; after, the windmill with its sails, at
    the scene's zoom and close up (`.context/sea-31/mill-before-after.png`).
  - Every special on the bar in `town` (Stall, Fountain, Windmill, Lighthouse) previews as itself on open paving
    (`probe/sp-sheet.png`).
  - Cannon and Monument were not on that bar. Their ghosts are their generators' meshes, which the change leaves
    alone.

**5. Animals half as many** (`sea/life/settled.ts`, `sealife.show.ts`, `sea/fishing/fishing.show.ts`, `finds/finds.system.ts`)

| | before | after |
|---|---|---|
| turtles (share of cells, desktop cap) | 0.4, 4 | 0.2, 2 |
| reef fish schools | 0.5, 5 | 0.25, 3 |
| gulls at coasts | 0.6, 2 | 0.3, 1 |
| terns | 0.5, 3 | 0.25, 2 |
| sheep | 0.4, 6 | 0.2, 3 |
| a pod comes every (s of good water) | 75 | 150 |
| dolphins in a pod | 3 to 5 | 2 to 3 |
| a whale every (s of deep water) | 67.5 | 135 |
| flying fish: every (s), how many | 23, 4 to 6 | 46, 2 to 3 |
| gulls over a fishing spot | 3 | 2 |
| gulls over a find's shoal | 2 | 1 |

Floes are ice and stay as they were. Gulls sitting on a wreck or a beacon are part of the find and stay.

- **Drawn round her on average,** sampled over the whole chart's water (`fewer.test.ts`, which asserts each is under 0.6×):
  - turtle 1.24 → 0.59
  - reef 1.14 → 0.59
  - gulls 1.56 → 0.70
  - tern 1.71 → 0.98
  - sheep 1.78 → 0.88
- **In the built game:** `dolphins`, W held for 60 s, sampled every half second. The mean drawn at once fell from 20.4 to
  10.2:
  - turtles 4 → 1.1
  - reef 4.8 → 2.8
  - gulls 2 → 0.95
  - terns 3 → 2
  - sheep 5.5 → 2.6
  - dolphins 0.93 → 0.72
  - flying fish 0.16 → 0.07
- **Frame and memory at ×2:** `tools/empire-speed.mjs --dpr 2 --quality 0 --memory --seconds 8`, base / mine.

  | scene | js life | draw | steady p95 | JS heap | renderer |
  |---|---|---|---|---|---|
  | dolphins | 3.1 / 3.7 ms | 2.4 / 4.7 ms | 50 / 50 ms | 151 / 135 MB | 421 / 390 MB |
  | warm-banks | 2.7 / 2.8 ms | 2.6 / 2.8 ms | 83 / 83 ms | 136 / 139 MB | 412 / 404 MB |

  The Mac was at load 17 to 18, one run each, so these frame numbers are noise and not a finding either way. The
  honest saving is the counts: half the creatures drawn.

**Checks**
- Typecheck is clean. eslint is clean on every changed file.
- vitest passed (targeted), 194 + 43 tests:
  - `src/empire/jobs/`;
  - `ui/lights/gate.test.ts`;
  - `sea/first-sight/`, `sea/life/`, `sea/fishing/`, `sea/chart/`;
  - `app/ready/scene.test.ts`, `src/i18n`, `tools/free-graph.test.ts`;
  - `finds/`, `at-helm/at-helm.test.ts`, `ui/lights/guide/`.
- `perf:edit` was not run: nothing here runs on an edit. No world-making file was touched.

**Pictures** (in `.context/sea-31/` of this worktree; I opened each)
- `before/`: `esc-left.png`, `esc-after-three.png` (the jump home), `mill-ghost.png`, `mill-ghost-close.png` (the red
  frame).
- `now/`: `esc-left.png`, `esc-after-three.png`, `back-held.png`, `mill-ghost.png`, `mill-ghost-close.png`,
  `first-sight*-NNs.png` and the three `sheet-*.png`.
- `mill-before-after.png`.
- `probe/sp-sheet.png` (the four specials' ghosts) and `probe/mist-ab.png` (the look round before and after seeing it
  whole).

**Not done, and judgement calls**
- **Not checked by a person:** the browser's own Escape over a held cursor, and switching away at the helm. Headless
  Chromium gives no pointer lock, so only the decision is tested, not the event order on Derek's Chrome. Please press
  Esc once at the helm and alt-tab once.
- **Wonders pop in:** a wonder far from where she was is built by the stream as the eye swings out. On the World Tree
  the crown popped in at about 1.5 s; on the Iron City the high city came in during the first 2 s.
- **My call:** seeing a wonder at first sight explores its footprint on the map. It reveals the wonder, not the sea
  round it.
- **The chart during a look round:** the round chart showed blank paper with only her mark in the Iron City's look round
  (Sea 26's chart). I did not look into it.
- **Pod size:** a pod is 2 to 3 dolphins now, which reads as a pair more than a pod. Raising `POD_N` to [3, 3] keeps
  "half as often" and a proper pod.

**Files outside Sea's folders** (small; owners named)
- Jobs: `src/empire/jobs/{frame,input,types,helm}.ts` and their tests.
- Interface:
  - `src/ui/interface.ts`: Escape never moves the Empire's view, and the Esc hint is Free only, plus the ghost's `dress`
    flag.
  - `src/ui/nav.ts`: comments only.
  - `src/ui/lights/gate.ts` and its test.
- Render / Platform: `src/render/index.ts` (`ghostDress`, used only when `dress` is set) and `src/render/api.ts`
  (`Ghost.dress`).
- Fighting: `fighting/target/target.lines.ts` (the keys line).
- Life: `sea/life/settled.ts`, `sealife.show.ts`; `finds/finds.system.ts` (one gull over a shoal).

**Asks**
1. **Director, for Derek:**
   - Is a pod of 2 to 3 right, or keep pods at 3 and only make them rarer?
   - Should seeing a wonder explore it on the map? (It does now.)
2. **Platform:** warm a wonder's chunks when it first comes within sight, or hold the look round until they are built,
   so nothing builds in front of the eye during a first sight.
3. **Platform/Render:** the Free game's own Windmill ghost has no sails either. `Ghost.dress` is there if Free should
   have them (a Free change, so not mine).
4. **Sea 26's owner:** the round chart is blank during a wonder's look round.
