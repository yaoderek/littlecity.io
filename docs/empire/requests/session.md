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

- **Measured on the real `view.sea`** (seed 7, home's three neighbour islands inked, their drawings
  built): every change of focus adopts the drawing; `setTown` takes 0.6 to 2.6 ms. A change of focus
  (the session's whole call) / to the next frame drawn:

  | to | this Mac | CPU slowed 4× |
  |---|---|---|
  | a small island (The Fertile Plain), first time | 37 / 72 ms | 161 / 271 ms |
  | home | 7–9 / 23–45 ms | 27–50 / 81–134 ms |
  | the Forest (535 trees), first time | 20 / 42 ms | 70 / 204 ms |
  | the Forest again | 7 / 26 ms | 28 / 74 ms |

  Inside both budgets. A region not inked is mist and has no drawing, so a focus moved onto one
  draws it from nothing (the session moves there only when the player does: a ship, the eye).
- `refocus(delta)` is now called after the old focus's life has been disposed and before `setTown`
  (a life disposing still has its town: the "small-bird … no town yet" error came from birds flying
  off after `refocus` had parked the focus).
- Pictures in `.context/empire-session/` (not committed): the reveal (1, 2, 3 s after the Flag), the
  sea open, home with its three neighbours (zoom 0.5 and 0.3), the chart (zoom 0.12 and 0.05).
  What I saw, for you to judge: the reveal reads as the slab's pencilled outline fading over a pale
  mist rather than an edge washing away; the uninked sea around home is a pale, foggy white-blue
  (correct, but it makes the first minutes look washed out); the chart is lovely; at zoom 0.12 a
  sea serpent sits under the HUD at the bottom right.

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

## Settled at the integration (feat/empire, 2026-12-09)

- Every request here is done by its owner on the merged tree (welcome card, time controls, saving, calendar, homeward). `&raid=now` now calls the ledger's `debugRaidNow()`.
