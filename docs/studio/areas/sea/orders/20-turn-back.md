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
