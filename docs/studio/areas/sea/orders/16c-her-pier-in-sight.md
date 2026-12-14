# 16c her pier in sight            (fix card, by eye)
Model: Opus   Branch: studio/sea/16c-her-pier-in-sight   From: lights/main at bdb5b1be or later
Starts: now. Browser: yes (the only one; Derek plays on this Mac). About 60 turns: stop at 80.

## Why
16b and 19e merged (bdb5b1be): she lies alongside her pier, the words are true, and the marked squares never
close water. But on seed 7 the director saw (`.context/director/d-boat-pier.png`, `d-boat-mend.png` in wt-lights,
`ready=boat-pier` and `ready=boat-mend` on the local preview): the squares are marked behind two houses, drawn over
their roofs, and once the pier is built the first boat lies behind those roofs, hardly seen. The narrow inlet by the
fire, where the wreck lies, is refused (it would close water), and the next nearest by water is behind the town.

## What the player gets
From the view the game opens on, she sees the squares for her pier, then the boat brought in and lying at it,
never hidden behind a building.

## Done when
Seen in the built game at 1440 x 900, each picture opened, in `.context/sea-16c/`. A commit after each line.
1. **Look first.** `ready=boat-pier`, `boat-mend` on seeds 7 and 12 (and one more seed of your choosing):
   `before-*.png`, a line each.
2. **A run in sight.** Among the runs `pier-run.ts` allows (never closing water, off her hull), one whose squares
   and her lying alongside are not hidden behind a building or hill from the home view wins over a nearer one that
   is hidden; then the nearest by water. The guide and the scenes keep reading the one choice.
3. **The squares never over a roof.** The marked squares are never drawn over a building that stands in front of
   them; if every allowed run is hidden, the view turns to bring the chosen run into sight while the step is up
   (the camera hook from `src/ui/lights/index.ts` into the guide; one hook, Empire only).
4. `pier-7.png`, `mend-7.png`, `pier-12.png`, `mend-12.png`: squares seen, her at her pier seen.
5. Targeted tests (`src/life/lights/sea` with `solid-check.test.ts` whole: it must still pass, `src/empire/lights/sea`,
   `src/ui/lights/guide`), typecheck, eslint on your files, the Free build line unchanged. Old saves load.

## Yours to touch
`src/life/lights/sea/pier-run.ts` and its test, the pier part of `src/ui/lights/guide/**`, the scenes' pier
(`src/empire/lights/sea/**`), one camera hook in `src/ui/lights/index.ts`. Not `src/empire/voyage/**`.

## Read
`docs/studio/HOW-TO-WORK.md`. `16b-alongside.md` (both builders' Results and every Director's note) and
`19e-lanes-from-the-new-berth.md` (its Result).

## Result   (the builder fills this in, then stops)

Builder 2026-12-14, branch studio/sea/16c-her-pier-in-sight. Pictures in `.context/sea-16c/` of this worktree
(built game, vite preview on 5336, 1440 x 900; `.context/sea-16c/shoot.mjs`). The home view is yaw 45, pitch 35.

### Line 1: look first (before any code)
- before-pier-7: the three squares lie behind the green-roofed and the salmon house, drawn over both roofs; the
  "Needs a pier" bubble above them, the wreck on the beach to the right in plain sight.
- before-mend-7: she lies at that pier behind the same two roofs, only her broken mast and bow seen over them.
- before-pier-12: squares in the open channel north of the town, nothing in front of them: right.
- before-mend-12: she lies along the pier's head in the channel, "Mend 150" over her: right.
- before-pier-3: squares off the grass north of the blue house, in the open: right.
- before-mend-3: she lies alongside the pier, in sight: right.

