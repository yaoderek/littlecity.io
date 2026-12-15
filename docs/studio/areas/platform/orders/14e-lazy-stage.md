# 14e Speed: the ready scenes lazy, and the first seconds' hitches      (core)
Model: Opus   Branch: studio/platform/14e-lazy-stage   From: lights/main de6aeb98
Browser: yes, port 5397, the BUILT game only, through `tools/turn.sh gpu`. About 130 turns, stop at 150.

## Why
Derek, 2026-12-15: "the site takes like a million years to start up". He opens the game through ready-scene links
(`?empire=new&ready=<id>&seed=7`), so their start is what he feels. After 14d: home 3.5 s, open sea and colossus
5.6 s. The Stage still works out and dresses the whole 1024 world (about 2.9 s of the open-sea start). The scene
unit tests now take 70 to 150 s each and time out under load for the same reason.

## Read
`docs/studio/STUDIO.md` (§3 is never bent), `docs/studio/areas/platform/orders/14-speed.md` and `14d-far-lazy.md`
whole: the Results, traps, "Not done" and the written next step for the Stage.

## The order
Steps, with a commit and a `tools/empire-speed.mjs` measurement (`--quality 0`; home, open-sea, colossus) after each:
1. **The Stage lazy.** A ready scene works out and dresses only the districts it needs: those near her and near
   what the scene sets up, plus whatever the scene's own logic reads (`e.see`). The rest come after the first
   frame, as in 14d. Find every scene that reads whole-world shape or dressing and make it ask for what it needs.
   The scenes' own tests watch it. Goal: open sea and colossus under 4.5 s, and every scene's unit test faster,
   with the times written.
2. **The hitches.** Remove 14d's two ~300 ms pauses in the first seconds of play, the big structure built at once
   and the far district's rule step, by slicing them over frames (4 ms budget, as 14b). No frame over 100 ms in
   the first 10 s of open-sea or colossus.
