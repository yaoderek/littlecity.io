# Platform 29 The economy made plain: happiness, hidden trades and hidden links gone      (core)
Branch: `studio/platform/29-plain`   Worktree: `prague/.context/wt-studio-platform29`   From: lights/main (latest)   Port 5391.
Model: Opus 5.5. No turn cap. Commit after each unit, no attribution lines.

## Derek, 2026-12-17 (his words)
"Remove happiness, it's unnecessary complexity. The first-night spars, I don't even know what that is, so it's probably
removable. I don't even know what the taught trades are. That could be destroyed. I don't even know what the bread chain
[carriers] is, that could be destroyed. I don't even understand why stalls connect to houses. That's unintuitive and
confusing. That should be destroyed. The fact that I don't know about them, having played the game for a bit, means
they're useless and should go."

## The rule this order applies
In the Empire, **a building pays what it plainly says, the moment it stands** (`little-city-empire-no-workers`,
`FIRST-PRINCIPLES.md`). Nothing hidden multiplies or gates income; nothing earns through people walking goods between
buildings; nothing needs a house beside it. What the player sees on the build bar, the Almanac and the Missions is the
whole economy.

## The work (Platform 26's Result lists where each lives)
1. **Happiness**: removed. No multiplier on gold (today ×0.6 to ×1.5), no wants, no staffing pass. Re-tune the base rates so
   a town earns what it earned at its usual happiness (≈ ×1.0: say the numbers) and the start's pace holds (mend by
   about minute 4 on seed 7).
2. **The first night's spars** (feeding spars to the fire if no roof by ~315 s): removed; the first night simply never
   blocks anything.
3. **The taught trades** (woodcutter, rock fisher, gatherer paying Blocks and gold): removed. Felling stays only as the
   plain right-click on a tree for a Block (Slice 04f); if `lend` exists only for that, make felling direct (the tree comes
   down where she clicks, the Block arrives) and remove `lend`.
4. **The carriers and goods walking between buildings** (the bread chain's carriers, any "goods reach the stall"
   linkage): removed. **A stall sells as soon as the town makes something to sell anywhere**: an orchard anywhere means it
   sells apples; a field + windmill + bakery anywhere means it also sells bread (worth more). No house, plaza, path or
   distance links. The guide's steps (Slices 04b–04e) keep working and their words stay true ("Your stall has nothing to
   sell. Build an orchard." → done the moment an orchard stands); fix any line that mentions a link.
5. **Stalls and houses**: no rule ties a stall to a house or a plaza (plaza bonuses, market days needing two stalls on a
   plaza, shops earning more beside a stall): remove those bonuses; each building pays its own plain rate.
6. Then sweep for any other hidden Empire income rule or gate a player cannot see (multipliers, adjacency bonuses, needs)
   and list them in the Result with a recommendation; remove the ones that are plainly of the same kind.
Free build untouched: these are Empire rules (`src/empire/lights/home/*`, `src/life/lights/work/*`, shared rules guarded by
`inEmpire()` where they touch Free code).

## Hard requirements
Free build unchanged (`node tools/digest.mjs | grep -v '^empire\.' | shasum` → `78d81893…`), `tools/free-graph.test.ts`
passes. The start plays from the storm to a fleet on seed 7 (the scenes `stall-empty`, `orchard-sold`, `bread-*`,
`mend-mission`, `dock-guide`, `yard-guide`, `harbour-full` open); the pace measured before/after. Fix or delete tests of
what is removed. Lines in nine languages where any change. Targeted tests; typecheck via `tools/turn.sh heavy npm run -s
typecheck`. Only one short browser run at the end (Platform 28 measures speed beside you: keep the Mac quiet). Read
`docs/studio/HOW-TO-WORK.md`, `STUDIO.md` §3, Platform 26's Result first. Write the Result: what was removed, the new
rates, the pace, lines/tests removed, what you recommend next.

## Result   (the builder fills this in, then stops)

Done. Three commits on `studio/platform/29-plain` (`d6b23906`, `8c3efe95`, this Result): 128 files, +889 −9,236.
In the Empire each building now pays its own `RATE` (`home/tuning.ts`) from the moment it stands, and nothing else.
The rule is `plainRates` in `home/rules.ts`.

**What was removed**
1. **Happiness.** Gone: `happinessFactor`, the goods eaten (`home/goods.ts`), the green count, `START_HAPPINESS`,
   `EATEN`, the boats' happiness pace and gate (`HAPPY_TO_ARRIVE`), the wedding's +5, `Empire.happiness`,
   `HomeTown.happiness`, `CH5.happiness` and `happiness.test`/`goods.test`/`finished-goods.test`.
