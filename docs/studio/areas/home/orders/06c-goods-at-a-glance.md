# 06c goods at a glance, and what one more building would change            (core, by eye)
Model: Opus   Branch: studio/home/06c-goods-at-a-glance   From: lights/main with 06b merged
Starts: after 06b has merged and the director has added notes here. Browser: yes. About 120 turns.

## What the player gets
She can tell what anyone is carrying and what a bubble is asking for without reading, and before she sets
a working building down she sees in pencil who it would feed.

## Done when
Seen in the built game at 1440 × 900, pictures in `.context/home-06c/`:
- **Goods are read at a glance.** A load carried shows what it is (a basket of apples, a sack, a tray of
  loaves). Bubbles are one shape and one colour with the good's picture inside; before the Flag no more
  than three kinds are on screen. The "ripe" arrow points at the bubble, never at a tree's hand.
- **What one more building would change.** While a productive piece is held over a square, pencil lines
  run from it to each taker and each home its good would reach, and stop when it is set down or put back.
  No cost to an edit beyond the 4 ms allowed (`npm run perf:edit`).
- **Mended on the way.** "While you were away" is written on a paper tag and names tills, not a bare
  sum; Esc on any card never moves the view.
- Pictures: `06c-loads.png`, `06c-bubbles.png`, `06c-held-piece.png`, `06c-away.png`.
- Lines in nine languages, targeted tests, typecheck, eslint, the Free build line.

## Yours to touch
`src/ui/lights/{goods,cards}.ts` and their CSS, `src/life/lights/ripe.system.ts`,
`src/life/lights/work/**` for the loads' drawings, a new folder for the pencil lines.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/home.md` (top). 06b's Result.

## Not in this order
The guide's steps (06a, 06b). New buildings, jobs, visitors (07, 08). Any rule or number.

## Result   (the builder fills this in, then stops)

Branch `studio/home/06c-goods-at-a-glance` (from d95bf16c), five commits: d330a629, b18dbc79, f705afa7, a26e7d8f,
6660d312. All seen in the built game at 1440 × 900 on port 5349.

Done.
- **Loads already held.** Nothing changed. Carriers walk a red basket of apples on the head, golden sacks tied
  with blue bands (grain, flour), and a tray (loaves), a jug (honey) or fishes, all from `LOAD_OF` in
  `src/life/lights/work/carry.ts`. Flour sacks stand white by the windmill's door.
- **Bubbles: one shape and one colour already held.** Every ripe bubble is the round paper card, never golden.
  New: before the Flag no more than three kinds show at once, counting the timber marks on the trees as a kind.
  A further kind waits unseen and untouched until a kind on screen has none left. A bubble already up is never
  popped to make room (`fewKinds` in `src/life/lights/ripe.system.ts`). In `ready=goods` the screen held four
  kinds (timber, apple, wheat, honey); it now holds three (timber, apple, wheat).
- **The ripe arrow already held** (06b6). It sits on its bubble; in `ready=goods` it points at the timber mark the
  line asks her to tap.
- **Pencil lines.** While a Stall or a Windmill is held over a square, thin dashed ink lines bow from it to each
  home and taker it would feed: the nearest five, each ending in a small gold dot. The look is the marked
  squares' pencil. The lines go when the piece is set down, put back, the pointer leaves the ground, or on the
  map. Who is fed comes from the rules' own tables (`MAKES`, `SELLING`, `INGREDIENTS`, `CARRY.reach`,
  `LINK_TAKERS`, `EATEN`), so no new rule is added. Cost: nothing while nothing productive is held (`frame`
  returns at once). While one is held, who is fed is worked out again only when the square, the town or the
  producers change.
- **Away tag.** "While you were away" is now a paper tag of the Blocks tag's kind under the count. It names the
  tills that earned, biggest first, each with its gold, e.g. "Market stall ×2 384, Bakery 231, Shop 231, The rest
  256". It shows at most four rows, and the smallest tills share "The rest". It fades by itself after 12 s; a tap
  or Esc puts it away.
