# 20 turn back            (fix, small; no browser: the director looks after the merge)
Model: Opus   Branch: studio/sea/20-turn-back   From: lights/main at 031e37ef or later
Starts: now. Browser: no. About 45 turns: stop at 55 whatever is left, with the Result written.

## Why (Derek, 2026-12-13, playing)
"When you're in a ship and it just starts randomly sinking because you're in an unknown area, there should
be a message saying the water is too rough for you to navigate, turn back."

## What the player gets
Before her boat takes water past her lamp's reach she is told plainly, and told again as it gets worse:
"The water is too rough beyond your light. Turn back." Turning back stops it, and the words say that too.

## Done when
1. **The warning.** At the helm, as she nears her reach (`Voyage.lamp` low, before `taking` rises) a note
   at the screen's centre-top says the water ahead is too rough for her light, turn back. When `taking`
   rises it says she is taking water and must turn back now, with how close she is (a simple bar or "half
   full"). In a rough patch she does not ride (`heavy` with lamp left) it says the water is rough here. It
   goes when she is back in safe water, with a short "Safe water" line. Never more than one such note at once.
2. **The way home shown.** While the warning is up a small arrow at the screen's edge points toward the
   nearest lit water.
3. **One source.** The note reads the voyage's own numbers (`lamp`, `heavy`, `taking`), no second rule. Tests:
   which note shows for which numbers, and none in lit water.
4. Every line in nine languages (a `*.lines.ts` or `t()`). Matches the existing notes' look and size.
   Targeted tests (the files you touch), typecheck and eslint on your files, the Free build line unchanged
   (`78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`).

Lines 1 to 3 are the order.

## Yours to touch
A new `src/life/lights/sea/turnback*.ts` (or `src/ui/lights/turnback*.ts`) and its css and lines; the
smallest hook where the helm's view is mounted. Read `src/empire/voyage/voyage.ts`; do not change its rules
(Sea 19 is in that file). Not `src/ui/lights/{index,count,wanted,cards}.ts` or the guide (Home 09).

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/sea.md` (top). `voyage.ts` (`lamp`, `heavy`, `taking`,
foundering). How the helm's other messages are shown today (find them).

## Result   (the builder fills this in, then stops)

Branch `studio/sea/20-turn-back`, code commit `b93b0a5b`. Builder, 2026-12-13. No browser (as ordered): no picture.

1. **The warning: done.** `src/life/lights/sea/turnback.ts` reads only `voyage.lamp`, `.heavy`, `.taking`, one
   note at a time (one element, its words change in place, fading in and out over 0.6 s):
   - lamp under 0.25, no water taken (first boat and skiff 33.75 columns past lit water, cog 60, galleon 105):
     "The water is too rough beyond your light. Turn back." It holds until her lamp is back over 0.32 (30.6
     columns for the first boat), so it never flickers at the line.
   - `taking` over 0 (past her reach; TAKING is 8 columns, she founders at 1): "She is taking water: a quarter
     full. Turn back now to stop it." under 0.4; "…: half full. …" from 0.4; "…: nearly full. …" from 0.75 (a
     level goes back down only 0.05 under its line). Words, not a bar: the brief says never a bar.
   - `heavy` with her lamp at 0.25 or more (a squall's patch she does not ride): "The water is rough here.
     Steer out of it." (heavy with her lamp low says the "too rough beyond your light" line).
   - back in safe water after any of these: "Safe water." for 2.5 s, then nothing. Nothing in lit water, nothing
     off the helm, nothing in the dinghy (she has no lamp and cannot founder).
   - Look: the helm's keys line as it is (`lc-card lc-job-hint`, `src/empire/jobs/jobs.css`: 13.5 px, 5 × 12 px,
     radius 10), stood under the top edge where the frame's caption `.lc-job-show` stands
     (`top: 14px + safe area`). The HUD is put away at the helm, so nothing else is at the centre-top there.
     CSS in `turnback.css`.
2. **The way home: done.** While a warning (not "Safe water") is up, a small rounded arrowhead (24 px, warm lamp
   cream `#ffe7a8`, the pencil ink stroke; its own shape, not the foe's jiggling `lc-sea-edge`) stands on the
   screen's edge (34 px from the sides, 78 from the top so it is clear of the note, 86 from the bottom) and
   points to the nearest lit water: `wayHome` samples the voyage's own `darkAt` round her (32 ways, 3 columns
   out); the way is laid on the screen through the helm's eye and eased round as she turns. It stands still,
   no wobble. Inside lit water (a rough patch at home) there is no arrow.
3. **One source: done.** `warningOf(felt, was)` takes the voyage's `{ lamp, heavy, taking }`; `start.ts` hands it
   `voyage` itself. Tests drive it through `seaAt` (water.ts), the same function the voyage uses.
4. **Lines and checks: done.** `turnback.lines.ts`, six lines in all nine languages. Mounted in
   `src/life/lights/sea/start.ts` with three lines (the import, `mountTurnback(layer)` after the keys line, and
   one `turnback.step(…)` in the frame after the fight block); voyage.ts untouched.

Seen: `?empire=new&ready=heavy` (the existing scene, one column inside the first boat's lamp end) should open with
the "too rough beyond your light" note and the arrow at the bottom edge; hold W for the taking lines, turn back
for "Safe water". Not looked at in a built game (no browser in this order).

Checks: `turnback.test.ts` 10 tests and `src/i18n/content.test.ts` (63 together) pass; `at-helm.test.ts` and
`sea/berth/scenes.test.ts` (load start.ts) pass; `tsc --noEmit` clean; eslint clean on the four files; Free
build `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` unchanged.

Asks: (a) the director or Derek to look once at `ready=heavy` at 1440 × 900: the note at the top centre and
the arrow at the edge, and whether the arrow sits well beside the foe arrow in a fight far out. (b) If Sea 19
changes what `lamp`/`taking` mean in voyage.ts, the thresholds in `TURNBACK` (turnback.ts) are the only numbers
to move.

## Director's notes (after the merge, 2026-12-13)
Merged at 64aa5ec6. Seen at `ready=heavy`, 1440 × 900: "The water is too rough beyond your light. Turn back."
at the top centre on opening; after 4 s of W, "She is taking water: half full. Turn back now to stop it." The
arrow was 24 px and hard to find at the screen's foot; the director made it 40 px (`011c4446`), seen. Not seen:
"Safe water", and the arrow beside the foe's in a fight far out. Typecheck, eslint, `src/life/lights/sea` and
the content test (266), and the Free build line clean. If Sea 19 moves `lamp` or `taking`, `TURNBACK` follows.