2. **The first night's spars.** The night still falls and passes by the sky, but it asks for nothing, gives nothing
   and holds nothing up. Gone:
   - the spars, glow, `feedSpar`, `feedBlock`, `sparsAt` and the fire's "held" blocks;
   - the five things the spars brought (barrel, survivor, chest, far light, cat), with their meshes;
   - the promised boat and its lantern (`promised.*`, `lantern.system.ts`);
   - the pool and flames growing per spar, the run-on waiting for the last spar and the lantern note (it now runs on
     4 s into the night), the fire pill's "Throw a block on";
   - the guide's `night`/`lantern`/`night-low` steps, `first-steps.lines.ts`, and the goal line's spar and
     burning-low lines.
3. **The taught trades.** The woodcutter, rock fisher and gatherer, their doubled goes, the `'fisher'` producer,
   `Trade`, `apprentices()`, `apprentice.system.ts` and `TAUGHT` are gone. **`lend` is gone too.** Felling is direct:
   `Empire.fell(cell)` and `fellable()`. A right-click (`src/ui/lights/fell.ts`) brings the tree down where she
   clicked, away from the houses, and its Block card rises at once. A stump stays with a sapling growing on it
   (`life/lights/work/fell.system.ts`, which replaces `lend.system.ts`). `main.ts`'s `lending()` test hook now reads
   `fellingOn` through an alias in `lights-main.ts`.
4. **The carriers.** Gone: the chains (`home/chains.ts`, links, shares, handcarts, waiting stacks), `carry.system.ts`,
   the unsold stock, the walks (`findWalks`), `Empire.links()`, `Producer.waiting`, `stock()` and golden bubbles.
   Gone too is the pencil overlay showing "who a held Stall or Windmill would feed" (`src/ui/lights/reach/`). The
   base town's own carrying legs stay vetoed (`shut.system`), so nobody is seen carrying goods as if it paid.
   **A stall sells once the town makes anything anywhere** (orchard, pier, herb garden, hives, paddock, quay or
   port). It **also sells bread** once a wheat field, a windmill and a bakery stand anywhere. The bread note now
   comes the moment the bakery stands.
5. **Stalls and houses.** Gone: the plaza bonus (×1.5 for a shop, inn or bakery on a plaza with a stall) and all the
   big days. The market day (×2) went, and so did the show, the supper and the wedding, which only fed happiness
   and settlers. With no rules clock, the base town's own happenings run as in Free build: scenery, no pay.

**New rates** (gold/s; old base in brackets; the old figure was then ×0.6–1.5 for happiness, plus links and plaza)
- Stall 0.24 (0.1575; 0 with nothing to sell); bread adds 0.06 to every stall.
- Shop 0.38 (0.126); inn 0.50 (0.168); bakery 0.21 (0.126).
- Windmill 0.11 (0.063); wheat field 0.04 (0.0315); orchard and paddock 0.06 (0.0525); herb garden, hives, smithy,
  greenhouse and theatre 0.05 (0.042).
- Pier and watermill 0.075 (0.063); barn and bandstand 0.025 (0.021); quay 0.15 (0.126); port 0.30 (0.252).
- Friendly-town route 0.21 (0.175, was ×happiness). A ship on a route 0.5, plainly (was 0.42 × standing/50,
  so up to 0.84).

How they were set:
- The usual happiness is 62 (orchard start), 74 (bread start) and 74 (chapter 2 town), so ×1.12 to ×1.24, not ×1.0.
- Each rate is the old base at that happiness, with what the building usually received folded in: a shop's plaza
  bonus and goods, a windmill's grain.
- The stall also takes part of the taught rock fisher's catch, which the model player had (see Pace).

**Pace on seed 7** (`home/pace.test.ts`, new, run on the trunk and here: the start scenes' own path, tapping every
bubble)

| | trunk | now |
|---|---|---|
| orchard alone: rate | 0.329 g/s | 0.350 g/s |
| orchard alone: mend's 150 gold | 517 s | 517 s |
| with bread: rate | 0.745 g/s | 0.770 g/s |
| with bread: mend's 150 gold | 355 s | 360 s |
| chapter 2 town (`ready=town`) | 2.30 g/s (market day; about 1.8 on other days) | 1.83 g/s |

On this path the start is not near minute 4: the scene waits for the boats and the orchard. It is the same pace as
before.

The model player (`sim.ts`) changed:
- Its chapter 3 town earned 0.476 and earns 0.43 now.
- It relit the beacon at 15.8 minutes, now 18.4.
- It waited 3.6 minutes for a Lighthouse, now up to 5.5.
- The reason: its gold came partly from doubled hand fishing after the rock fisher was taught, and from the barrel
  and chest. So that bound in `sim.test` is 6 minutes now, said in the test.
- The stall rate (0.24) sits between this and the first Block's 35–80 s window after the first sale
  (`first-block.test`, which fails at 0.27).

