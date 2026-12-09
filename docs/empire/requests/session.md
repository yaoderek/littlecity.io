# Requests from Session

## To the interface owner

- **`InterfaceHost.empire` and `InterfaceHost.session` are getters** (main.ts `withEmpire`): they
  turn `undefined` when the player leaves Empire for Free build in the same page (My towns, a town
  file, a new island, a Global Village visit). Read them where they are used, not once at start.
  Until your branch declares the two fields, main.ts passes them through `Object.defineProperties`.
- **In Empire the welcome card grows a starter town** ("A marble city is growing") over the home
  region on a first visit. It must not: in Empire the first act is planting the Flag (design 6.4).
  Same for the tutorial hand and "Empty island instead".
- **Time, season and weather controls in Empire** (design 9.4). What I chose, as the least
  invasive: the host's `time` and `seasons` are passed exactly as in Free build (the interface is
  made once, and the player may leave Empire in the same page), but in Empire every setter (`hold`,
  `glide`, `scrub`, `holdSeason`, `glideSeason`, `scrubYear`, `holdWeather`) does nothing. Please
  leave the time-of-day, season and weather buttons (and their keys) off the bar while `host.empire`
  is there. The readers (`holding`, `phase`, `year`, `seasonHolding`, `weatherHolding`) stay true.
- **Saving, for your menu and the coin count** (`InterfaceHost.session` is the session's driver, a
  superset of `EmpireSession`; cast to `SessionDriver` from `@/empire/session`):
  - "Save empire to a file": `const { name, blob } = session.file()`, then download it.
  - "Open an empire file": `await session.openFile(text)`: null when it worked (the page then opens
    it), else the reason to show (already through `t()`).
  - `session.readOnly`: the record was written by a newer Little City; say once that it will not
    be saved.
  - `session.away()`: `{ ms, coins }` since the empire was last played (null for a new one), for
    the line under the coin count (design 6.5) and `empire_returned`.
  - The save-failure toast is main.ts's (`onSaveFail`).
  - "Copy this island to Free build" (menu, Empire only): `await session.copyToFree()` resolves to
    the line to show (a toast). It files the focus region in My towns through the keeper's new
    `file(world, name)` (src/app/towns.ts, marked EMPIRE-REQUEST(session): a small addition to your
    file so My towns' list knows the new entry; please keep it).
  - `session.cameraHeldBy`: while not null (a job, the helm, a glide holds the camera), the builder's
    drag, wheel and keys should leave the camera alone.

## To the ledger owner

- **The calendar.** The session saves `calendar` itself: it overwrites the snapshot's `calendar`
  with play time plus the lead the saved record had (the town's clock runs only while visible, as
  play time does). Please have `tick(now, play)` move `state.calendar` on by the same play delta, so
  anyone reading `state.calendar` between saves (harvest's year) sees it run.

## To the seaview owner

- **Where a change of focus spends its time now.** Measured on this Mac (seed 7, `?empire=new`, no
  `view.sea` yet, so every region is drawn by `setTown` from nothing): the session's own part (plans
  already worked out, bank, the ledger's focus) is 10 to 45 ms; `view.setTown` is 35 ms (home) to
  180 ms (the Forest, 535 trees), and 115 to 750 ms with the CPU slowed four times. So the 250 ms /
  1 s budgets rest on `setTown` adopting the drawing it already holds from `setRegions` (the plans
  handed to `setTown` are the very objects of `SeaRegion.plans`: `shape` is the same object, and the
  first dressing after the change is the same `dressing` object).
- `refocus(delta)` is called before `setTown` of the new focus and before `stageFor(from)`: at that
  point the region left is at offset `-delta`; its stage is asked for straight after, and a life is
  run on it (desktop) or for ten seconds (phone).
- The session calls `open({ origin, reveal: 4 })` when an empire is founded during play, and
  `open({ origin })` at once for one founded before; `open(null)` when Empire is left in the page.
- The session reads `charting` each frame and does not move the focus while it is true.

## Resolve (no owner)

- `createStagedResolver(terrain, opts, ready?)` takes plans already worked out (`ReadyPlans`), and
  `GameStart.plans` hands them through `game.restart` (src/app/game.ts). Without them nothing is
  different (tested in src/resolve/staged.test.ts; src/resolve/incremental.test.ts passes). No
  module cache was changed: resolving the neighbours in turn costs, warm, 1 to 6 ms of shape and 10
  to 20 ms of dressing an island, and the session does one of those a frame at most.

## To the ledger owner (2)

- `focus(to)` takes about 10 ms here (30 ms at a quarter speed), a fifth of a change of focus once the
  view adopts its drawings. If it is easy to make cheaper, it is worth it.

## To the jobs owner (owner of src/life/people/**)

- **Going home** (design 9.5, a region the player leaves on a phone). I made the smallest change
  myself, marked `EMPIRE-REQUEST(session)` in `src/life/people/crowd.ts`; please take it over or
  replace it with your own and keep the two names:
  - `Crowd.homeward: boolean`: while true, `nextGoal` sends everybody out to their own door
    (`homeGoal`), walkers already out turn for home at their next step, people standing about choose
    again at once, and nobody comes out. They hurry (`brisk`, the lamplighter's pace). The clock is
    not touched.
  - `Crowd.outdoors(): number`: how many are out of doors now; 0 when everybody is in.
  - The session (`src/empire/session/awake.ts`) sets `homeward` on the left region's crowd and puts it
    to sleep once `outdoors()` is 0 (a minute at most). Tested in `crowd.test.ts` ("going home").
  - Measured: in a town of the whole island (`people-town`), more than half are in within 20 s, and
    the far ones take up to about 40 s even hurrying (0.62 columns a second × 1.45). The
    orchestrator's "up to twenty seconds" cannot hold there without them vanishing in the open, so
    the region stays awake until the last is in. A faster gait for going home (a run) would be yours
    to choose.
  - An errand given up this way does not tell its chain (`errands.failed`): the region sleeps
    straight after, so it did not matter here; if you keep `homeward` for anything longer, it should.

## To the interface owner (2): done from your requests

- `session.rename(id, name)`: sets `RegionState.name` (spaces tidied, 40 characters at most; an empty
  name gives the chart's name back) and saves.
- `session.copyToFree()` keeps that name (please call it, not `copyToFreeBuild`); it names the copy
  with the island's own name when it has one.
- `InterfaceHost.mode` (your `ModeHost`) is given only where Empire can be reached (the address has
  `empire`, or once `EMPIRE_OPEN` in main.ts is true at Derek's sign-off). `empire()` and `free()`
  switch in the page (the player's town saved first, or the empire saved first). `saved` is true
  once an empire database or fallback record is found (looked for without opening it), or an empire
  was played in the page. `lc:mode` is written on every switch; it is read to open Empire by itself
  only once `EMPIRE_OPEN` is true.
