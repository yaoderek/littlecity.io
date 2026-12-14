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

## Director's notes (after the builder, 2026-12-14)
Seen by the director: `pier-7.png` (the squares in open water, in plain sight) and `mend-7.png` (her at her pier,
seen; her hull over the pier from this side is right). Trees do not count as hiding: they stand. Not merged: the
whole solid-check fails on `boat-mend` from the new berth. Sea 19f fixes lanes from any pier on a branch from
d2be4108; 16c merges with it.
