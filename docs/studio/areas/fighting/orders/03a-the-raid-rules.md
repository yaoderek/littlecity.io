# 03a the raid, by the rules            (core)
Model: Opus   Branch: studio/fighting/03a-the-raid-rules   From: lights/main at 3bd95322 or later
Starts: now. May run beside 02a. Browser: no. Its seen half is 03b.

## What the player gets
A raid she can read and that ends: a bell a minute before they beach, a line that says which shore, raiders
ashore a minute at most, and a last line the moment the last of them is gone. The rules decide the whole
raid as a list of times before a single raider is drawn, so the screen only has to keep to it.

## Done when
- **The raid is a plan**, a pure function in a new file `src/empire/lights/fighting/raid-plan.ts`:
  `planRaid({ seed, id, first, raiders, ships, beach, buildings, treasury })` answers every time in it.
  Life hands in the beach point, her buildings within 14 columns of it (id, where, squares) and where her
  gold is kept; the rules hand back, for each longship and each raider: when the keel touches, which
  building he goes for, when he reaches it, when it catches, when he is back aboard, when she pushes off.
  - The bell rings 60 s before the first keel touches (`RAID.unwarnedLead` 25 → 60). A friendly town's
    warning comes 30 s before the bell (`RAID.warnedLead` 60 → 90): a line and nothing else.
  - Raiders go in pairs, one building a pair, the nearest to the beach not yet taken by another pair; the
    first raid's three go for one building together. No building farther than 14 columns from the beach.
    One pair of every raid after the first goes for the gold instead if it lies within 14 columns.
  - They walk 1.5 columns a second over 1.3 times the straight distance. A torch is at the eaves 6 s before
    the building catches. A raider who cannot be at his building by his time turns back and fires nothing.
  - A horn 45 s after the first keel touches turns every raider for his ship. A longship pushes off 3 s
    after her last raider is aboard and never later than 60 s after she touched.
  - Gold: only by the pair that reaches it; 10% of what she holds, 50 at most, 15 at most the first time
    (`RAID.stealShare`, `stealMax`, `firstStealMax`: unchanged).
- **Stopped raiders.** `stop(plan, who, at, how)` answers a new plan: a raider thrown in the sea or driven
  back before his building catches does not fire it (a pair fires with one man left; with none it does not);
  a longship sunk before she touches lands nobody. 04a and the hand at a gun call it; nothing else changes
  a plan.
- **The shore has a name.** The plan says which of her buildings stands nearest the beach point within 12
  columns (its kind), or none. Lines in nine languages: "Raiders! Striped sails off the shore by the
  {piece}." and "Raiders! Striped sails off the empty shore."; with a warning, 30 s earlier, "{town}
  warns: raiders are out."
- **When.** As today (`RAID.afterFirstDeal`, `every`, `touchedWithin`), and held: the time to the next raid
  does not run while a hold is on, and is never under 30 s when the last hold lifts. One new `Empire`
  member, `holdRaids(why, on)`; 03b, 05b and 06b call it for "away from the town", "at a helm" and "in a
  fight". A raid due in the night waits for morning (read the day from the context; add no clock).
- **The end.** The raid is over at the plan's last time: the last raider aboard, thrown in or sunk. `raidOver`
  takes the plan's outcome and answers what the line says, in this order: what was saved ("Beaten off: 1
  ship sunk, 2 raiders in the sea." / "They never reached the mill."), then what was lost ("Burnt: 2
  buildings. Taken: 15 gold." / "Nothing lost."). The first raid that burns anything adds "Mend: Tools,
  Mend, tap the ruin." A raid never reported over closes after 180 s (`RAID.staleAfter` 300 → 180).
- **Losing.** Only buildings burn. A burnt building's people are not gone: they are counted asleep by a
  fire and come back when it is mended (a test: people before the raid = people after the mend). Its gold
  stops until then. `mendPrice` and `payMend` refuse while a raid is on (`raiding` not null). Mend's price
  is unchanged. A test proves the first raid lost outright costs 2 blocks and at most 15 gold.
- **The interrupted fix** on `lights/3-defence-b` (read it with `git diff lights/main...lights/3-defence-b`,
  switch no branch): take from it only what a plan still needs, and list in the Result what you took and
  what the plan made needless.
- **Tests** beside each file: over 300 seeds and every raid size, no longship is ashore over 60 s, no raid
  runs over 125 s from bell to end, no pair fires two buildings, the first raid fires one; `stop` at every
  step; the hold; the night; old saves (one mid-raid) load and close without loss; the lines' keys exist in
  nine languages.
- Targeted tests pass (`src/empire/lights/fighting`, `src/empire/lights` tests that name raids,
  `src/life/lights/raid`), typecheck and eslint clean on your files, the Free build line unchanged.

## Yours to touch
`src/empire/lights/fighting/` (`raid-plan.ts` new, `raids.ts`, `rules.ts`, `tuning.ts`, tests); the raid's
members in `src/empire/lights-api.ts`; a new `src/life/lights/raid/raid.lines.ts`; `src/life/lights/raid/`
(`pay.ts`, `ledger.ts`, their tests) only where `raidOver` changed. Not `raid.system.ts`, not
`src/life/raid/**`, not `src/life/cannon/**`: those are 03b's and 04b's.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/fighting.md` above the rule. `src/empire/lights/README.md`.
`src/empire/lights/fighting/rules.ts` (the raid's part) with `tuning.ts`.

## Not in this order
Anything drawn or heard (03b). What a Cannon, a castle or a squad does to a plan (04a). Assaults: leave
`ASSAULT` and the nations' forts as they are; they become kinds of raider in 07.

## Director's notes (2026-12-13, at the start)
- The day: the rules are told the sky by `sky(part, progress)` (`src/empire/lights/shared/context.ts`),
  and `nightPassed()` is there already. If the part of the day is not readable from the context, add the
  one line that makes it so and name it in the Result; add no clock.
- Raids wait while she is away from the town, at a helm or in a fight: agreed (the design: enemies attack
  only while she is playing and looking). The longer leads (60 and 90) are agreed.
- 02a runs beside you and also adds lines to `src/empire/lights/fighting/rules.ts` and
  `src/empire/lights-api.ts`. Keep what you add to those two as whole new lines where you can, so the
  join is clean. Old saves: one saved mid-raid must load and close with nothing lost (your test names it).
- Port: none (no browser). Worktree: `.context/wt-studio-raid`.

## Result   (the builder fills this in, then stops)
Say first: `planRaid`'s and `stop`'s exact shapes, and the names of `holdRaids` and the lines.
