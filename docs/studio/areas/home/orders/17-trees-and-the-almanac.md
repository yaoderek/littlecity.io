# Home 17 Trees chopped with an axe on left-click, no stumps; the Almanac hides when zoomed out      (core)
Branch: the Conductor workspace's own branch, reset to `studio/home/17-trees` (from lights/main).
Model: Opus. About 120 turns; commit after each unit, no attribution lines.

## Derek, 2026-12-18 (his words)
1. "Remove tree stumps from the game, no reason for them to be left behind."
2. "The Almanac should get auto-hidden when you zoom out (if opened, the card stays open)."
3. "Trees should show an axe icon when you hover over them; if you click them it chops down the tree with the axe icon
   cutting it down." "And by click I mean left click."

## What the player gets
1. **No stumps**: a felled tree falls, lies a moment, goes in a puff, and leaves bare ground (no stump, no sapling). The
   rules' regrowth (`stumps()` / back) may stay as a rule but draws nothing; or the tree simply does not come back: your call,
   say which (`src/life/lights/work/fell.system.ts`).
2. **Hover a tree she may fell → an axe icon** at the tree (the game's own icon manner, small, over its crown) and the
   pointer an axe cursor. **Left-click it → the axe chops**: the axe icon swings into the trunk two or three times (little
   chips flying), the tree tips and falls, the Block arrives (its card rising as now). Only when nothing is in hand (or the
   Auto tool): with a piece in hand a left-click places the piece as always; right-click still erases. The "Fell a tree"
   mission's hint now says "Hover a tree and click it to chop it down for a Block" in nine languages, and its hand points at
   a tree. (`src/ui/lights/fell.ts`, `src/ui/interface.ts` click routing, the guide.)
3. **The Almanac's button hides when the view zooms out** past a sensible zoom (the town view's far zoom, the map, fly/
   survey high), and comes back when zoomed in; **an open Almanac sheet stays open** while zooming (it is not closed).
   (`src/ui/lights/almanac.ts`, `src/ui/lights/index.ts`.)

## Hard requirements
Free build unchanged (`node tools/digest.mjs | grep -v '^empire\.' | shasum` → `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`),
`tools/free-graph.test.ts` passes. Lines in nine languages. `ready=fell-tree` updated and opening; pictures and a short
frame sequence (hover axe, the chop, the fall, bare ground) from the built game at 1440 × 900 in `.context/home-17/`, judged
full-size beside the Free game's own icons. Targeted tests; typecheck via `tools/turn.sh heavy npm run -s typecheck`. Read
`docs/studio/HOW-TO-WORK.md`, `STUDIO.md` §3 first. Never push, never deploy. Write the Result at the end of this file.

## Result   (the builder, 2026-12-18)

Built on this workspace's branch from `studio/home/17-trees`, 4 commits after the order. All three of Derek's notes are in.
Free build digest unchanged (`78d81893…`), `tools/free-graph.test.ts` passes.

**1. No stumps.** `src/life/lights/work/fell.system.ts`: a felled tree tips over, lies 1.2 s, goes in a puff of dust, and
the ground is bare: no stump and no sapling are drawn. My call on regrowth: **the rule stays**. The rules still count it
back (`stumps()`, 2 town days, unchanged). When they say it is a tree again, it grows up out of the bare ground over 2.6 s
(eased, never popping in) and is the town's own tree again. A tree a save or scene holds as felled is just not there. The
stump mesh is no longer drawn anywhere in felling. `stumpAt`/`stumpMesh` stay in `trees.ts` because the fallen tower uses them.

**2. Hover → axe; left-click → chop.** `src/ui/lights/fell.ts` (+ `fell.css`), wired in `src/ui/lights/index.ts` and
`src/ui/interface.ts`. This only applies with nothing in hand or Auto, on the town view (not the map), and with no town card open.
- A tree she may fell under the pointer gets a small axe over its crown, 22–34 px depending on the tree's drawn height. It is
  the old Axe tool's drawing in the tray's ink with the wobble, plus the markers' white halo. The pointer becomes an axe
  cursor. No piece ghost is drawn there. The tree under the pointer is the one whose trunk or crown is drawn there (the front one if
  several). A house in front of it, as found by the click's pick, wins.
