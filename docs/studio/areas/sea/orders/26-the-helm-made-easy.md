# Sea 26 The helm made easy: a mini-map, S to leave      (core)
Branch: `studio/sea/26-helm`   Worktree: `prague/.context/wt-studio-sea26`   From: lights/main (latest)   Port 5394.

## Derek, 2026-12-16 (his words)
"You should have a mini-map when sailing, and delete [the Leave button]: just make pressing S instant leave."

## What the player gets
1. **A mini-map at the helm**: a small round chart in a corner (bottom left or top left: clear of the Missions card at top
   right, the patrol card at top left, and the keys line), drawn from the world map's own painting (`src/render/worldmap*`,
   its mist and explored haze), her ship at the centre pointing her way, her fleet as dots, foes in sight as red dots,
   towers, places and wonders she has seen as small marks, home marked; it turns with her or keeps north up (your call:
   say which reads better). Cheap: painted a few times a second from the already-painted map, no new full-screen target.
2. **S leaves the helm at once** (as Leave does now), and the Leave button goes. Check what S did before (slowing,
   backing): with W released she should coast to a stop by herself; if backing off a pier needs a key, keep it on another
   key and say which. The keys line at the bottom says "S leave".

## Every order of this batch
Model: Opus 5.5. No hard turn cap; high quality bar; commit after each unit, no attribution lines. Read
`docs/studio/HOW-TO-WORK.md`, `STUDIO.md` §3 and `FIRST-PRINCIPLES.md` first. Browser only through `tools/turn.sh gpu`, at
1440 × 900. Free build unchanged: `node tools/digest.mjs | grep -v '^empire\.' | shasum` prints
`78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`; `tools/free-graph.test.ts` passes. Every player line through `t()` /
`*.lines.ts` in nine languages, same change. Empire old saves need not be kept (must open without throwing). Targeted
tests; typecheck via `tools/turn.sh heavy npm run -s typecheck`. Prepared `ready=` scenes for what you change; pictures
from the built game in `.context/<order>/`, opened before saying a thing is in. Other agents run beside you in
`prague/.context/wt-studio-*`: never touch their worktrees; small edits to their files only when needed, said in the Result.
Write the Result at the end of the order: what changed, scenes, pictures, what is not done, tests, Asks.

## Result (2026-12-16, branch `studio/sea/26-helm`, from ad11f48a)

**Done.** Seen in the built game (`vite build`, preview on 5394, `tools/turn.sh gpu`, 1440 × 900 at 1x, seed 7).

**S leaves the helm** (`src/empire/jobs/`: `helm.ts`, `input.ts`, `types.ts`, `frame.ts`)
- S is the helm's own key now (`JobInput.leave`): one press and the helm is left at once, as Leave did. Seen: at 3.3
  columns a second, S took her off the helm in the same frame, the chart went, and she coasted to 0.02 by herself in
  3 s while the view glided up.
- **The Leave button is gone** at the helm with keys (`Job.keyLeaves`). **A phone keeps it**: there is no S there.
  Escape still frees the mouse and a second Escape leaves, as before.
- **Before, S was slow, stop, then back gently.** With W let go she already glides to a stop (the voyage sets the
  throttle to 0 off the helm too). Backing off a pier stays on the **down arrow** (and the stick pulled down on a
  phone). The cannon and flagship guns still raise and lower with W/S (they read `moveY`, not `leave`).
- **The keys line** is one line with both: "W sail · A/D steer · S leave · click fires · T target · Esc frees mouse"
  (with a fleet), "W sail · A/D steer · S leave · click fires · Esc frees mouse" (armed), and "W sail · A/D steer ·
  S leave · mouse looks round · Esc frees mouse" (unarmed). "Mouse aims" went from the armed line, as Fighting 17
  did for its own, since the crosshair shows it. All nine languages.

**The chart** (`src/life/lights/sea/chart/`, `src/render/chart-window.ts`)
- **A round chart, bottom left** (bottom right on a phone, where the stick is not). It is 168 px across, in the
  cards' paper and ink: an ink rim with the cards' shadow, a paper band, and a fine ink line round the map. It stays
  clear of the Missions, the patrol card, the keys line and the passing lines (checked at 1440 and 1024 wide).
- **It is the world map's own painting.** `view.chart` draws the map pass, straight down, into a small picture of its
  own: the land in the map's colours, the coast inked, roofs, the same warm mist, and the haze over her explored
  water. It covers 44 columns to the rim. Pictures:
  - In open sea, her explored track is a lane of water through the warm cloud.
  - Off home, the town's roofs and her house show.