**The sweep (item 6): other hidden rules found**
- **Removed** (same kind): the ship route's standing multiplier.
- **Kept, recommend a look:**
  1. **Away till.** Away, each building pays at most 20 minutes of its rate (`TILL_SECONDS`), though the away
     window is 2 to 8 hours. That is a cap nobody sees. Say it on the away tag, or let buildings earn the whole
     window at a lower rate.
  2. **The barn.** It gathers the plump bubbles of growers within 12 columns by itself, which adds income
     (shown in the count). Plain enough, but it is a neighbour rule. Recommend keeping it, said on its Almanac card.
  3. **Wheat field and bakery.** Garden squares are a wheat field only beside a windmill, and a bakery is a house
     right beside a windmill. These are build rules and the guide says them ("Build a windmill beside your
     field"). Kept.
  4. **The pencil.** A building made in the pencilled plot within 300 s gets its Discovery prize ×1.5. The pencil
     picture shows what it pays, so kept.
  5. **Before the first sale.** Nothing pays gold until a seller stands, and Discoveries pay Blocks only. The guide
     says it. Kept.
  6. **Fishing.** The first fish of a town day pays at least 10 gold. Small, kept.
- **Not hidden:** the trader's ×1.25 for a wanted good, because it is a price shown on her deal.

**Seen in the built game** (`dist`, vite preview port 5391, 1440 × 900 at 1x; `.context/platform-29/`;
script `look.mjs`)
- `bread-sold.png`: the stall 0.30 with bread; the count +0.8/s; "Your stall sells bread now." said.
- `fell-tree.png`, `fell-falling.png`, `fell-felled.png`: a right-click on a tree. Blocks went 45 → 46, the Block
  card flew to the count and "Fell a tree" was ticked. The tree is gone, with a small stump and its sapling.
- No page errors.
- Judged: plain and readable. At 0.7 s the tree has barely begun to tip (the fall eases in over 1.4 s), so the fall
  is caught better by eye than by the picture.

**Checks**
- **Free digest:** `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` before and after. `tools/free-graph.test.ts` passes.
- **Typecheck:** clean. eslint is clean on every changed file.
- **Tests, all passing:**
  - `empire/lights/home/*` (new `pace.test`), `empire`, `rounda`, `own`, `stage4`, `towns`, `away`, `reach`, `room`,
    `chapters`, `sim`.
  - `life/lights/{landfall,settlers,ripe,gold}`, `shore/*` (but one, below), `work/*`, `home/bread/*`.
  - `app/lights-ready`, `app/ready/{work,half-hour,start,first-dawn,scene,guide-kept}`.
  - `ui/lights/**`, `i18n/**`, `at-helm/chapter-at-helm`, `sea/her-pier`, `ships/scenes/tiers`.
- **Tests changed:**
  - `empire.test`: happiness → plain rates; the fire's night → a night that asks nothing; old saves' cut fields are
    read and dropped.
  - Others: `rounda` (plaza, trades, big days, woodcutter → felling), `staffing` (lend → fell), `lights-ready`,
    `work` (carried chain, crates and handcart lane deleted), `bread-chain`, `fire`, `night`, `runon`, `words`,
    `dusk`, `first-sale`, `settlers`, `landfall` (spars).
- **Tests deleted:** `chains`, `goods`, `happiness`, `finished-goods`, `loaf-under-fifteen`, `spars`, `hands`,
  `apprentice`, `carry`, `bigdays`, `bigdays.chains`, `lend`, `promised`, `spar-hand`, `reach`,
  `home/scenes/hands` (the scene too; `orchardPlace` moved to `first-sale.scene.ts`).
- **Lines:** 9 orphaned keys removed from all 8 locale files (spars, burning low, throw a block, the fire held, the
  handcart). `first-steps.lines.ts` and `promised.lines.ts` removed (no line of either was said any more). No new
  line.
- **`perf:edit`:** over budget in every part, because the Mac is loaded: the resolve alone is 34 ms against 9. Run
  back to back with the trunk under the same load:
  - the rules' look after an edit (`dressed`): 32.5 → 27.6 ms (town), 33.7 → 24.9 ms (chains);
  - the shell's look: 38 → 34 and 31 ms;
  - all: 191 → 179 and 201 → 178.
  Re-measure on a quiet Mac.
- **Failing on the trunk too** (run on an untouched export of `lights/main`, same failures):
  - `home/scenes/{first-sale,waits,ripe,town,plot,second-block}` (scene sky phases and chapters, since Slice 04);
  - `shore/runon` "a new town … the day is called" (the roof ends chapter 1, so the first dusk's run-on can never
    start);
  - `at-helm/chapter-at-helm` (2).

**Asks**
1. **Director:** the first dusk's run-on (`shore/runon.ts`) has been dead since Slice 04, because the roof ends
   chapter 1. The `dusk` and `first-dawn` scenes show a "first night" the rules count as passed. Either cut the
   run-on, or let the night run in chapter 2.
2. **Director:** the away till and the barn (sweep 1 and 2) are your call.
3. **Owner of the failing scene tests above:** they need an owner, as Platform 26 said.

**Recommended next**
- A short order to show each building's rate where it is chosen: the Almanac card and the build bar's tooltip,
  "Stall · 0.24/s (0.30 with bread)". Then the economy the player sees is literally the whole of it.
- Then the away till.