### Line 2: the run in sight wins (f0962215)
- `pierRuns` takes an optional `view` (yaw, pitch and the column tops). With it, the runs pass in two rounds: those in
  sight from the view first, then the rest, each round nearest by water as before. In sight means at most 15% of
  the 3 x 3 samples on each square, and of the 5 x 3 samples on her hull where `homeBerth` lays her, are behind a
  column top on the orthographic sight line. A roof counts as its block top plus 0.8 (about a storey to its ridge).
- `findPier` in the guide and `herPier` in the scenes both pass the home view and the world's blocks, so they read
  the one choice. Without a view (old callers) nothing changes. Tests: in sight beats nearer hidden; her lie
  counts (squares seen, hull behind a wall, the run comes after).

### Line 3: never over a roof; the view turns (646c32d8)
- The guide draws the pier squares only while the run is in sight from the camera as it is now. When it is hidden
  it asks once, through `camera.turn` (the one hook, from `src/ui/lights/index.ts`), for the nearest yaw (steps of
  15 either way) and if needed a steeper pitch that shows the run; the view glides there in 1.2 s, and any move by
  the player lets go of the glide. `guide.debug().pier` gives the run, whether it is seen, and the pose.

### Line 4: pictures (built game, after 646c32d8)
- pier-7: the run moved to open water north-west of the houses (x 58, z 92..94); the squares and "Needs a pier"
  bubble in plain sight, nothing drawn over a roof. Right.
- mend-7: she lies alongside that pier in open water, "Mend 150" over her, in sight. Still wrong: from this angle her
  hull covers most of the pier, so the pier reads as a few planks behind her.
- pier-12 / mend-12: same run as before (x 70, z 64..66) in the open channel; squares then her lying alongside with
  "Mend 150", all in sight. Right.
- pier-3 / mend-3: same run as before (x 90..92, z 58) off the grass north of the blue house; in sight. Right. On
  mend-3 the palm stands close above her but not over her.
- turn-12-hidden / turn-12: the view turned away (pitch 15) until the run hid behind the pink house: no squares
  are drawn over the roof; 2.5 s later the view had turned to yaw 30 and the squares are in sight in the channel.

### Line 5: checks
- eslint on the five changed files: clean. Free line: 78d81893f0ac28b8e2fbbaa8dc179c134e945fb1, unchanged.
  No save format touched, so old saves load as before. Typecheck (tsc --noEmit): passes.
- Targeted tests: src/empire/lights/sea, src/ui/lights/guide and src/life/lights/sea pass (347 of 348), all but the
  whole solid-check.
- The whole solid-check FAILS, on one place only: boat-mend, the cog ship and trader lanes. Out, each stops about
  0.9 short of its far end at 67.0, 136.0 (95.6 of 96.5, 97.2 of 98.1), and home it cannot leave that end (held at
  0.0). Most likely cause: on seed 7 her pier moved (to x 58, z 92..94) so the lanes now start from a new berth, and
  their far end is not reachable for a cog hull. I did not check this against 4fe70472 and did not fix it (the turn
  cap). Rerun only that place with `SEA19_ONLY=boat-mend`.

### Traps
- ROOF 0.8 and the 15% share are estimates tuned on seed 12 at pitch 15 (at 0.45 / 25% the squares still sat
  behind the pink roof's ridge). The sight test ignores trees and props: a big tree can still stand in front.
- The turn happens once per run; if the player turns away again the squares just hide until they turn back.

### Asks
- The boat-mend cog lanes above need a follow-up: either the lane's far end moves for the new berth, or 16c's run
  choice must also keep the lanes' far ends reachable. Not merge-ready until the solid-check passes.
- Should a tree in front count as hidden too? It would need the trees' heights in `columnTops`.

## Director's notes (after the builder, 2026-12-14)
Seen by the director: `pier-7.png` (the squares in open water, in plain sight) and `mend-7.png` (her at her pier,
seen; her hull over the pier from this side is right). Trees do not count as hiding: they stand. Not merged: the
whole solid-check fails on `boat-mend` from the new berth. Sea 19f fixes lanes from any pier on a branch from
d2be4108; 16c merges with it.
