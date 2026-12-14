# 16b alongside            (fix, by eye)
Model: Opus   Branch: studio/sea/16b-alongside   From: lights/main at Sea 16's merge or later
Starts: when a browser is free (after Home 09). Browser: yes. About 70 turns: stop at 85 whatever is left,
with the Result written.

## Why
Sea 16 made the first boat a chain of plain steps. Its Result and the director's notes list what still
reads wrong: she lies two lengths off the pier's end while the note says "She lies at your pier".

## What the player gets
She builds three Docks near the wreck, sees her boat brought in and laid alongside the pier, and every
word on the screen is true at the moment it is read.

## Done when
Seen in the built game at 1440 × 900, each picture opened, in `.context/sea-16b/`. A commit after each line.

1. **Before any change, look.** `ready=boat-pier` (build the marked pier), `ready=boat-mend`, `ready=boat-oil`:
   `before-pier.png`, `before-mend.png`, `before-oil.png`, and a line each on what they show.
2. **One pier head.** `sea/steps.ts` reads a pier's sea end through Home's `pierHead` (`src/empire/lights/home/gold.ts`),
   moved there from `steps.ts` (the end whose land end touches land, as `eb0dd74a` does). Every caller of
   `pierHead` gets it. `steps.test.ts`'s pier-the-other-way test stays; add one for `pierHead` itself.
3. **Alongside.** At her pier she lies alongside its head, her side to the pier's side, a hand's width of
   water between, on whichever side has open water; never off its end. Three Docks are enough. Saves with
   her moored off the end are moved alongside on load. `alongside.png` (seed 7), `alongside-12.png` (seed 12).
4. **The words are true.** The note "She lies at your pier" appears only once she is there; while she is
   towed it says she is being brought in. A click's message never repeats the note: it says something the
   note does not, or nothing shows. `towing.png`, `mend-click.png`.
5. **The squares near her.** The marked pier squares are the nearest run that counts to the wreck, not
   across a spit. `squares-7.png`, `squares-12.png`.
6. **Bubbles appear in place.** No bubble on the sea flies in from the screen's corner when it appears (the
   tags, the gun's in `acts/`, the wreck's): it fades in where it stands. Say the cause in the Result.
   `bubble-in-1.png`, `-2.png` (two frames 100 ms apart as one appears).
7. Every new line in nine languages. Old saves load. Targeted tests (`src/empire/lights/sea`,
   `src/empire/lights/home`, `src/ui/lights/guide`, `src/life/lights/sea`), typecheck and eslint on your
   files, the Free build line unchanged.

Lines 2 to 4 are the order.

