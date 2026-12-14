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

Stopped at the turn limit. The code is in (b318c61e). Nothing has been seen in the built game: there are no pictures
in `.context/sea-17b/`, and no preview server was started.

Done in code and in the road tests:
- Clear of the rocks (line 2). `src/parts/lights/finds.ts` now exports the stones' places without moving them:
  `REEF_ROCKS`, `reefCapRocks`, `reefFootRocks` and `STONE_REACH`. `src/life/lights/finds/rocks.ts` places the reef's
  pieces, and finds.system draws from the same list, so the drawing and the road cannot disagree. It also turns
  every stone into a disc. `road.ts` counts the discs as solid in `roomAt` and in the way-round grid, so the road
  and the lie-off point keep the same CLEAR as from land. The road test (12 bearings, ten seeds, reef columns and
  rocks round the wreck) checks that the boat's box keeps half its beam from every rock. It passes, 120 of 120.
- Alongside, then pay (line 3). The boat rows back to `STAND` (0.35) off her side. The davit's fall hauls it in, a
  hand's width off and squared to her, and hoists it. Only then are the crates and coin raised. The test checks
  the gap at pay (HAND + 0.03), the angle at rest (12 degrees) and that it never touches her. Turning while lying
  alongside swung the boat's end into her, which is why it now shoves off `STAND` before rowing and is hauled in
  at the end.
- The davit (line 4). `src/life/lights/finds/davit.ts` draws a post, a curved arm, a block, a fall and a hook in
  the rowing boat's paint (`boatPaint(3)`). It stands at her side nearest the wreck, and finds.system animates it:
  post up, boat lifted from her waist, swung out, lowered, shoved off, then hauled, hoisted, swung in and stowed.
  `railOf(beam) = 0.24 * beam` is a guess for her rail height and has not been checked by eye.
- Timing (line 6). From the edge of reach the worst case is 8.5 s and the mean 7.3 s, so it stays under 10 s and
  the test is on. Rowing pace went from 2.9 to 3.5 and the load from 1.2 s to 0.9 s. The boat may now lie up to
  2.2 further off the wreck when its rocks crowd it. Where a ship or pier blocks the slanted put-off, it tries
  straight out or further along her.
- Free build line unchanged (78d81893...). tsc is clean, and eslint is clean on `src/life/lights/finds` and
  `src/parts/lights/finds.ts`.

Not done:
- No pictures at all (lines 1 to 5). The davit's look, its rail height and the lie-off among the rocks are unseen.
- Line 5, Sail there: no change. By reading, the voyage's arrival already stops her at FIND_REACH from her bow or
  stern, which is inside the act's reach, but this is unchecked.
- `src/life/lights/finds/finds.test.ts` fails two tests ("a wreck: a bubble only with the boat by her..." and
  "a wreck's crates are lifted down one by one"). In that test's small world (size 48, the wreck at x 2.1 by the
  edge, her at 4,23, heading 0), `layRoad` returns null. It still does with the rocks left out, and finds a road
  only with `solid` empty, so the cause is land plus the new put-off. The new put-off is the slide along her
  side, `slideClear` and the a1 choices, together with the shove off. The fix is either a look at which check
  refuses there, or moving the test's wreck off the world's edge.
- `src/life/lights/sea/acts` tests passed with the rest of the targeted run (42 of 44, the two failures above).

Traps: `road.test.ts`'s close-by bound went from a mean of 6 s to 8 s (now 7.7 s): with the rocks kept clear, she
lies among them 5 off. The mean of 6 cannot hold without rowing faster still.

Asks: a fresh builder for the two finds.test failures and the pictures (before, wreck, alongside, davit-out,
davit-in, sail-there) on port 5338, with the shoot script from `wt-studio-salvage/.context/sea-17/shoot.mjs`
pointed at 5338 and `.context/sea-17b`.

### The second builder (2026-12-14)

Done. Lines 1 to 6 hold, all seen in the built game at 1440 x 900, port 5338. The last code commit is aaca4227.

