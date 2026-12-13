# 07a slots: raiders and defences, by the rules            (core)
Model: Opus   Branch: studio/fighting/07a-raiders-and-defences-rules   From: lights/main with 04a merged
Starts: when 04a has merged. May run beside 05a, 06a, 08a and any seen order. Browser: no. Seen half: 07b.

## What the player gets
Not every sail is the same trouble, and more of what she builds helps. The Red Sails come in red with a war
horn; two thieves in a skiff go only for her gold. A Tower by the shore rings the bell sooner; a Fountain's
people run a bucket chain. After this, a new raider or defence is one small folder.

## Done when
- **The raiders' slot**: `src/life/lights/fighting/raiders/<name>/<name>.rules.ts` default-exports
  `defineRaider({...})`, found by file name (`raiders/index.ts`, as `sea/acts/index.ts`): when this kind
  may come and how likely, ships and crew, the hull's hits, what they go for, bell or horn, its lines.
  `planRaid` takes the kind and nothing in it names a kind. `raiders/README.md`, 15 lines: how to add one.
  - `torchmen`: today's raiders, moved in unchanged (03a's numbers).
  - `red-sails`: the nation's assault, moved in from `ASSAULT` and made a kind: 3 to 5 longships, four a
    ship, never before she has relit a lighthouse of theirs; a war horn, not a bell; "The Red Sails are
    coming: {n} ships off the shore by the {piece}." Beaten off, their fort is weakened as today.
  - `gold-thieves`: from the third raid on, one time in four: a skiff (1 hit), two men, no torches, straight
    for the gold, ashore 40 s at most, 10% and 50 at most. A troop or a squad at home that reaches them
    takes the gold back. "Thieves! A skiff off the shore by the {piece}."