## Yours to touch
`src/empire/lights/sea/**`, `pierHead` in `src/empire/lights/home/gold.ts` (that function and its callers'
imports only), `src/life/lights/sea/**`, `src/life/lights/landfall.system.ts` (the wreck's model only),
the boat's steps' lines and `src/ui/lights/guide/boat*.ts`, the sea bubbles' css. Not the logbook's files.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/sea.md` (top). `16-the-first-boat-step-by-step.md` (the
Result and the director's notes: all of it).

## Not in this order
What the mend or the oil costs. The salvage (17). The pier's look.

## Result   (the builder fills this in, then stops)

Builder 2026-12-13, branch studio/sea/16b-alongside. Pictures in `.context/sea-16b/` (built game, 1440x900).

Done and seen. (1) before-pier, before-mend, before-oil: squares marked across the spit, she lay four columns off the pier's end, the note said "She lies at your pier" while she was still towed. (2) One pier head: `pierHead` in gold.ts is a pure exported function (the end past which is not land); steps.ts and the pier producer both read it; tested both storage orders. (3) Alongside: `liesAt` lays her side to side with the head, HAND = 0.15 of water, the side with more open water first; the rules give `pierBerth()` (lights-api.ts) and the voyage's `berth` follows it (src/empire/voyage/voyage.ts, berth only: `followPier`); a save moored at the old berth opens alongside; tested (alongside.test.ts). alongside.png: she lies beside the head on its north side. Not taken: alongside-12.png (out of turns). (4) towing.png says "She is being brought in to your pier." (new line, nine languages, `brought-in.ts` set by start.ts, read by guide/boat.ts); mend-click.png: short of gold the hammer shakes, no line; pier-click.png says where (the marked squares), not the note's words; the oil crate clicked short shakes alone. If her pier changes before the mend she is brought round again. (5) squares-7.png, squares-12.png: nearest by water from the wreck (`wayOver`), clear of her hull by 3; seed 7 now in her own inlet. Wrong in it: on seed 12 the first square still touches her bow tip; on seed 7 the "Needs a pier" label sits over the third square. (6) Cause: `.lc-sea-pop` animated `scale`, which applies before the `transform` translate that places a bubble, so at 0.6 it stood 0.6 of the way from the top-left corner. Now opacity only. bubble-in-1/2: frame 1 is still the map, frame 2 shows the pier bubble half faded in over the wreck, nothing in the corner.

Checks: targeted tests 402 of 403 pass; typecheck clean; eslint clean on changed files; Free line 78d81893f0ac28b8e2fbbaa8dc179c134e945fb1.

Not done, and asks. solid-check.test.ts (Sea 19) fails on boat-mend: a cog is held near her pier, because seed 7's marked pier now runs across her narrow inlet. Either the squares must also leave a cog's lane open, or the scene builds elsewhere; Sea 19d's call. The guide (index.ts, not mine) still picks a run "in plain sight" before the nearest, and passes a `berth` pierRuns no longer uses. Line 8 not seen.

Second builder 2026-12-14, same branch. Commits: 30e93743 (item 1), 2b2ef043 (item 2), abe17a7e and 6f910616 (item 3). Pictures in `.context/sea-16b/` of this worktree (built game, 1440x900).

Done and seen. (1) `pier-run.ts`: `pierSea` lays up to three trader lanes from her berth to the towns; `closesWater` refuses a run when anything solid lies within a cog's beam past its head (straight out or up to 45 degrees off) or when a lane with a way round has none once the run is laid (keepoff.ts `layRound`, called, not changed); `offHull` keeps every square a column off her hull by her yaw. Among the rest, the nearest by water. The scenes (`herPier`) and the guide pass the same sea. Tested in pier-run.test.ts (narrow strait, gap under a beam, off her hull). (2) The guide shows the run pier-run.ts chooses, or the run already being built; no in-sight swap; the unused `berth` is gone. (3) The "Needs a pier" bubble stands above the marked squares and the guide's arrow on them. squares-7.png: squares now in the open bay west of the wreck, the bubble above them; wrong in it: from the scene's camera the squares draw over the green and orange houses' roofs (the water lies behind them), reading as if on a roof. squares-12.png: squares in the channel north-east of her, clear of her bow, bubble above. alongside-12.png: she lies along the pier's head on its west side in the channel, "Mend 150" above her, the note true; nothing wrong seen.

Checks: targeted tests pass (guide, empire sea and home, life sea and its subfolders) except solid-check.test.ts; typecheck and eslint clean; Free line 78d81893f0ac28b8e2fbbaa8dc179c134e945fb1. No change to solid-check.test.ts, keepoff.ts or the lane search.

Not done, and asks. (a) 19d: solid-check still fails on boat-mend with four stops, all at the town end of lane 1 (cog out held at 90.0 of 94.9, near 101.3,166.3; home 3.8 of 94.9; trader 91.4 of 96.5), far from her pier. With any of 16b's piers the landing berth is 57.1,101.2 (main's was 57.9,103.7); the check's own piers round it push lane 1 into a long detour ending in a passage the Keeper will not pass. Her pier closes nothing there; the Keeper or lane laying needs a look. (b) Bringing an out-of-sight run into sight by the view needs a camera hook into createGuide (src/ui/lights/index.ts, `glideTo`), not mine. (c) Seed 7's squares behind the roofs (above). Line 8 not seen (out of turns).

## Director's notes (before the start, 2026-12-14)
From lights/main at 48f94a83 or later. Since this order was written: Sea 19, 19b and 19c made everything
built solid to every craft (`src/empire/voyage/solid.ts`): alongside means against the pier's solid, never in
it; read 19's and 19c's Results. Line 8, if turns allow, only to see: 19c's card line when a lane is walled
off (`src/life/lights/ships/way.lines.ts`, shown in `src/ui/lights/shipyard.ts`) and an idle ship moved out of
a quay on load: `way-card.png`, `moved-ship.png`; say what is wrong, change nothing there.

## Director's notes (after the first builder, 2026-12-14)
Seen by the director: `alongside.png` (she lies along the pier's head, right) and `squares-7.png` (the marked
squares run across the mouth of the inlet by the fire: a pier there closes the water). Not merged yet: the
branch fails `solid-check.test.ts` on `boat-mend`. A fresh agent finishes it on this branch. Decided:
1. The marked squares never close water: a run is refused if laying it walls off any lane (19c's lane search
   says so) or leaves less than a cog's beam between its sea end and the far shore. Among the runs left, the
   nearest by water to the wreck, kept off her hull (none touching her bow: `squares-12.png`). solid-check
   passes on every scene.
2. One source for the squares: the guide (`src/ui/lights/guide/index.ts`, the pier part only) shows the run
   `pier-run.ts` chooses and drops the `berth` it no longer uses; a run out of sight is brought into sight by
   the view, not swapped for another.
3. The "Needs a pier" label never covers a marked square (moved above them).
4. `alongside-12.png`, then line 8 (only to see) if turns allow.
`pierBerth()` in `src/empire/lights-api.ts` and the berth change in `voyage.ts` stay.

## Director's notes (after the second builder, 2026-12-14)
Seen by the director: `alongside-12.png` (she lies along the pier's head, the note true: right) and `squares-7.png`
(the squares in the open bay, the bubble above them; but from the town's camera they draw over two house roofs,
away from the wreck). Not merged yet. With 19d merged in (1efa47ee), `boat-mend` still fails: lane 1 is held at its
town end from the new berth, and that scene's fleet falls 26 to 20 of 28 and its sloop 5 to 3 of 5. That is the
shared way of going round, not this order's: Sea 19e fixes it on a branch from 1efa47ee, and 16b merges with it.
After that, a fix card (16c, browser): the marked squares seen from the town's camera, never drawn over a roof, and
the view brought to a run out of sight (the camera hook in `src/ui/lights/index.ts`).

## Director's notes (after the merge, 2026-12-14)
Merged with Sea 19e (every lane arrives from her new berth). The check's floors are what they reach together:
the fleet 176 of 200, the sloop 32 of 35 (pocket aims in this order's scenes; a later order). 16c is next for the
browser: the squares from the town's camera, never over a roof; the view to a run out of sight.