The two `finds.test.ts` failures. The check that refused was the slide out along her side (`slideClear` in
`layRoad`). It looked along the slide with the boat as a disc of `CLEAR` (1.02, its half-diagonal plus half its
beam), with her own hull left out. In that test she lies with her middle on the shore (land from x 4, she is at
4,23). So the land under her far side was 0.985 from where the boat lies alongside, measured straight through her
hull, and every put-off was refused. The edge has water: x 0 to 3. Fix (4c81bd5d): a new `alongClear` in `road.ts`.
It looks along the slide with the boat as it lies there, along her and along the slide's own way, as four discs
down its length, with half its beam of water round its hull. Then a real rock of the wreck's reef (2.62, 22.06,
r 0.5) still crowded every davit place within 0.45 of her middle. The davit may now stand as far toward either end
of her as the boat fits alongside. That is a fallback, tried only when no place nearer her middle has a road
(aaca4227). Tried first, it put the davit at her bow, where her drawn hull narrows and the boat lay visibly off
her. `src/life/lights/finds` and `src/life/lights/sea/acts`: 44 of 44. tsc clean, eslint clean on
`src/life/lights/finds`. The test's wreck is not moved.

Pictures, in `.context/sea-17b/`, each opened (frames and the shoot script, with a `--dist` and `--at` window, in
the same folder):
- `before-wreck.png` (lights/main built into a side folder, then removed): the rowing boat sits among the dark reef
  rocks under the wreck, rocks drawn over its bow.
- `before-pay.png`: the coin and crates rise while the boat is still about a column off her side. E to pay 6.4 s.
- `wreck.png`: the boat lies off the wreck's side in open water, a boat's length clear of the nearest rock, a crate
  coming off the wreck's deck. The davit stands on her port rail toward the bow, arm out, hook waiting.
- `alongside.png` (7.3 s): the boat lies parallel to her port side under the davit, a narrow strip of water between
  them, the fall hooked on. The coin comes at 7.75 s, as it clears her rail (`davit-in.png` is 7.5 s, hanging on the
  fall level with her rail).
- `davit-out.png` (0.44 s): lifted from her waist, swung out, the boat hangs on the fall over the water beside her.
  At 0.66 s it is set down, and at 0.88 s it is unhooked and shoved off.
- `sail-there.png`: "Sail there" stops her 6.5 from the wreck's middle, with "E Salvage" offered over the wreck and
  its ring drawn. Line 5 needed no change.
- The rail height (`railOf`, 0.24 x beam) reads right by eye: the post rises from her gunwale and the boat comes
  up level with it. Unchanged.

Timing: E to pay 7.75 to 8.0 s in three runs from where "Sail there" stops her. The Free build line is unchanged
(78d81893...).

Still wrong: lying alongside and on the hoist, the boat's oars are still out, and the near one lies across her rail
and deck for about half a second. Mid-row the boat lies off the wreck about two columns from its hull, and the
crates fly that far.

Asks: shipping the oars at rest needs a pose on the shared `rower` actor (Free build's, outside this order).

## Director's notes (before the start, 2026-12-14)
From lights/main at b8ef4734 or later (Sea 19f and 16c are in: her pier is new on seed 7). Port 5338. You are
the only browser agent.

## Director's notes (after the first builder, 2026-12-14)
A fresh builder finishes on this branch. First the two failing `finds.test.ts` tests: find which check refuses
the road by the world's edge and fix that check (do not move the test's wreck unless the edge truly has no
water). Then every picture of lines 1 to 5, port 5338 (the old shoot script is in wt-studio-salvage's
`.context/sea-17/shoot.mjs`), the davit's height on her rail set by eye. The close-by bound at 8 s stands.

## Director's notes (after the merge, 2026-12-14)
Seen by the director: `wreck.png` (the boat in open water off the wreck, clear of every rock, the davit on her
rail), `alongside.png` and `davit-out.png` (the boat on the fall beside her): right. Merged. Left for a card: the
oars shipped at rest (an Empire-side pose, the Free rower untouched), the boat two columns off the wreck's hull.
