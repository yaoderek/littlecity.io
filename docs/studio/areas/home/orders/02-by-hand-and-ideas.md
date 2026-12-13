# 02 jobs by one tap and gold only after the first sale: the rules                      (core)
Model: Opus   Branch: studio/home/02-by-hand-and-ideas   From: lights/main at b0207492
Starts: now. First of Home's orders; no other Home order runs beside it. Browser: no.

The director split this order in two on 2026-12-13: this is the rules, with their tests, and no browser.
`02b-hands-seen.md` follows it and does everything seen (the hand, the felling walked, the first-person
jobs deleted, the count, the scene and the pictures). Leave those to 02b.

## What the player gets
Work is done by the people of the town, in the town's view: a small hand shows on a spar, a ripe crop or a
tree, one tap sends the nearest free person, and what they bring is paid when they have done it. The
first-person felling, fishing and mowing are gone. Gold does not exist until the town first sells something.

## Done when
- **Lend a hand, in the rules** (`src/empire/lights/home/`). `hands()` lists the work a tap may start now,
  each `{ key, kind: 'spar' | 'ripe' | 'fell', at, pays }`. `lend(key)` picks the nearest free person **by
  the walk**, not by straight line, holds that hand for them and returns who goes and their walk;
  `lent(key)` pays once when the life layer says the work is done. Several hands may be lent at the same
  time, one to each free person; a hand is offered only if somebody free can walk to it in 40 steps or
  fewer. `feedSpar` and `gather` stay as thin callers of this, so nothing else breaks.
- **A tree.** Any tree in the light that is not part of a producer is offered as a `fell` hand while a free
  person can reach it. `lent` pays 1 Block and leaves a sapling in its place, a tree again after two town
  days. This is how a player with no Blocks and no gold always gets a Block.
- **Spars.** The rules lay the wreck's spars within 12 steps by walk of the fire, on seeds 7, 11, 23 and
  916267277 (on seed 7 today a spar takes over a minute to reach the fire).
- **Ideas, read from the save.** `knows(idea)` for `roof, shape, almanac, fire, people, orchard, gold,
  buying, chain, wish, flag`, each a plain fact of the save (a home stands; one Discovery made; the almanac
  once opened; a spar once fed; more than two people; a load of apples once eaten; a load once sold; a
  Block once bought; a loaf once sold or eaten; a wish once answered; the Flag planted). Nothing new is
  saved except the "once" marks that no number already shows. An old save knows whatever its numbers
  show: a save or a prepared scene with gold above 0, or a seller standing, knows `gold`. Every saved town
  loads as it was (test with the fixture saves), and every prepared scene's rules open as before.
- **Blocks before gold.** Before `gold` is known nothing pays gold and the rate is 0: a Discovery pays
  Blocks only (2 to 4 for the first three). The first Stall costs 4 Blocks; every later priced piece costs
  gold as now. Before `gold` is known, Blocks cannot be bought. A new Empire starts with 6 Blocks, at dawn,
  and its first dusk comes no sooner than 240 seconds of play later (today night falls at 90).
- All of it reachable through `src/empire/lights-api.ts`, each answer named in the Result for 02b.
- Tests for each rule above; `tools/turn.sh heavy` for the targeted ones only. Free build's digest
  unchanged (`node tools/digest.mjs | grep -v '^empire\.' | shasum` prints
  `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`). Glossary: "lend a hand" added.

## Yours to touch
`src/empire/lights/home/**`, `src/empire/lights-api.ts`, `docs/empire/glossary.md`. If a caller outside
these stops compiling, make the smallest change that keeps it working as it does today and name it in the
Result. Do not delete the first-person jobs (02b does).

## Read
`docs/studio/areas/home.md` (top). `docs/studio/HOW-TO-WORK.md`. `src/empire/lights/README.md`.

## Not in this order
Anything drawn, tapped or said (02b). The opening, the guide, the almanac (04 to 06). What goods are for,
happiness, the till (03). If at turn 120 the first dusk and the spars' laying are not begun, stop and name
them as the Ask.

## Result   (the builder fills this in, then stops)

**Done.** Every rule of the order is in, with tests, and reachable through `src/empire/lights-api.ts`.
Typecheck and lint are clean. Free build's digest is unchanged (`78d81893…`).

- **Lend a hand:** `src/empire/lights/home/lend.ts`, with the walks in `home/hands.ts`. Tests are in
  `home/hands.test.ts`.
- **Spars:** tests in `home/spars.test.ts`, on seeds 7, 11, 23 and 916267277.
- **Ideas:** `home/ideas.ts`, tested in `home/ideas.test.ts`.
- **Blocks before gold:** in `home/rules.ts`, tested in `home/ideas.test.ts`.
- **Glossary:** "lend a hand" added in all eight languages.

**Not done.** The first dusk at 315 s is a rule and a constant, but the live sky still starts 30 s before
dusk. The shell's sky lives in `src/app/lights.ts`, which is shared. See Ask 1.

### For 02b: the names and shapes

