# The board

Kept by the director. Updated whenever something starts, finishes, merges or is decided. Under 80 lines;
finished phases move to `LOG.md`.

## Now

- **Phase 0, Ground: done.** Order 05: agent files in `docs/studio/agents/` (`studio-lead`, `-core`,
  `-card` at 100K); the director stays at 200K (`STUDIO.md` section 7, "Context by role"). See `LOG.md`.
- **Phase 1, the cores.**
  - **Sea.** Core decided (`areas/sea.md`). 02 lamp rules **merged** (`b9073cb8`): lit water, the lamp's
    reach, nothing turns her back, gold to mend, kit for gold, any ship at the helm, foundering in the rules
    (off until 05), `nextLighthouse()`. **03 the-sea-seen running** (`studio/sea/03-the-sea-seen`,
    `wt-studio-sea3`, Fable, browser, port 5307). **06 shipyard running** (`wt-studio-sea6`, Opus, browser,
    port 5308). Queue: 03 ∥ 06 → 04 → 05 → 07 ∥ 08, then 09 settlers aboard and ashore (Home's ask).
  - **Home.** Core decided by the survey (`areas/home.md`), merged `b0207492`; orders 02 to 08. I split 02:
    **02 the rules running** (`studio/home/02-by-hand-and-ideas`, `wt-studio-home2`, Opus, no browser),
    then 02b seen (browser). Queue: 02 → (02b ∥ 03) → 04 → 05 → 06 → (07 ∥ 08). Keep
    `wt-studio-home/.context/survey/` (pictures; order 04 needs the broken seed's profile `prof-a`).
  - **Lighthouses** (mine, `areas/lighthouses.md`). Chain decided, survey merged; orders 02 to 06.
    **02 the chain running** (`studio/lighthouses/02-the-chain`, `wt-studio-lh2`, Opus, no browser).
    Queue: 02 → (03 ∥ 04, 04 also after Sea 03 and 04) → 05 → 06. Numbers 4 to 10 wait on Fighting, Neighbours.
- Nothing waiting to merge. Derek's local preview (port 5198) is at `b9073cb8`; the dev site
  https://yaoderek.github.io/littlecity-dev/ is at `38844466` (old).

## Next (in order)

1. Home 02 returns: read the Result, merge, checks; start 02b when a browser is free, 03 beside it.
2. Sea 03 returns: look at every picture for warmth (never grey), merge, **publish the dev site and send
   Derek the prepared links** (`ready=dark`, `heavy`, `driftwood`), then start Sea 04.
3. Lighthouses 02 returns: merge (it rewrites Sea's `nextLighthouse`, `beaconPrice`, `relight`), start 03.
4. Fighting's first sea order straight after Sea 04: `src/life/lights/sea/acts/gun.act.ts`, the `foe` mark,
   `guns` on a ship. Waiting on it: the bandit sloop, the sea serpent. Fighting's survey once Home's cores
   are building.
5. Small, for a fix card: the driftwood log is small from the helm; a helper in
   `src/life/lights/sea/start.ts` for a passing line on the sea pill (asked by platform 04).

## Waiting on Derek

Nothing blocks. Lower stakes, unanswered: whether the dev site should send analytics (it sends none); his
yes for the walkers change and the sound fix in Free build before any deploy (`STUDIO.md` section 3,
rule 2); whether he wants the director's window at 400K (his to set; `/autocompact` raises it for every chat on that model).

To confirm when he next plays, not before: gold appearing only at the first sale, the harvest mini-game
going with felling and fishing, "The town asks" card giving way to the almanac (Home's core); hours (my pick 10–12 over five or more days); fleet command
from the view above with one helm takeable; blocks already cost gold (55, then 10% dearer each) and whether
that is the cost he meant.

## Parked (do not start without a reason)

- Mine, when Home 03 lands: re-read every price set against the old gold rate (ships, kit, the 900
  beacon) against 03's table; one thing per new lit ground that home cannot make (a reason to settle).
- A ship setting out stalls one frame 60–100 ms: `planDeparture` in `src/rules/life/ship-routes.ts` builds
  the sea graph in one frame. Build it once per world or spread it. A Platform fix order, after order 04.
- 180–230 ms frames while a scene opens: not looked into.
- The interrupted raid fix on `lights/3-defence-b` (WIP, unchecked): input for Fighting's first order.
- Joining the battle to the real Red Sails fort: Phase 3. The seams are listed in
  `docs/lights/requests/battle.md` and `nations.md`.
- Screens for the fort, the barracks and "Send the fleet": Phase 3.
- The cosy moments not yet built (the trader's crew ashore, the light that answers, birds ahead of the bow,
  the night watchman, noon at the yard): cards, once their areas' cores pass.
- Sound, the phone pass, the full suite: Phase 5, though a quick listen by Derek earlier would be cheap.

## Agent runs so far (tell Derek the count at each gate)

| Phase | Lead runs | Core | Cards | Fix | Notes |
|---|---|---|---|---|---|
| 0 Ground | 0 | 2 | 0 | 1 | 03 split, 04 content by name (core), 02 freeze (fix), Opus. 01 robot stopped after ~3 turns |
| 1 Cores | 3 | 5 | 0 | 0 | Sea, Home, Lighthouses surveys (Fable); Sea 02, 06, Home 02, Lighthouses 02 (Opus), Sea 03 (Fable) |

## Decisions (newest first)

- 2026-12-13, Derek: no robot player, "that could just be me"; "build first, and I'll test and refine". He
  is the playtester and does not want to be the bottleneck: gates are pings, surveys and cores start now.
- 2026-12-13, Derek: the campaign, start to end (`STUDIO.md` section 9): the wreck in a storm; blocks then
  gold; combinations and goods; out to sea; friendly towns that can join for a price; raids; a chain of
  guarded lighthouses, each won differently; shipyard and simple fleet command; the Great Lighthouse as the
  boss fight; play goes on after. Third person everywhere.
- 2026-12-13, director: ten lighthouses and the Great one, lowest dead number is next, a second offered
  from the fourth on; the placed piece is called a beacon (`areas/lighthouses.md`, Log).
- 2026-12-13, director: Home's order 02 split into rules (02) and seen (02b): too much for one run.
- 2026-12-13, director: the lesser lighthouse is the campaign's unit and a slot of its own; first-person
  felling and fishing are deleted; the ship's gun is built once, straight after the Sea core.
