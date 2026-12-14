# 12 no workers            (core, rules; no browser: the director looks after the merge)
Model: Opus   Branch: studio/home/12-no-workers   From: lights/main at 031e37ef or later
Starts: now. Browser: no. About 80 turns: stop at 95 whatever is left, with the Result written.
Replaces 11 (hands wanted, told), which is cancelled.

## Why (Derek, 2026-12-13, playing)
"Fuck this worker mechanic. If I build a mill, I should just start getting money. I shouldn't get a worker
doing all this." He could not tell how "Hands wanted" works (every 3 people make a worker, workers take the
oldest places first within 40 steps: `src/empire/lights/home/staff.ts`), and he does not want it at all.

## What the player gets
She builds a Mill, a Stall, a Bakery, a field: it works at once and pays at once. No place is ever shut for
want of people, and "Hands wanted" is never seen. People still live in homes, wish, count towards the Flag
and fill the streets; they are no longer a resource a building waits on.

## Done when
1. **Every place works.** In the rules every producer the town has is worked from the moment it stands
   (`restaff`/`staff`: every found producer staffed, whatever the people). What a place makes, its links,
   carts and what it pays are as today when it was staffed. The taught trades (woodcutter, fisher, gatherer)
   are unchanged. Each of her towns as before. Tests: a Mill built with one House pays; ten places with
   three people all pay; a new town's places pay.
2. **Nothing is ever shut.** `isShut` is never true for an Empire's producer; no "Hands wanted" board stands
   (`src/life/lights/work/shut.system.ts` draws none: leave its code if Free build or a test needs it, say
   which). Every place's drawn worker still stands at work where one is drawn today (the sawyer, the miller's
   sails turning, a stall's keeper): say where they come from now. Tests.
3. **Words and scenes follow.** Every line, guide step, scene description and test that speaks of hands
   wanted, shut places or workers is changed or removed (list each). `ready=works` and `ready=town` say
   what they show now. The lines in nine languages where a line changes.
4. **The pacing follows.** The pacing sim (`sim.ts`, `sim.test.ts`) runs; every number that moves is listed
   with its before and after, and the first Windmill, the Flag and the first boat's gold stay within 25% of
   today's times (if one moves more, say which and why; do not retune prices in this order).