- `hands(): Hand[]` lists the work a tap may start now. Each is
  `{ key, kind: 'spar' | 'ripe' | 'fell', at: CellKey, pays: { gold, blocks } }`.
  - Keys are `spar:<i>`, `ripe:<producer key>` and `fell:<tree cell>`.
  - Spars are offered only in the first night. Ripe means `s.ripe`. Fell means every tree in the light
    that is not part of a producer and is not a sapling.
  - A hand is offered only while a free person can walk to it in 40 steps or fewer, and is not already
    lent.
  - It is not cached. It walks the graph on every call, so call it on a change, not every frame.
- `lend(key): Lend | null` sends the nearest free person by the walk and holds them.
  - `Lend` is `{ key, from: CellKey, home: CellKey | null, walk: CellKey[], steps }`.
  - `walk` runs over nav cells, from the person's end to a cell beside the work.
  - `home` is the home's door, or null for a castaway at the fire.
  - It answers null when the hand is not offered or nobody is free.
- `lent(key): { gold, blocks } | null` pays once, when the work is done. It answers null if the hand was
  not lent, was already paid, or its work is gone.
  - A spar feeds the fire, as `feedSpar` does.
  - A ripe crop is gathered and paid on the spot. An orchard's crop marks `orchard`.
  - A tree pays 1 Block, leaves a sapling, and counts towards the woodcutter.
- `unlend(key)` calls the person back.
- Holds live only in the session. A reload sends nobody.
- **Free people.** These are the people living in a home, less that home's workers and taught trades,
  less those lent. Until two people are awake in homes, `2 - awake` castaways are free at the fire,
  which needs `setFire`.
- `sparsAt(): { key, at }[]` gives the spars still lying, before and through the first night, and `[]`
  once it is done. 02b lays the drawn spars here, in place of life's `sparSpots`.
  - The spars stay put while their ground stands.
  - `feedSpar()` takes the first spar still lying.
- `saplings(): { at, back }[]`. `back` is the seconds of play until the sapling is a tree again
  (2 town days = 960). They are saved in `s.stumps`, as `stumps()` is.
- `knows(idea: Idea): boolean` and `teach(idea)`.
  - `teach` marks only `almanac`, `orchard` and `wish`. The other ideas are facts of the save and ignore
    it.
  - `IDEAS` lists all eleven.
  - Marks are kept in the save's `content['@home'] = { once: Idea[] }`.
  - `gold` counts as known when gold > 0, any seller (stall, shop, inn, bakery) stands, the chapter is 3
    or more, or a Block has been bought. Once known, it is marked and stays known.
  - `chain` and `flag` are also marked once seen.
- `firstDusk: number` is 315 s (`FIRST_DUSK` in `home/tuning.ts`).
  - `skyFromDawn(t)` in `home/rules.ts` is `skyAt(t + FIRST_DAWN)`: the sky of a game that opens at
    dawn.
- `priceInBlocks(piece): number | null` is 4 for the first Stall while gold is unknown, and null
  otherwise.
  - `buySpecial('stall')` then spends 4 Blocks and no gold.
  - Before gold, `buyBlocks` answers false.

### Callers outside my files that I touched

- `src/empire/lights/sim.ts`, one line: the model player may buy a special when `priceInBlocks` says
  Blocks. Without it, the pacing sim never bought the first Stall.
- `src/empire/lights/testing.ts`: a new helper, `knowingGold()`. It makes an empire whose save already
  knows gold.
- Seven tests of gold's own rules now start from `knowingGold()` instead of a new game. Their expectations
  are unchanged.
  - `chains.test.ts`: two ripe-bonus tests.
  - `rounda.test.ts`: the free-ground prize and the swelling bubble.
  - `empire.test.ts`: the special bought with gold, and the fire's thirds (the barrel's 10 gold).
  - `sources.test.ts`: each special makes the next dearer.

### Old saves and prepared scenes

- The fixture save opens with its gold, its chapter and its rate. It knows gold, almanac and fire.
- These tests pass unchanged:
  - all of `src/empire/lights/`;
  - `src/app/lights-ready.test.ts` and `src/app/ready/*`;
  - the life and voyage tests that build an empire.
- One behaviour changed: an old save, or a scene, with no gold, no seller and a chapter below 3 now earns
  no gold until a seller stands.
  - The first night's barrel then pays 1 Block in place of 10 gold.
  - The lights-ready night scene still answers 'barrel'.

### Asks

1. **Director:** in `src/app/lights.ts`, `skyStart` should start a fresh game at dawn, using
   `skyFromDawn` or `FIRST_DAWN`. Its first dusk then falls at `firstDusk` (315 s) in place of 30 s.
   `sky.ts` is left alone, because the prepared scenes count on it.
2. **02b:** lay the drawn spars from `sparsAt()` in `landfall.system.ts` in place of its own
   `sparSpots`. A tap should go through `lend`/`lent` in place of the straight-line `tapSpar`.
3. **Director:** gold paid by other areas goes through `ctx.pay`. Home now gates it until gold is known.
   Discoveries, rates, the crop, the barrel and fishing are gated in Home itself.
   - Anything that adds to `s.gold` directly outside Home is not gated.
   - Today that is only possible from chapter 3, where gold is always known.