- On a left-click the axe glides down beside the trunk and swings into it **three times** (0.34 s per blow). At each bite, four
  small flecks of pale wood with an ink edge fly out of the cut on the axe's side, drop and shrink away. **At the last bite**
  the rules fell the tree and its Block card rises as before. The tree tips **away from the axe and the camera**, so you see
  it lying (unless houses force another way), and the axe fades. The rules' `fell` runs at the last bite, not at the click,
  so the Block arrives with the fall.
- With a piece in hand a left-click places it as always. **Right-click no longer fells**: it erases as in Free build, and it still
  opens a ship's card (Sea 29). Touch taps chop too; there is no hover on touch.
- Mission hint `fell.hint` in nine languages: "Hover a tree and click it to chop it down for a Block." The hand already
  pointed at the nearest tree she may fell (unchanged).

**3. The Almanac steps back when zoomed out.** `almanac.ts` `away()`, `almanac.css`, `index.ts`. Below zoom 1.35 the
Almanac's button fades out over 0.3 s; the town view sits at 2–2.7 and the map at about 0.5. It comes back above 1.55; the
gap between the two keeps a resting wheel from making it flicker. Its space is kept, so the Missions under it don't jump. **An open sheet is never
closed by zooming**, and while it is open its button stays (it is the way to close it). On the map the whole right column
hides as before and the open sheet stays on screen. The helm uses its own eye camera, so this doesn't fire at sea.

**Pictures** (built game, 1440 × 900 at 1x, `?empire=new&ready=fell-tree`, `.context/home-17/c/`, script `shoot.mjs`):
`01-scene`, `02-hover` and `02-hover-close` (the axe over the crown; the tray's icons are in the same frame for size),
`f00`–`f33` (the chop, fall, lie, puff; about 100–400 ms apart, the Mac was loaded), `03-bare`/`03-bare-close` (bare ground),
`04-zoomed-out-1.2` (button gone, Missions in place), `04-zoomed-out` (map), `05-open-zoomed-out` (open sheet kept). Contact sheet:
`.context/home-17/c-sheet.png`. Honest judgement: the axe is small and clean, and the swing and chips read at the usual
zoom. The chips are tiny and brief, as wanted. At zoom 2.6 the Block card is much larger than the tree, as it already was.
The cursor can't be seen in headless shots; it was checked to be the axe cursor over a tree.

**Tests run** (all through `tools/turn.sh heavy`): typecheck; eslint on the changed files; vitest unit
`src/life/lights/work/fell.test.ts` (new, 4 tests: three blows, felled only at the last bite, bare ground with nothing drawn,
growing back, a saved felled tree absent), `src/ui/lights/guide/half-hour.test.ts`, `src/app/ready/half-hour/start-fixed.test.ts`,
`src/app/ready/start/start.test.ts` (scene opens), `src/i18n/content.test.ts` (lines), `tools/free-graph.test.ts`,
`src/ui/gestures.test.ts`: all pass. `npm run perf:edit` reported every stage **over budget** by 4–5× (town all 252 ms
against 52). These are resolve/look/dress/mist costs in Node, which my change doesn't run. Load average was about 10 from
other sessions (a preview server and headless Chrome). Please re-check on a quiet machine; I couldn't get a fair trunk comparison.

**Traps.** The level directions for "screen left" and "toward the camera" are taken from `worldToScreen` at the tree, not
from the camera's yaw. Working them out from yaw had the chips on the wrong side and the tree falling toward the camera,
hidden by its own crown. The 3D chips I tried first came out as dark specks (the ink outline swallows anything that small),
so the chips are DOM, in the axe's own manner.

**Asks** (outside my files): stale comments still say trees are felled by right-click in `src/ui/pieces.ts:39`,
`src/empire/jobs/index.ts:7` and `src/empire/lights/home/tuning.ts:145` (comments only). In `ready=fell-tree` the
Missions list "Bake bread for your stall" first and "Fell a tree" third, while the note asks for the felling. That's the
logbook's order, not changed here.

**Follow-up, Derek on the preview (2026-12-18):** "it should only be one, which is the cursor one when hovering. When you
click it should play the chop." Hovering now shows only the axe cursor; the icon over the crown is gone. On click, the pointer's
own axe (drawn the same as the cursor, without the halo) leaves the pointer, goes to the trunk and plays the chop, and
the pointer is a plain pointer meanwhile. Pictures: `.context/home-17/d/`, contact sheet `.context/home-17/d-sheet.png`.