- **Esc never moves the view under a card.**
  - The almanac and the logbook closed themselves on Esc, but the interface's own Esc listener then found nothing
    open and reset the view. They now stop the event outright.
  - The shipyard's card listens after the interface. The interface now leaves the view alone while any card
    dialog is showing.
  - Seen: Esc on the almanac, the logbook and the yard card each closes it and the view stays. Bare Esc still
    resets the view.

Not done.
- The tray of loaves was not caught on camera; its drawing is in `LOAD_OF`.
- The Windmill's lines were not shot, only unit-tested. The Stall's lines were seen.

Pictures, in `.context/home-06c/`:
- `06c-loads.png`: a basket of apples, and sacks by the mill.
- `06c-bubbles.png`: `ready=goods`, three kinds.
- `06c-held-piece.png`: a Stall held, five lines to homes.
- `06c-away.png`: `ready=away`.

Tests run, all through `tools/turn.sh`:
- vitest `src/life/lights/ripe.test.ts` (13), `src/ui/lights/reach/reach.test.ts` (5),
  `src/ui/lights/away-tag.test.ts` (4), `src/i18n/content.test.ts` (62 with the new lines), and
  `src/ui/lights/almanac.test.ts`.
- `src/ui/lights/lights.e2e.test.ts` once: 2 passed.
- `npm run perf:edit` once: within budget.
- `tsc --noEmit` clean, and eslint clean on every changed file.
- The Free line before and after: `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.

Traps.
- Window capture listeners run in the order they were added, and `stopPropagation` does not stop another
  listener on the same window. A card that closes itself on Esc must call `stopImmediatePropagation`, or the
  interface resets the view behind it.
- The away event's `by[].at` is a producer's `at` (its door), not its key.

Asks.
- The timber mark (`src/ui/lights/spar-hand.ts`, `src/empire/jobs/jobs.css`) is a rounded-square bubble beside the
  round ripe bubbles. For one bubble shape it would take the ripe card's round paper (Home's UI owner).
- Files outside my list that I touched, each by a few lines: `src/ui/interface.ts` (Esc, Empire only, behind
  `nav`), `src/ui/lights/almanac.ts`, `src/ui/lights/logbook.ts`, `src/ui/lights/index.ts` (mounting the lines and
  the tag). Please look them over at merge.
- `src/parts/people/loads.ts` is shared with Free build. Wool is carried as 'washing'; a bale would read better,
  but that is a Free build change.
- The old line 'While you were away: {gold} gold came in' is no longer used in Empire. Its translations in
  `src/i18n/locales` can go when someone owns i18n.
- No new ready scene: `ready=goods`, `ready=chains` and `ready=away` show all of it.

## Director's notes (2026-12-14, before the start)
- The game since this was written: no workers (Home 12, 12b): a building works the moment it stands; never bring
  back hands, a shut step or an idle row. Carriers walking a load from a producer to a taker are still there; they
  are what "a load carried" means. A coin on every paying click and "+N/s" beside the gold (10, 10b); nothing
  repeats on a loop for steady income. A logbook (09). `ready=town` and `ready=chains` now open with their past
  behind them and their wishes in view (06b4): use them for the pictures; `ready=goods` and `ready=works` too.
- Look before you build: the ripe arrow may already sit on its bubble (06b5's fix list). If a line already holds,
  say so and move on.
- "Names tills": the away tag says what earned (the Stall, the Bakery), not one bare sum. It is a paper tag of the
  shared kind, never a new card.
- The pencil lines are the game's own pencil (the marked squares' style from 06b5); thin, warm, few. If there are
  more than about five takers, draw the nearest five.
- The held piece's lines must cost nothing when nothing is held, and stay under the 4 ms edit budget when one is.

## After the merge (director, 2026-12-14)
Merged. The Free line unchanged; typecheck clean; eslint clean on the changed files; ripe, reach, away tag, i18n,
goods and ready: 39 files, 153 passed. Seen on the preview: `.context/director/d-away.png` (the paper tag under the
count: Market stall ×2 384, Bakery 231, Shop 231, The rest 256) and `d-goods.png` (three kinds of bubble). The held
Stall's pencil lines seen in the builder's `06c-held-piece.png` from the built game. The Esc change in
`src/ui/interface.ts` is Empire only (`nav`). Left: the timber mark's square bubble (spar-hand, jobs.css), wool carried
as washing, the old away line's translations.