- **Cheap.**
  - Painted four times a second into a 202 px picture (404 px on a 2x screen), with no depth and nothing full-screen.
  - Read back without waiting on the graphics card (three's `readRenderTargetPixelsAsync`).
  - Between paintings it is slid and turned by a CSS transform, so it moves smoothly as she sails.
  - The marks are about a dozen sprite draws a frame on a 168 px canvas.
  - Nothing is drawn while she is off the helm (no ask, no draw). The map pass's uniforms are put back the same frame.
- **Turned with the view (my call).** What is ahead on the screen is up on the chart. The helm's view follows the
  mouse, so a dot to the upper left is a ship ahead to the left. North up read worse: every look round had to be
  turned in the head before a turn of the wheel. A small paper **N** tag rides the rim where north is. It sits on
  the rim, so it never covers a mark (inside the rim it once lay over home's house).
- **Marks:**
  - Her boat is the map's own boat drawing, in the middle, pointing her way.
  - Her fleet are gold dots.
  - Foes on water she has seen are red dots, and her fleet's target (T) has a gold ring.
  - Home, her lit lighthouses and the dead ones seen, met towns and forts, and the goal use the map's own drawings,
    small (`drawArt`, now exported from `mapmarks.ts`).
  - The places the map marks are dots as the map has them: guarded or a lookout red, gold once hers, otherwise ink.
  - A wonder shows as the map paints it, its roofs and walls, with red dots on its guns.
- **Fixed on the way:** a passing line said at the helm ("Press T over a ship…") stood over the tray after leaving.
  A job's passing lines now go with the job (`start.ts`).

**Scene:** `?empire=new&ready=helm-chart`. She is at the helm of her frigate 22 columns off her pier, heading out by
day, with a galleon and a cog astern and a Red Sails pair 34 columns ahead. The chart shows home's shore and house,
two gold dots and two red. Tested as the shell opens it (`chart.test.ts`). Every existing helm scene shows the chart
too.

**Pictures** in `.context/sea-26/` of this worktree. I opened each one.
- `helm-chart.png`, `helm-chart-turned.png` (the view turned about 35°, and the chart and its N with it),
  `helm-chart-sailing.png`.
- `helm-left-with-s.png`: after S, the builder's view with no chart and no stray line.
- `os-first.png`: `open-sea`, the warm mist with her explored lane.
- `s-chain.png`, `s-chain-off.png`, `s-dark.png`: dead and lit lighthouse marks, home, the N on the rim.
- `s-star-fortress.png`: the wonder painted, with red dots on its guns.
- `s-tower-near.png`.
- `strip1.png`, `strip2.png` and `strip3.png` are enlarged crops of the chart.

**Checks**
- vitest passed:
  - `sea/chart` (5, with the scene).
  - `empire/jobs/helm` and `input` (2 new for S).
  - `app/ready/scene.test.ts`, `src/i18n`, `sea/scenes.test.ts` and `tools/free-graph.test.ts`.
  - `at-helm/at-helm.test.ts`, `sea/her-pier`, `render/mapmarks` and `render/worldmap`.
- Typecheck is clean. eslint is clean on every changed file.
- The Free digest is `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` before and after.
- `at-helm/chapter-at-helm.test.ts` fails 2 of 2 **on the base too** (ad11f48a, checked with my files taken out):
  "guide taught beacon" and the chapter number 3 vs 4. Not mine.
- `sea/solid-check` was not run: it is a long run and touches nothing changed here. `perf:edit` was not run:
  nothing here runs on an edit, and at the helm the added work is above.

**Not done, and judgement calls**
- The chart does not zoom. 44 columns is a fight's and a coast's scale. Far lighthouses past the rim are not pointed
  to on its edge (a possible next step: the next lighthouse's mark held on the rim).
- On a phone the chart sits bottom right. I did not look at it on a touch screen.
- The patrol card (Fighting's `grey-navy.css`) still stands 62 px down, where it once sat under Leave. It looks fine
  alone. Moving it up is Fighting's.

**Files outside Sea's folders** (small; owners named)
- Jobs/Voyage:
  - `src/empire/jobs/{helm,input,types,frame}.ts`: S leaves, and `keyLeaves` hides the button.
- Platform/render:
  - `src/render/index.ts`: `chart`, `chartMarks`, and one step call where the map is painted.
  - `src/render/api.ts`: the two optional methods.
  - `src/render/mapmarks.ts`: `drawArt` and `anchorOf` exported.
  - `src/render/chart-window.ts`: new.
- Fighting:
  - `target/target.lines.ts`: the keys line with S.
- Sea's test scripts:
  - `testing/look.mjs` and `hand.mjs` press S instead of clicking Leave.

**Asks**
1. **Director, for Derek:** is turned-with-the-view right, or does he want north up? It is one line: pass `yaw` 0 in
   `chart/source.ts`.
2. **Fighting:** move the patrol card (`.lc-grey-card`) up to 14 px now that Leave is gone on a desktop.
3. **Whoever owns `at-helm/chapter-at-helm.test.ts`:** it fails on lights/main as it stands.