3. If turns remain: `joinDressings` incremental (14c's note), and the harbour planner reusing its searches per
   district (Platform 15's suggestion in `docs/studio/areas/platform/orders/15-red-tests.md`; that planner is
   shared with the Free build, so the digest must hold).

## Checks
Typecheck; eslint on changed files; the Free digest is `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` before and
after. Targeted tests, through `tools/turn.sh heavy` and in small groups, since they time out under load (rerun
one alone before calling it failed): src/app/lights-ready.test.ts, src/app/ready/*.test.ts,
src/life/lights/fighting/**/*.scene.test.ts, sloop.test, src/resolve, save, debug-save, no-throw 001-010,
opening/before. Old saves load.

## Not yours (parallel work on lights/main)
- World 07 owns `src/world/big/places.ts`, `regions/**`, `src/life/lights/places/**` and
  `src/empire/lights/places/**`.
- Sea 22 owns `src/ui/lights/shipyard*`, `src/life/ships/**` (the yard and launch) and SHIPS tuning.
Keep main.ts changes tight.

No Co-Authored-By. Do not merge, push or publish.

## Result   (the builder fills this in, then stops)
Built on lights/main cbac8fc8 (World 07 merged in, so the ten place districts stream like the rest).

### Numbers (`tools/empire-speed.mjs --quality 0`, the built game, both builds run back to back on the same load)
| scene | first frame before (trunk cbac8fc8) | after | long tasks after the start, before → after |
|---|---|---|---|
| home | 3.62 s | 3.56 s | 308, 194 → 324, 215 ms (over 50 ms: 12 → 7 frames) |
| open-sea | 6.64 s | **4.38 s** | 325, 267, 166 → 333, 188 ms (19 → 8) |
| colossus | 6.54 s | **3.77 s** | 357, 221, 104 → 343, 196 ms (15 → 7) |

Pictures: `.context/platform-14e/after/after-{home,open-sea,colossus}.png` (open sea at the helm, the colossus
with its town and red pins, as before).

A scene's boot (`readyBoot`, what every scene unit test opens with), in node, the 80 scenes run on both:
mean 9.1 s → 3.8 s, worst 21.4 s (works) → 6.6 s. For example night 7.1 → 2.7, town 8.7 → 3.5, open-sea
7.5 → 3.0, colossus 7.6 → 3.0, raid-cannon 12.5 → 3.6, bridge 12.6 → 3.7, chapter-at-helm 12.7 → 3.1 s.
Test files: src/app/ready/* 75.7 s + 105.6 s for the two halves, fighting scenes 45.6 s, no-throw 001-010 34.5 s.

### Done
1. **The Stage lazy** (src/app/lights-ready.ts `stageFocus`, src/resolve/districts.ts). The Stage's resolver gets a
   focus of its own (`createDistrictResolver(…, own)`, new `shapeNear`/`dressNear` on `DressFocus`). It works out
   and dresses only what the scene's logic reads: districts holding a block the scene placed (seq past the
   generated world), districts within TETHER of a lit great light (the only places a small light can be on), and
   districts with a clear column. Everything else waits, and is lent to the game's resolver unworked (`lent` now
   carries the waiting list; the game's first `update` borrows it), so the page streams it by distance as 14d does.
   The look re-asks when the light field changes (`keepVersion`), so a lit beacon's district is shaped in the same
   look. **Proof:** every scene's state, seen map and blocks hash equal to trunk's for the 80 scenes compared
   (seed 7), including all ten place-* scenes, open-sea, colossus, fleet, red-fort, greenhaven and the battle scenes.
   main.ts: the page's first focus is at her boat when the scene opens at the helm (one line).
2. **The hitches, partly.**
   - A near district that arrives after the start no longer builds all its pieces in one frame
     (src/render/index.ts `syncShape`: under streaming, every new piece goes to the spread queue, a few a frame).
   - The far district's rule steps: the slowest were four rules that scanned the whole 1024 world per district.
     All four now give the same result, faster (the Free digest holds):
     - `port-shape.ts` searched from fixed ±99 bounds, so a dock far out on the big world searched a 543 × 313 box.
       Its run cache key also collided there. It now uses the dock's own bounds and a wide key, reads each row's
       depth-free facts once and counts with running sums.
     - R-H20 bridge-shop read the whole bridge once per house cell; it now reads it once.
     - R-T04 observatory and R-H14 lookout read every column's height even in districts with no tower or no house.
   - In node, the worst single step went from 166 ms to 57 ms.

### Not done
- **No frame over 100 ms is not reached.** What is left is one structure's mesh build of 250 to 340 ms
  (`generators.build` → townmaker `profileSlab`/`openingRing`, a big arched piece coming in with a grown district),
  and a 190 ms frame of terrain rows plus a dressing step. Slicing that needs a generator able to build a
  structure in parts (by cell range, or resumable); a sub-structure built alone may not draw the same, so I did
  not try it in the turns left.
- Step 3 (`joinDressings` incremental, the harbour planner reusing its searches) not started.
- 34 found scenes (index 80 to 113 of `every-scene/check.ts` ALL) were fingerprinted on the branch only (none
  throws); the trunk side ran out of time.

### Traps
- The Stage's `update` used to return early on an unchanged world. With its own focus it also re-runs when the
  light field's version moved, and `look()`/`relight()` loop (at most 4) until the lights stop changing the shape.
- A dressing is cached per shape (`dressings` WeakMap); poll's result is used only when it is for the shape just made.
- The scene test harnesses (`open()` in lights-ready.test.ts, pieces5.test.ts) still resolve the whole world
  themselves; that, not the Stage, is now most of their time.

### Found on trunk, not mine (same result on cbac8fc8)
- src/app/lights-ready.test.ts "town: all of Round A in one place" fails: no `shop` producer (stalls and bakeries
  are there).
- src/app/ready/pieces5.test.ts "a span of five to the islet" times out at 60 s (trunk 87.6 s, here 65.7 s).

### Checks
Typecheck clean; eslint clean on the eight changed files; Free digest `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`
before and after. Passed: src/resolve (20 files with port-shape), src/app/ready/* (all but the trunk timeout above),
fighting *.scene.test (5), sloop, save, big/save, debug-save (old saves load), no-throw 001-010, opening/before,
lights-ready (all but the trunk failure above).

### Asks
- Render: a big structure's mesh built in parts across frames (the last ~300 ms hitch), as a next order.
- Whoever owns the `town` scene: the missing `shop` in "all of Round A".