- **The defences' slot**: `src/life/lights/fighting/defences/<name>/<name>.rules.ts` default-exports
  `defineDefence({...})`: which of her pieces it rides on, its reach (drawn by 04b's ring), what it does to
  a plan at the bell. `defend` gathers them and names none. `defences/README.md`, 15 lines.
  - `cannon`, `troop`, `squad`: 04a's three, moved in unchanged.
  - `watch`: a Tower of hers within 12 columns of the beach. The bell rings 20 s sooner (80 s before the
    keel), and the first ball of every Cannon in reach of that beach is a hit.
  - `buckets`: a Fountain of hers. A building within 8 columns of it takes 12 s to catch, not 6, and the
    first building to catch within those 8 columns is put out before it is a ruin.
  Neither costs anything new: a Tower and a Fountain are what they cost today.
- **Sized by test** (300 seeds, every raid size): one Cannon with `watch` loses 25% to 40% of what no
  defence loses; `buckets` alone 60% to 80%; `gold-thieves` against no defence take gold every time,
  against a troop within 10 columns of the beach never.
- **Scenes** (`<name>.scene.ts` beside each): `raid-red` (three red longships; a Cannon and a keep),
  `raid-thieves` (300 gold, a keep 10 columns from the beach), `raid-watch` (a Tower and a Cannon by the
  landing), `raid-buckets` (a Fountain 5 columns from the Mill, no other defence). All at midday.
- **Lines** in nine languages for every entry; **a test** beside every entry, through `createEmpire`.
- Targeted tests pass (`src/life/lights/fighting`, `src/empire/lights/fighting`), typecheck and eslint
  clean on your files, the Free build line unchanged.

## Yours to touch
New: `src/life/lights/fighting/raiders/**`, `src/life/lights/fighting/defences/**` (no `.show.ts`).
`src/empire/lights/fighting/` (`raid-plan.ts`, `defence.ts`, `rules.ts`, `war.ts`, `tuning.ts`, tests).

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/fighting.md` above the rule. Orders 03a's and 04a's
Results. `src/life/lights/sea/acts/README.md` (a slot's shape).

## Not in this order
Drawings and pictures (07b). New buildings: a defence rides on a piece she can already build.

## Result   (the builder fills this in, then stops)
Built on `studio/fighting/07a-raiders-and-defences-rules`, rules only, in five commits (b606827f red-sails
and torchmen, b2153397 gold-thieves, c60c3bd1 the defences, bab60df0 the scenes and old saves, then this note).

**Done**
- The raiders' slot: `src/life/lights/fighting/raiders/<name>/` found by file name (`raiders/index.ts`);
  `planRaid` takes the kind's `shape` and names none. `raiders/README.md` says how to add one.
  - `torchmen`: `torchmen.test.ts` shows raids with it in set out at the same times and sizes as without,
    and carry off the same gold (10%, 50 at most, 15 the first time).
  - `red-sails`: `red-sails.test.ts`: the assault comes at the same time and size as before with a horn, never
    as a common raid; 3 to 5 red longships of four, three hits sink one; asked for as a raid it is three of
    four and, beaten off, weakens their fort as the assault does; asked for first, it is not the gentle first
    raid. `src/empire/lights/sim.test.ts` (16) and `war.test.ts` pass, so chapter 6 ends as today.
  - `gold-thieves`: `gold-thieves.test.ts`: never the first two raids, about one in four after; a skiff of two,
    hull 1, no torches, straight for the gold, ashore at most 40 s; 30 from 300 gold, 50 from 1000.
- The defences' slot: `src/life/lights/fighting/defences/<name>/`, `defineDefence` in `defence.ts`; `defend`
  gathers pieces by `rides` and `reach` and reads `joins` and `bell`, never a name. `defences/README.md`.
  - `cannon`, `troop`, `squad`: each test shows the same outcome as handing them in directly, every size.
  - `watch`: `watch.test.ts`: lands at 80 s, a Tower 13 columns off does nothing, the first ball hits.
  - `buckets`: `buckets.test.ts`: catching takes 12 s within 8 columns, the first is put out and only it,
    9 columns off is unchanged.
- Sized by test (300 seeds a size): `watch.sizing.test.ts`: Cannons alone 49.4% over all, with watch 26.3%,
  below at every size (0.58 vs 0.61, 0.29 vs 0.43, 0.10 vs 0.41). `buckets.sizing.test.ts`: 64.3%.
  `gold-thieves.test.ts`: gold taken all 300 times with no defence, never with a troop 0 to 10 columns off.
  No number was moved from the spec.
- Scenes, all at midday with the raid setting out within 10 s and every home reached: `raid-red`,
  `raid-thieves`, `raid-watch`, `raid-buckets`, each with a `<name>.scene.test.ts` opening it as the shell does.
- Lines in nine languages for every entry; a test through `createEmpire` beside every entry.
- Contracts kept: `markFor`, `planRaid`, `holdRaids`, `defend(plan, defences, seed)`; `ASSAULT` still exported.
- Old saves: `raiders/old-saves.test.ts`: a raid under way, a raid due and held, and a gold-thieves raid
  under way all load and mean the same.

**Not done, and Asks**
- The `raid` event carries no kind (`lights-api.ts` is not mine): life reads it with `raiderOf(e, id)`.
- Nothing calls the lights `planRaid` or `defend` yet: the show must hand `defencesOf(pieces)` with piece
  kinds `cannon`, `castle`, `barracks`, `tower`, `fountain`.
- Red-sails waits on `notice`: there is no "lighthouse of theirs" in the code yet.
- Red-sails' numbers stay in the shared `ASSAULT` (read by `battle.ts` and `neighbours/rules.ts`).
- The rules remember a raid's kind for the last 4 raid ids only.
- `raid-buckets` keeps the `raid` scene's Lightning; the scenes' keep is Free build marble, 3 floors on
  2×2: whether life reads it as a castle is the show's part.
- The `every-scene` check will now include the four scenes; I ran only their own tests.

## Director's notes (2026-12-13, before the start)
- 04a2 has merged since this was written (read its Result and my notes under it): a Cannon alone fires
  every 3.6 s, one ball in five hits (`DEFENCE.hits` 0.2), a hit breaks a party, and the measure is **a
  Cannon for each longship** (loses 36 to 64% by size, 49% over all). So the sizing above is re-ruled:
  a Cannon for each longship **with `watch`** loses 25 to 40% over all sizes together, and less than the
  same Cannons without it at every size; `buckets` alone 60 to 80%. Move only `watch`'s and `buckets`'
  own numbers to get there, never `DEFENCE.hits` or the pace; if a band cannot be met say what it ended on.
- `markFor`, `planRaid`, `holdRaids` and `defend(plan, defences, seed)` are contracts others will call
  (03b, 04b): same names, same arguments.
- The old expedition (`sendFleet`, the Red Sails war that ends chapter 6, `src/empire/lights/sim.ts`) stays
  whole until 06b, 09a and Lighthouse 6. Making `red-sails` a kind must leave chapter 6 ending as today:
  run `src/empire/lights/sim.test.ts` and `war.test.ts`. `src/app/ready/battle.ts` and
  `src/empire/lights/neighbours/rules.ts` read `ASSAULT`: they keep working (leave the name exported).
- **08a runs beside you** in `src/empire/lights/fighting/`: it owns the powers' and the gun's parts of
  `rules.ts` and `tuning.ts`, and `foes.ts`. You own `raid-plan.ts`, `defence.ts`, `war.ts`, `raids.ts` and
  the raid, `DEFENCE` and `ASSAULT` parts of the two shared files: add and change only your own blocks,
  move nothing else, reformat nothing.
- Old saves: a save with a raid under way or held loads and means the same. A test.

## Director's notes (after the merge)
- Merged after 08a (`a8cfeeef`); the one clash was the import lines at the top of `fighting/rules.ts`
  (08a's tuning line without `POWER`, this order's `raids` line). Typecheck and eslint clean, the Free
  build line unchanged. The sizing stands as it ended: with a watch 26%, buckets alone 64%.
- Nothing calls `planRaid` or `defend` in play yet. 03b and 04b do: they hand `defencesOf(pieces)` the
  kinds `cannon`, `castle`, `barracks`, `tower`, `fountain`, and decide whether a marble keep is a castle.
- Ruled: the `raid` event gets its raider's name when 03b starts (a one-line change in `lights-api.ts`,
  asked of Platform in 03b's order); until then `raiderOf(e, id)`. A kind remembered for the last four
  raids is enough. Red sails stay behind `notice` until Lighthouse 6 exists. `raid-buckets` loses the
  old scene's Lightning in 07b.
