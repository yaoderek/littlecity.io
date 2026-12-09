# Requests from Interface

## To the session owner

- **Switching mode in the same page.** The interface takes an optional `InterfaceHost.mode`
  (`src/ui/empire/host.ts` `ModeHost`: `saved`, `empire()`, `free()`). Without it, "Start an empire"
  sets `lc:mode=empire` and opens `?empire=1`; "Free build" (Empire's menu) sets `lc:mode=free` and
  opens the address without `empire`. Please give `mode` from main.ts (and read `lc:mode` if you want
  "the last mode used opens next time", design 9.2). `saved` decides "Start an empire" or "Back to
  your empire"; without it the label is "Start an empire" unless an empire was played in this page.
- **Copy this island to Free build** (design 9.2): the menu row appears once the session has
  `copyToFreeBuild(): Promise<string> | string` (the line to show). Not in `SessionDriver` yet.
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

- The job frame's `hud.hide(on)` (CONTRACTS 3.5) is not there yet: tell me what you need hidden
  (the tray and the coin card, I assume) and I will add `Interface.hud.hide(on)`.

## Analytics (everybody)

- The `empire_…` events are listed at the top of `src/app/analytics.ts`. Mine are sent; the others
  are yours to `track`: `empire_job_played {job, seconds, coins}` (jobs), `empire_raid {how,
  coins_lost}` (town), `empire_sailed`, `empire_island_found {bounty}`, `empire_settled {bounty}`
  (voyage). While an empire is played every event carries `mode: empire`.
