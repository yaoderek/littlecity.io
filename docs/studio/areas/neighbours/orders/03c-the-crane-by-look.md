# 03c the container crane left out of the look            (card; by eye)
Model: Opus   Branch: studio/neighbours/03c-the-crane-by-look   From: lights/main at the commit that says "Survivor towns grown as before"
Starts: when the browser is free. Browser: yes, one short look. About 60 turns: stop at 80 whatever is left, with the
Result written.

## Why
Derek saw a container crane in a survivor town; it does not belong after the lights went out. Neighbours 03 removed
it by growing survivor towns with `planTown(..., { noPorts: true })`. That changed the world itself: every landing's
fingerprint moved and, on seed 5, Home's beacon, so an old save would load into a different world. The director
reverted it (`src/life/lights/towns/grow.ts` calls plain `planTown` again). The crane must now go from the look
only. The world, its blocks and its plan stay exactly as they are.

## Done when
- In the Empire, no container crane is drawn in any survivor town, and nothing of the container port that reads as
  modern is either: its container stacks, and no cargo ship (L38-F's freighter) calls there. Its quay, piers and
  sheds stay as built; a bare quay is fine.
- Done in what is drawn and run (the dressing the Empire is handed, or the port system's spawning), only in the
  Empire. Find where the shell hands the town's dressing to the renderer and the life systems (start from
  `src/app/lights.ts` `dressed`, and `src/life/port/port.system.ts`, which spawns each `port-crane` actor's moving
  pieces and its yard). Filtering the Empire's dressing of `port-crane` actors and `port-stack` props is the
  likely shape; choose what is smallest.
- These pass unchanged, with no fixture re-taken: `src/world/big/no-throw/001-010.test.ts`,
  `src/life/lights/opening/before.test.ts`, `src/world/big/lighthouses.test.ts`. The Free digest line is unchanged.
- `src/life/lights/towns/no-crane.test.ts` (which tests `noPorts` on the town maker) is replaced by a test that the
  Empire's drawn dressing for seeds 7 and 12 has no `port-crane` actor. Remove the `noPorts` option from
  `src/townmaker/index.ts` if nothing else uses it.
- A picture, `.context/neighbours-03c/haverstock.png`: seed 7's first survivor town from the sea (`ready=hail`),
  with no crane where 03's pictures showed one.

## Yours to touch
The Empire's dressing hand-over or the port system's Empire switch, `src/life/lights/towns/no-crane.test.ts`,
`src/townmaker/index.ts` (only to remove `noPorts`).

## Not in this order
Anything that changes what `generateEmpireWorld` makes. Piers, berths, the hail.

## Result (the builder fills this in, then stops)

**Done.** In the Empire a survivor town's quay is bare. No container crane is drawn or run, there are no container stacks
and no dock workers, and no cargo ship calls. The quay, piers, sheds and the other ships (galleon, cog) stay as they
are. The change is only in what is drawn and run. `generateEmpireWorld`, the plan and the dressing are untouched,
and so is the Free build: the digest still prints 78d81893f0ac28b8e2fbbaa8dc179c134e945fb1.
- `src/life/port/port.system.ts` is the port system's Empire switch. When `empireOf(stage)` is set, sync hides each
  `port-crane` actor's frame (`instance(id).setVisible(false)`; the renderer then never builds its mesh) and returns.
  So no Crane, Yard (the stacks) or DockWorkers is made.
- `src/life/ships/harbour.system.ts`: in the Empire, `ship-call` actors of variant `freighter` are left out of the
  calls, so no freighter is spawned. This file is outside "Yours to touch", but it is the smallest place for "no
  cargo ship calls". It is a two-line change of the same kind.
- `src/app/lights.ts` and main.ts are not touched.
- `src/townmaker/index.ts`: `noPorts` and `PORT_STEPS` are removed. Nothing else used them, and the step loop is
  back to its line from before 03.
- `src/life/lights/towns/no-crane.test.ts` is replaced. It resolves the Empire world of seeds 7 and 12 with the
  district resolver, as the game does, and runs the port and harbour systems with a fake Empire. It checks that no
  `port-crane` is left visible, there are no cranes or ports in port life, and no freighter is in the harbour. A
  third test runs the same dressing without the Empire and checks it still has cranes, so the first two cannot
  pass by accident.
- One wording point: the dressing still holds the `port-crane` actors, because the plan is unchanged. "No drawn
  port-crane" is tested as none left visible, not as none in the list.

**Not done.** Nothing that was asked.

**Picture.** `.context/neighbours-03c/haverstock.png` in the worktree (`?empire=new&ready=hail&seed=7`, 1440×900,
built game on `vite preview`). Haverstock's quay has its piers, the galleon and the cog, with no crane, no
container stacks and no freighter. No page errors.

**Tests run** (all pass):
- New file: `src/life/lights/towns/no-crane.test.ts`, 3 tests.
- The order's three: `src/world/big/no-throw/001-010.test.ts`, `src/life/lights/opening/before.test.ts` and
  `src/world/big/lighthouses.test.ts`, all unchanged, with no fixture re-taken.
- Other targeted tests: `src/life/port/*` (port, harm), `src/life/ships/ships.test.ts`,
  `src/townmaker/townmaker.test.ts` and `src/townmaker/kinds.test.ts`. Across these targeted files, 103 tests passed
  and 1 was skipped.
- `tsc --noEmit` is clean, and eslint is clean on the four changed files.

**Traps.**
- The switch reads `empireOf(stage)` on each sync, so the Empire must be set on the stage before the first
  `life.sync`. It is today: main.ts:808 `townPlays(...)` runs at boot. If that ever moves after the first sync, a
  crane made before it would stay, because the switch does not release cranes that already exist.
- The dev tuning panel's style re-sync (the renderer's `syncDressing`) re-shows every item without a life sync after
  it. A crane frame could reappear until the next `life.sync`, which comes after the camera moves about 32 cells.
  This is dev-only. Closing it fully would mean filtering the dressing in the resolver (districts.ts) behind an
  Empire flag from lights.ts.
- L38-F's `haunt-ship` sockets along the quay are still in the dressing. Nothing stands at them without a ship.

**Asks.** None needed. If the director prefers the freighter switch to live in the port's files only, it can move;
the harbour system was the one place calls become ships.

## After the merge (director, 2026-12-14)
Merged. The Free line unchanged; typecheck clean; eslint clean on the four files; towns, port, ships, townmaker,
opening/before and no-throw 001-010: 27 files, 161 passed. Seen on the preview: `.context/director/d-03c.png`
(`ready=hail`, seed 7), Haverstock's quay bare. The two `*.system.ts` edits are the director's leave (a few lines, an
Empire switch). grow.ts's note mended by me.
