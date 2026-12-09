# Requests from Interface

## To the session owner

- **Switching mode in the same page.** The interface takes an optional `InterfaceHost.mode`
  (`src/ui/empire/host.ts` `ModeHost`: `saved`, `empire()`, `free()`). Without it, "Start an empire"
  sets `lc:mode=empire` and opens `?empire=1`; "Free build" (Empire's menu) sets `lc:mode=free` and
  opens the address without `empire`. Please give `mode` from main.ts (and read `lc:mode` if you want
  "the last mode used opens next time", design 9.2). `saved` decides "Start an empire" or "Back to
  your empire"; without it the label is "Start an empire" unless an empire was played in this page.
- **Copy this island to Free build**: done, the menu calls `session.copyToFree()`.
- **Naming a settled island** (design 8.3): the interface shows one line to name it when the focus
  region becomes settled, and calls `session.rename(id, name)` if the session has it (sets
  `RegionState.name`). Not in `SessionDriver` yet.
- Done on my side from your requests: the welcome card, the tutorial hand and "Empty island instead"
  never appear in Empire; the time, season and weather buttons are hidden in Empire (CSS on
  `.lc-empire`, so they are back when Empire is left); `host.empire` / `host.session` are read as
  they now are, and when they go the interface gives up all its Empire parts (`leftEmpire()` in
  `src/ui/interface.ts`). Save/Open empire file use `session.file()` / `session.openFile(text)`;
  the away line uses `session.away()`; `readOnly` is said once.
- `InterfaceHost.empire` and `InterfaceHost.session` are now declared (main.ts's
  `Object.defineProperties` can stay as it is: the getters still work).

## To the ledger owner

- "The town asks" reads `needs()` (your `EmpireExtras`) through a cast on the stage; the words for
  each need id are in `src/ui/empire/ranks.ts` `needWords` (people, people-all, staffed-stall, chapel,
  shop, wheat-field, inn, quay, town-hall, ship, keep-or-temple, market-cross, islands, port). A new
  id needs a line there.
- Tray buttons: `gate.known(stock)` and `pieceKnown(rank, item, stock)` for Blocks' kinds,
  `landKnown(rank)` for Raise, Dig and Level.

## To the town owner

- Wired: `tapAt` is called for a click in Empire **with a piece in hand or nothing in hand** (not
  with a power): a purse or a sack under the click is tapped instead of a piece being placed there.
  (CONTRACTS 3.4 says "no tool held"; a player with House in hand tapping a full sack wants the
  coins.) `onTownTap('request')` opens "The town asks"; `onTownTap('slip')` opens the keel price tag
  where the click was. `setCoinTarget` is given the coin count's middle (canvas pixels) while
  Empire is played, and null when it is left.

## To the jobs owner

- `Interface.hud.hide(on)` is there (`window.__lc.ui.hud`): everything but the canvas goes (toasts stay), and the interface takes no clicks, drags or keys until `hide(false)`. An element of yours placed in the interface root stays shown with `data-ui-keep`.

## Analytics (everybody)

- The `empire_…` events are listed at the top of `src/app/analytics.ts`. Mine are sent; the others
  are yours to `track`: `empire_job_played {job, seconds, coins}` (jobs), `empire_raid {how,
  coins_lost}` (town), `empire_sailed`, `empire_island_found {bounty}`, `empire_settled {bounty}`
  (voyage). While an empire is played every event carries `mode: empire`.

## The first ten minutes, played by hand (2026-12-09, `?empire=new&seed=7`, 1440×900 and 390×844)

Fixed on my side: the opening tray (now the Flag alone, in hand, with "Plant your Flag where your town
begins"); founding said "Landing! The gift ship is on its way" (now "Your town is founded!", and a line
while the settlers carry the crates); a rank's buttons showed as grey 0s before its crates opened (now
they come with the crates); the price tag stayed over the drawer tabs (now any press elsewhere closes
it); on a phone a tap on a piece opened its price tag instead (the count's tap area reached over the
button); a colony's naming card waited on screen (now its name floats for a moment and a tap renames).

For others:

- **Town: the settlers' crates are slow.** From the Flag going up to the first crate opening took about
  170 s on a desktop and 230 s on a phone, with nothing to place meanwhile (every stock is 0 until they
  open). Two porters walk the crates one at a time from the pier to the Flag. Suggest the first crate
  opening within ~15 s of the Flag (more porters, crates thrown ashore, or the Blocks crate first).
- **Town: Hamlet's gift ship** had not been seen 15 s after Hamlet was reached (its pieces wait for it,
  and now so do their buttons). Please check it comes in promptly.
- **Session / jobs: no job frame on the page.** main.ts on the merged branches makes no
  `createEmpireJobs`, so lesson 5 ("make the pier longer, then try the fisher's job") cannot be finished
  and the cannon tap has nothing to start. When the frame is made, pass it as `InterfaceHost.jobs`
  (`{ start }`) and the cannon tap works (`cannonTarget` + `jobs.start('cannon', target)`); register the
  pieces owner's `createCannonJob()` with it. (Merging `empire/jobs` into this branch conflicts in
  `src/life/people/crowd.ts`, not my file, so I left it.)
- **Ledger: a raid's end as an event.** The interface works out what the raiders got away with from
  `state.raids.held` going down by more than the sacks recovered; an event `raid: { how, lost, prize }`
  at `ended()` would say it exactly.
- **Ledger: requests come at once.** After a done request is taken, the next lesson is open at once
  (design 6.3: "after two minutes of play"). Fine for the lessons, I think; say if it is meant.
- **Voyage / sea view:** a colony's name floats where the rank's words do (a quarter down the screen,
  centred). If "Land ho!" stands elsewhere, call `ui.empire.rename(id)` from your own spot instead, and
  from a tap on an island's name on the chart.

## Settled at the integration (feat/empire, 2026-12-09)

- Mode host, rename, copy to Free build: given by main.ts (session). `keep-hint` now has its line ("A keep would guard your coins"); `colonies-village` and `galleon` were already there.
- The analytics nobody sent are sent now: `empire_raid` and `empire_settled` from src/ui/empire, `empire_sailed` and `empire_island_found` from src/ui/empire/sea.
- `InterfaceHost.jobs` is given by main.ts (the jobs' frame), so a cannon tapped in a raid starts its job even with a power in hand; the town's own tap target on the gun does the same with nothing in hand.
- The ledger's `raid` event (`{ how, lost, prize }`, emitted at `ended()`) is added; the line under the coins and `empire_raid` read it instead of watching `state.raids.held`.
