# 03b people start from the first town                                             (core)
Model: Opus   Branch: studio/home/03b-people-from-the-first-town   From: lights/main once Platform 05 (prices) has merged
Worktree: /Users/yaoderek/conductor/workspaces/littlecity/prague/.context/wt-studio-home3b
Starts: when a slot is free. May run beside every order with a browser. Browser: no (the director takes the picture).

The part of order 03 that was left whole (read 03's "People start from the first town" item and its
Result first: this order is that item, with three names changed).

## What the player gets
A house on new ground over the water stays dark and empty until people can get there: by a bridge she
builds, or carried over in her boat. Settling a second shore is something she does, not something that
happens.

## Done when
- New people land only at the first town's pier. A home is **reached** when a walk leads from that pier
  to its door (bridges count). An unreached home stays empty and reports why.
- On the Empire (`src/empire/lights-api.ts`), with these names (03's `aboard` is taken by the
  lighthouses' load):
  - `embark(n: number): number` takes up to n people with no home onto a boat at the first town's pier;
    answers how many went.
  - `land(n: number, at: CellKey): number` sets down up to n of those carried at `at`; homes within 30
    steps on foot of that place count as reached from then on; answers how many came ashore.
  - `carried(): number`, how many are on the boat now.
  - `unreached(): readonly { home: number; at: CellKey; why: 'no-walk' }[]`.
- Nobody already living in a home is moved or lost: an old save with homes over the water keeps the
  people it has (those homes count as reached from the day the save was made), and loads without a throw
  from every fixture under `src/empire/lights/**/fixtures/`.
- Kept in the save (who is carried, which places were landed at), read so a missing or broken part never
  throws.
- Tests in `src/empire/lights/goods.test.ts` or a new file beside it: houses over the water stay empty;
  filled once a bridge joins; filled by `embark` and `land` without it; the old-save case above.
- A prepared scene `over-the-water` (`src/life/lights/home/scenes/over-the-water.scene.ts`, from `town`):
  four empty houses on the island across the channel, the boat at the pier, 8 people with no home. Its
  test opens it as the shell does and holds `unreached().length === 4`.
- Targeted tests pass (`src/empire/lights`, `src/life/lights/home`, `src/app`); typecheck and eslint clean
  on your files; the Free build line unchanged. "reached" is already in the glossary.

## Yours to touch
`src/empire/lights/home/**`, the Home section of `src/empire/lights-api.ts` (added only), the new scene
and tests. The pacing simulator must still pass its chapter 1 to 3 groups; if its model player now needs
to carry people, say so under Asks and do not edit it.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/home.md` above the Log. Order 03 (the item and the
Result). `src/empire/lights/home/goods.ts` (how "steps on foot" is walked today: use the same walk).

## Not in this order
Anything on screen: the boat taking people aboard and setting them down is Sea's order 09. Traders.

## Result   (the builder fills this in, then stops)

Built on `studio/home/03b-people-from-the-first-town` from trunk `b88545bc`.

**Done**
- New people land only at the first town's pier. A home is reached when a walk leads from the pier to its door. The pier is found from the fire, or from `landingAt()` before a fire is lit. Bridges, docks and stairs count; water and cliffs do not. The town's people fill the reached homes in build order. An unreached home stays empty, and the people it would hold wait at the pier with no home. The rules are in `src/empire/lights/home/reach.ts`, wired into `rules.ts` (eatenNow, restaff) and `lend.ts` (free people come from the filled homes). Tests in `src/empire/lights/reach.test.ts`:
  - "houses over the water stay empty and report why"
  - "filled once a bridge joins the two shores"
- `embark(n)`, `land(n, at)`, `carrying()` and `unreached()` are on the Empire. `land` answers 0 with nobody aboard, or with no ground within 3 columns of `at`. Every home within 30 steps on foot of a place landed at counts as reached from then on. Tests:
  - "filled by embark and land without a bridge"
  - "carried people are kept in the save; land answers 0 …"
- Old saves keep every person they had. A save with play behind it and no `reach` has each lived-in home that no walk reaches counted as a place landed at, at its first look with a walking graph. Every fixture under `src/empire/lights/**/fixtures/` loads without a throw, keeps its people and carries nobody. A broken `reach` part never throws. Tests:
  - "an old save … keeps every person it had"
  - "a new home built across the water after the keeping still waits for a walk"
  - "every saved fixture loads …"
- The save keeps who is carried and where people landed, in `s.content['@home'].reach = {landed, carried}`. It is written only once it matters, so an untouched save stays untouched (`content.test.ts`).
- Scene `?empire=new&ready=over-the-water` (`src/life/lights/home/scenes/over-the-water.scene.ts`): the `town` scene, then an island four squares out across a channel with four empty cottages, and 8 people with no home. Its test `over-the-water.test.ts` opens the scene as the shell does and holds `unreached().length === 4`; `embark(8)` and `land` then fill the cottages.
- Checks:
  - Targeted tests pass: `src/empire/lights` and `src/app` (49 files, 385 tests), `src/life/lights/home`, and every sim "chapter" group (16).
  - tsc and eslint are clean on my files.
  - The Free digest prints `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.

**Not done**
- Nothing on screen. The boat is not drawn taking people aboard or setting them down, and no line tells the player why a home is dark. That is Sea 09, or a later Home order. No new player text, so no `*.lines.ts` changes.

**Names other areas call**
- On the Empire (`lights-api.ts`):
  - `embark(n): number`
  - `land(n, at: CellKey): number`
  - `carrying(): number`
  - `unreached(): readonly Unreached[]`
  - `interface Unreached { home; at; why: 'no-walk' }`
- In `home/tuning.ts`:
  - `LANDED_REACH = 30`
  - `LANDING_NEAR = 3`

**Traps**
- The order's `carried()` is named `carrying()`. `carried(id, stop)` is already the gathering call.
- `e.people`, `ctx.awake()` and the boats still count the people waiting with no home and the people aboard. Boats come until every home, reached or not, has someone for it. Only the homes' own people (`homeTowns().people`, workers, lending) follow the reach.
- A home on a cliff with no stairs now stays empty, as does one on an island. A home whose door has no walk of its own steps out at any walk within 3 columns and 3 levels of its door.
- Between an edit and its dressing there is no walking graph. The last answer stands, and a new home counts as reached until the dressing comes.
- A save is old when `played > 0` and it has no `reach`. A new game has `played === 0`.
- The scene's island and its 8 people are WRITTEN: the island is raised with the land tools, and the people are put into the save.

**Asks**
- Sea 09: draw the boat taking people aboard at the pier (`embark`) and setting them down (`land`), and say why a home is dark (`unreached()[i].why`).
- Pacing: the sim's model player builds no homes across water, so chapters 1–3 pass as they are. If it ever does, it must bridge or carry people first.
- Director: take the picture of `?empire=new&ready=over-the-water`.
- `npm run perf:edit`, chains dressed:
  - On this branch: 3.99 to 4.06 ms, budget 4. The town scene is within budget.
  - Trunk `b88545bc` on the same machine: 3.55 to 3.74 ms.
  - The reach work costs about 0.2 to 0.4 ms an edit. It runs once per walking graph, plus a small lookup for homes whose door has no walk of its own.
  - It is right at the line. A busy machine pushes it over.
