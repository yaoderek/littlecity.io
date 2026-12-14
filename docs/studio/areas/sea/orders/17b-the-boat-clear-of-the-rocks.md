# 17b the boat clear of the rocks            (fix, by eye)
Model: Opus   Branch: studio/sea/17b-the-boat-clear-of-the-rocks   From: lights/main at Sea 17's merge or later
Starts: when a browser is free. Browser: yes. About 70 turns: stop at 85 whatever is left, with the Result written.

## Why
Sea 17 redid the salvage (Derek: "the animation is so clunky and it glitches through other ships"). Seen after
its merge: at the wreck the rowing boat lies among the reef rocks with a rock drawn over its bow, and it pays a
column off her side, not alongside. Read 17's Result and the director's notes.

## What the player gets
She presses E by a wreck. A davit at her side swings the boat out and lowers it; it rows out, lies off the
wreck in clear water, takes the crates down, rows back, comes alongside, is taken up, and only then the crates
and the coin rise. Nothing is drawn through a rock, a hull or a pier.

## Done when
Seen in the built game at 1440 x 900, each picture opened, in `.context/sea-17b/`. A commit after each line.
1. **Before, look.** `ready=voyage`, sail to the wreck, E: `before-wreck.png` (the boat at the wreck),
   `before-pay.png` (the moment of the pay).
2. **Clear of the rocks.** The wreck's rocks (and any rock drawn at sea) count as solid to the boat's road
   and to where it lies off the wreck, by the same test `road.ts` uses for land; the road test (12 bearings,
   ten seeds) adds a check that no step lies within half the boat's beam of a drawn rock. `wreck.png`.
3. **Alongside, then pay.** The boat is within a hand's width of her side, parallel, when it pays; the pay
   waits for that. `alongside.png`.
4. **The davit.** A small davit at her side nearest the wreck (both the first boat and a ship of hers at the
   helm), drawn in the boat's own style, swings out and lowers the boat, and takes it up at the end; in
   `src/life/lights/finds/` beside the boat's drawing. `davit-out.png`, `davit-in.png`.
5. **Sail there.** "Sail there" to a wreck stops her inside the salvage act's reach (Sea 17's builder: about
   6.8 columns), so E is offered where she stops. `sail-there.png`.
6. The timing holds: E to the pay under 10 s from the edge of reach (the test stays on). Old saves load.
   Targeted tests (`src/life/lights/finds`, `src/life/lights/sea/acts`), typecheck and eslint on your files,
   the Free build line unchanged.

Lines 2 to 4 are the order.

## Yours to touch
`src/life/lights/finds/**`, `src/life/lights/sea/acts/salvage.act.ts`, the wreck's rocks' list (read where they
are drawn; export their places, do not move them), what "Sail there" aims at for a wreck only. Not
`src/empire/voyage/**`, not `fighting/**`, not `src/ui/lights/**` beyond the one aim point if it lives there.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/sea.md` (top). `17-the-salvage-redone.md` (Result and notes).

## Not in this order
What a wreck pays. New finds. The view.

## Result   (the builder fills this in, then stops)

## Director's notes (before the start, 2026-12-14)
From lights/main at b8ef4734 or later (Sea 19f and 16c are in: her pier is new on seed 7). Port 5338. You are
the only browser agent.

## Director's notes (after the first builder, 2026-12-14)
A fresh builder finishes on this branch. First the two failing `finds.test.ts` tests: find which check refuses
the road by the world's edge and fix that check (do not move the test's wreck unless the edge truly has no
water). Then every picture of lines 1 to 5, port 5338 (the old shoot script is in wt-studio-salvage's
`.context/sea-17/shoot.mjs`), the davit's height on her rail set by eye. The close-by bound at 8 s stands.