5. Old saves load: a town saved with shut places opens with all of them working, nothing lost. Targeted
   tests (`src/empire/lights/home`, `src/empire/lights/chains*`, `src/life/lights/work`, the sim, scenes you
   touch), typecheck and eslint on your files, the Free build line unchanged:
   `node tools/digest.mjs | grep -v '^empire\.' | shasum` prints `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.

Lines 1 to 3 are the order.

## Yours to touch
`src/empire/lights/home/**` (staffing and what reads it), `src/empire/lights-api.ts` (the smallest change),
`src/life/lights/work/**`, the scenes under `src/life/lights/home/scenes/`, the pacing sim, their tests and
lines. Not `src/ui/lights/**` (Home 09 is in it): if `wanted.ts` or the guide must change, say exactly how
in Asks and the director does it after Home 09 merges.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/home.md` (top). `staff.ts`, `rules.ts` (`restaff`),
`src/life/lights/work/shut.ts` and `shut.system.ts`.

## Not in this order
Prices. How people arrive. Anything seen.

## Result   (the builder fills this in, then stops)

Built on `studio/home/12-no-workers` from `455b806b`: `8d0ad894` (line 1), `9bb42648` (line 2), then line 3
and this note. No browser, as ordered: nothing was looked at.

**1. Every place works: done.** `home/staff.ts` no longer staffs: `staff()` and `staffOrder()` are gone, and
`workDoors()` gives every found producer of a town a worker's door. `restaff` (`rules.ts`) marks every producer
staffed whatever the people, so what each place makes, links, carts and pays is what it was when staffed.
`lend.ts` no longer counts a place's worker as busy, so a place takes nobody from a home. The taught trades
(woodcutter, fisher, gatherer) are unchanged and are still lent from free people. `answer.ts` no longer answers
a wish with `hands`, and `PEOPLE_PER_WORKER` is gone from `home/tuning.ts`. `lights-api.ts` changes only in its
docs: `staffed` is always true, `worker` is never null for a place, and the `hands` WishAnswer is kept in the
type until the interface drops its case (see Asks). Each of her towns is handled as before. The tests are in
`home/staffing.test.ts` (9):
- the doors: every piece gets one, a lived-in home is preferred, and a town with no home uses the place itself;
- a Mill built with one House pays;
- ten places and more, with 1 to 3 people, all pay and none is shut;
- a new town with nobody living there yet has its Stall paying, with the worker at the Stall itself;
- a hand is still lent with every place at work;
- two old-save tests (line 5).

**2. Nothing is ever shut: done.** `isShut` is false for every Empire producer, because `worker` is never null
for a place. So `shut.system.ts` draws no board, no sheet and no still mill, and vetoes no crowd job: the
stall keeper, the shopkeeper, the baker, the mowers and the pickers work, and the miller's sails turn.
- **Code kept:** `shut.ts` and `shut.system.ts` stay. `planShut` and `CARRIED_LEGS` still apply, and carry and
  the carried-legs tests use them. `src/ui/lights/wanted.ts` imports `wantedOn`, which is now always empty.
  `yards.system.test.ts` keeps its fake "shut: nobody there" case. Both files' header comments say this.
- **Where workers come from:** each drawn worker comes from the nearest lived-in home of the place's town,
  found by walk within `WORK_REACH`, else along the grid at any distance. If no home is lived in yet, any home
  is used. With no home at all (a new town), the worker stands at the place itself.
  - `workers.system.ts` uses this for the shepherd, herb gardener, beekeeper, barn hand, watermill man,
    greenhouse hand, quay and port hands, and innkeeper.
  - `yards.system.ts` shows its sawyer and quarryman whenever `worker` is set, which is now always.
  - The base town's figures come from the crowd's own jobs, as before.
- **Tests:**
  - `shut.test.ts` (new): the rules' own producers, with nobody living in the town, are none of them shut; no
    board, `wantedOn` empty, the mill not still, no job vetoed.
  - `workers.test.ts` (new): the hives' figure comes from the house's door, not from the hives.

**3. Words and scenes follow: done in my files; the interface's are under Asks.**
- **Changed:**
  - `src/app/ready/pieces.ts` (`ready=works`): its `sees` text and header. The people-picking loop that kept the
    second pair shut is gone; the people are set to the count before the second pair and the empty house.
  - `src/app/ready/pieces.test.ts`: all four yards are staffed, have a worker and are not shut.
  - `src/app/lights-ready.test.ts` (the `ready=town` test, shared file, smallest edit): no producer is shut;
    the boat's settler still moves in and every producer still works.
  - `src/app/ready/work.ts`: comment only; its add-a-home-while-unstaffed loop now stops at once.
  - `first-sale.scene.ts`: its comment. `'shut'` stays in `PAST_STALL` while the guide keeps that step; it
    never shows now.
  - Line 1's tests:
    - `empire.test.ts`, `stage4.test.ts`, `chains.test.ts`: places staffed before people come;
    - `answer.test.ts`: "never hands";
    - `hands.test.ts` and `chains.test.ts`: the orchard's ripe filter, since the hives ripen too now;
    - `first-block.test.ts` and `loaf-under-fifteen.test.ts`: see 4.
- **Kept on purpose:** the `(shut)` labels in the failure messages of `town.test.ts`, `wish.test.ts`,
  `wish-answer.test.ts` and `loaf-under-fifteen.test.ts`. They would print only if a place were ever shut.
- **No player line changed in my files.** The only player text is `HANDS_WANTED` ("Hands wanted",
  `shut.system.ts`), which is never drawn now and is kept for `wanted.ts`. So nothing needed the nine
  languages.
- **What `ready=works` shows now:** the chapter 5 town with a sawpit by the wood, sawyers at the saw and planks
  racked; a quarry at the face with a quarryman; a second of each built after, beside an empty house, also at
  work, with its hand from the nearest lived-in home; 12 blocks in hand.
- **What `ready=town` shows now:** the same chapter 2 town of two dozen, a market about to open, ripe bubbles at
  two sizes, a settlers' sail coming and a tree and a fish from teaching. No shop is shut and there is no
  Hands wanted board. Its `sees` text in `lights-ready.ts` still says "a shut shop with Hands wanted" (Ask 1).

**4. Pacing: no price retuned.** The sim (`simulateAll(20, upTo)` for upTo 2 to 6, all three player kinds,
seeds 1 to 20) was run before, from `455b806b`, and after. Times are in minutes of play.
- **Unchanged in every run:** chapter 2 (3.25), the Stall (3.50), the Flag (4.43 to 4.95, median 4.95), the
  first boat mended (`boatAt`, 7.17 to 7.68, median 7.68), people, rate, the away gold (hour, 8 hours,
  8 hours at chapter 6), the longest idle, the raid, chapter 4 and chapter 5 done, the cart and people80.
- **The first Windmill:** the sim's model player builds none in chapters 1 and 2, so the sim cannot time it.
  The rules tests show a Mill now pays from the moment it stands, with one House.
- **What moved:**
  - Relit: 18 runs moved, from -3.3% to +11.5%. The sittings player's fast seeds went 13.53 → 15.08; the
    sittings median went 15.60 → 15.08.
  - Lighthouse affordable: 133 runs moved, from -6.7% to +12.6%. Sittings median 19.18 → 18.68; daily and
    always 21.90 → 21.88 (up to 6).
  - Trader landed: 15 runs moved, -3.2% to +10.8% (fast sittings seeds 14.30 → 15.85).
  - First deal: 15 runs moved, -3.1% to +10.6% (14.63 → 16.18).
  - Wreck salvaged: 8 runs moved, -4.6%.
  - First links at chapter 5: 12 runs moved, +11.4% (13.55 → 15.10).
  - Yard, launch and route: about 40 runs each moved, within ±0.9%.
  - Fleet and red: 15 runs each moved, -2.0% to +0.4%.
  - Five active minutes' gold at the flag: 105 runs moved, from 409–424 to 405–424 (-2.2% to +0.2%).
  - I did not trace why the fast sittings seeds' relight came 1.55 minutes later. Those seeds now land on the
    other seeds' time, and everything stays well within 25%.
- **In the rules tests:**
  - The first Block after the first sale (`first-block.test.ts`, seeds 7, 1, 12) went from 52 to 52.75 s down
    to 37.5 to 39.5 s (-27%). The orchard and the hives feed the Stall from the start, and the Stall's rate
    went from 0.189–0.193/s to 0.223–0.227/s. This is under the 40 s the price was sized for, so the test's
    lower bound was lowered from 40 to 35 s. Prices were not retuned: the director's call.
  - `loaf-under-fifteen.test.ts`: loaves reach the Stall with 0 people (was 14), and the Flag is first
    offered with 12 (was 14).

**5. Old saves: done.** Staffing is never saved; it is worked out at each look. So a town saved with shut
places opens with all of them working.
- `staffing.test.ts` saves and reloads a ten-place town with a few people: the same places, people and blocks,
  no less gold, and all of them working.
- The 2026-12-13 player save (the sea fixture) opened over a ten-place town has every place at work.

**Checks (all through `tools/turn.sh heavy`, unit project):**
- `src/empire/lights/home` and `chains.test.ts`: 12 files, 88 tests passed.
- `empire.test.ts`, `stage4.test.ts` and `sim.test.ts`: 3 files, 39 passed.
- `src/life/lights/work` and `yards.system.test.ts`: 9 files, 44 passed.
- `src/life/lights/home/scenes`: 9 files, 42 passed.
- `src/app/ready` (every scene on seeds 7, 1, 23, `pieces`, `work`, `town`…): 28 files, 57 passed. A first run
  beside the pacing dump had one file fail with no message kept, most likely a seed file's 230 s limit under the
  load; the rerun alone passed.
- `src/app/lights-ready.test.ts`: 12 passed.
- `tsc --noEmit`: clean.
- eslint on every changed `.ts` file: clean.
- The digest prints `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`, so Free build is unchanged.

**Asks (for the director, after Home 09 merges):**
1. `src/app/lights-ready.ts` (shared): the `town` scene's `sees` (line 69) should drop "a shut shop with Hands
   wanted". For example: "Early morning in a town of two dozen: a market about to open, ripe bubbles, every
   place at work, a settlers' sail coming, a tree and a fish from teaching." Also, `chooseLast` (539–570) looks
   for a shut producer. It is harmless now (it falls back to the first lot) and can be simplified.
2. `src/ui/lights/guide/steps.ts`: remove the `shut` step (637–644, "A building with nobody to work it is shut.
   Build a home beside it.") and its `'shut'` world target (145). In `guide/index.ts`, remove the `shut` fact
   (309) and its `case 'shut'` (771). In `guide/chain.test.ts` (99–100) and `steps.test.ts` (186, 228), remove
   their shut cases. After that, drop `'shut'` from `PAST_STALL` in `first-sale.scene.ts`.
3. `src/ui/lights/guide/answer.ts`: remove the `hands` case (10, 35–40) and its reader at `guide/index.ts:355`.
   In `steps.ts` `askedText` (231), remove the `firstchain.answer-home`, `-homes` and `-boat` lines ("nobody to
   work it…"), then delete those three keys from `guide/chain.lines.ts` (29–31) in all nine languages. After
   that, the `hands` variant of `WishAnswer` and its `by` can leave `lights-api.ts`.
4. `src/ui/lights/wanted.ts` and `ui/lights/index.ts:178–179`: the "Hands wanted" lettering (`createWantedWords`)
   can go. Its `.lc-wanted` CSS goes with it (`lights.css:517`). Then the drawing half of `shut.system.ts`
   (boards, sheets, the still mill and `HANDS_WANTED`) can be deleted. Keep `planShut` and `CARRIED_LEGS`.
5. Prices: the first Block now comes 37.5 to 39.5 s after the first sale instead of 52 s. The Block price
   (or the hives' share at the Stall) may want a look if 40 s is the target.

## Director's notes (after the merge, 2026-12-13)
Merged at 4bf9d040. Seen in `ready=works`: every place at work, no board, +2.3/s. Typecheck, eslint, the home,
work, ready and `src/ui/lights` tests (348) and the Free build line clean. Asks 1 to 4 become 12b (the shut step,
the "nobody to work it" answers and the Hands wanted lettering gone from the guide and the bar). Ask 5 (the first
Block at 38 s) stays: faster is fine.
