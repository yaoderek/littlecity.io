# 16g alongside in the creek            (fix card, by eye)
Model: Opus   Branch: studio/sea/16g-alongside-in-the-creek   From: lights/main at 3e8df40f or later
Starts: now. Browser: yes (one of two; Lighthouses 06b runs beside on 5341). About 60 turns: stop at 80.

## Why
16f made `ready=take-on` on seed 12 work by starting her where she can turn. A player does not start there: moored at
her own berth beside the creek pier, E gives "cannot" after 1.6 s; five columns up the creek she is held up turning.

## What the player gets
On seed 12 the boat comes alongside the creek pier from her berth beside it and from up the creek, the crates go on
her deck; nothing changes on seed 7 or for a pier in open water.

## Done when
Seen in the built game at 1440 × 900, each picture opened, in `.context/sea-16g/`. A commit after each line.
1. **Look first** (ten turns at most): seed 12, `ready=take-on`, the boat put at her own berth beside the pier, E.
   `before-berth.png`; then five columns up the creek, E. `before-creek.png`. Say what `stepAlongside` answers.
2. **From her berth**: E brings her alongside (she may back out, turn in the wider water, and come in), the crates on
   deck. `berth-e.png`. A unit test that fails before the fix.
3. **From up the creek**: the same. `creek-e.png`.
4. Seed 7's take-on and `ready=join` still come alongside (`take-on-7.png`). Targeted tests (`src/life/lights/sea`,
   `src/empire/voyage`, every-scene seed 12 and seed 7, 1 to 6), typecheck, eslint on your files, the Free line.
   Old saves load; worlds already made stay the same (never re-take the world fingerprint tests).

## Yours to touch
`src/empire/voyage/**` (the come-alongside path and `stepAlongside`), `src/life/lights/sea/**`, their tests.

## Read
`docs/studio/HOW-TO-WORK.md`. The Results of `16e-the-creek-and-the-map.md` and `16f-take-on-at-the-boat-pier.md`
(the Traps: 16e's blame on the light was wrong), `21-alongside-any-pier.md` (Result).

## Not in this order
The map. The seed 7 give behind rock pillars. Fleet orders.

## Result   (the builder fills this in, then stops)

**Done.**
- Line 1: a look first. The picture `before-berth.png` shows that from her berth beside seed 12's creek pier, E did nothing. `stepAlongside` answered 'cannot' after about 1.6 s, because she was held turning 180° in place toward the pier's place, which has no room in the creek. In `before-creek.png`, coming from up the creek, she stopped with her bow at the tip of the pier. This was 'cannot' again: held turning, or clipping the pier column at 70,66.
- Line 2: `stepAlongside` (`src/empire/voyage/alongside.ts`) no longer answers 'cannot' the moment she is held up. Once, it now looks for a way round (`workRound`).
  - The way round is built from half-column moves ahead or astern and 15° turns where she lies. It stays within 6 columns of her and the place, with every pose checked against land and other hulls, and is cheapest first.
  - It looks for a pose that has her bow along the pier, either way (the hull is symmetric), within 2.5 of the place and with a clear line in. She follows those poses (phase 'work') and then slides in as before.
  - It answers 'cannot' only when there is no such way. Ways that were never held up are untouched.
  - From her berth she turns the last 6° and slides 0.45 in, and the crates go onto her deck (`berth-e.png`).
  - The test `src/life/lights/sea/alongside-creek.test.ts` covers both starts and fails without the fix.
- Line 3: from up the creek she now backs off the tip of the pier, turns in the creek, goes along past the pier and comes in on its creek side, with the crates stacked on deck (`creek-e.png`).
- Line 4: seed 7's take-on comes alongside its pier by the old way, with nothing worked round (`take-on-7.png`).
- Two scenes: `take-on-berth` (she lies at `pierBerth()`) and `take-on-creek` (5 columns up the creek, bow to the pier), committed with line 1.

**Not done.** I did not take a picture of seed 7's `ready=join`. The every-scene seed 7 tests (1 to 6) pass, and the change only acts when she is held up, which a way in open water never is. I added nothing for "Old saves load": no save fields changed, and the new `work`/`worked` fields on `Coming` are runtime only.

**Pictures** (`prague/.context/sea-16g/`, built game, 1440×900): `before-berth.png`, `before-creek.png`, `berth-e.png`, `creek-e.png`, `take-on-7.png`.

**Tests run** (all through `tools/turn.sh heavy`):
- `vitest src/life/lights/sea src/empire/voyage`: 34 files, 313 tests pass.
- every-scene seed-12-1..6 and seed-7-1..6: 12 pass.
- `tsc --noEmit` is clean, and eslint on my four files is clean.
- The Free digest is `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`, unchanged.

**Traps.**
- 45° turns were too coarse for the creek: only 4 poses were reachable from where she stuck. With 15° turns she finds it. Her hull touching the bank where she stuck is allowed (`ok` takes her present depth), so she can still move off it.
- Other hulls that are held up coming alongside also take the way round now, which is visible in a unit run of the take-on scene. Before, they gave up.
- `stepAlongside` writes the place's heading (flipped 180° if that is how she ends up) into `c.lie.place`. Nothing in `voyage.ts` reads it after 'done'.

**Asks.** None.

## After the merge (director, 2026-12-14)
Merged. The Free line unchanged, typecheck and eslint clean; voyage, sea, towns and ready/ships: 46 files, 355 passed.
Opened the builder's `prague/.context/sea-16g/berth-e.png` and `creek-e.png`: alongside the creek pier on seed 12,
the crates on her deck, from her berth and from up the creek. Any ship stuck coming alongside now looks for a way round
before giving up; watch for one that wanders.
