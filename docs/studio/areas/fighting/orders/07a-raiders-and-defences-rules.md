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
