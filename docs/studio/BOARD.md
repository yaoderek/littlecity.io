# The board

Kept by the director. Updated whenever something starts, finishes, merges or is decided. Under 80 lines;
finished phases move to `LOG.md`.

## Now

- **Phase 0, Ground: done.** Agent files in `docs/studio/agents/`; the director stays at 200K. See `LOG.md`.
- **Phase 1, the cores.** Four agents running, two with a browser (the limit).
  - **Sea.** Core decided (`areas/sea.md`). 02 lamp rules merged (`b9073cb8`). **03 the-sea-seen running**
    (`wt-studio-sea3`, Fable, browser, port 5307). 06 shipyard merged as a half (`040a92d9`): the yard
    of four pieces, its card, the growing hull. Written: 06b berths used, 06c the ship's card.
    Queue: 03 → 04 → 06b → 05 → 07 ∥ 08, 06c, then 09 settlers aboard and ashore (Home's ask).
  - **Home.** Core decided (`areas/home.md`). 02 the rules merged (`4b889e26`). **02b hands seen running**
    (`studio/home/02b-hands-seen`, `wt-studio-home2b`, Opus, browser, port 5309). **03 what goods are
    for running** (`studio/home/03-what-goods-are-for`, `wt-studio-home3`, Opus, no browser: I take its
    pictures after the merge). Queue: (02b ∥ 03) → 04 → 05 → 06 → (07 ∥ 08). Until 02b merges a fresh
    start is half changed (first-person jobs still there). Keep `wt-studio-home/.context/survey/`.
  - **Lighthouses** (mine, `areas/lighthouses.md`). Chain decided, survey merged; orders 02 to 06.
    **02 the chain running** (`studio/lighthouses/02-the-chain`, `wt-studio-lh2`, Opus, no browser).
    Queue: 02 → (03 ∥ 04, 04 also after Sea 03 and 04) → 05 → 06. Numbers 4 to 10 wait on Fighting, Neighbours.
- Nothing waiting to merge. Derek's local preview (port 5198) is at `040a92d9` (`ready=shipyard` seen);
  the dev site https://yaoderek.github.io/littlecity-dev/ is at `38844466` (old).

## Next (in order)

1. Sea 03 returns: look at every picture for warmth (never grey), merge, **publish the dev site and send
   Derek the prepared links** (`ready=dark`, `heavy`, `driftwood`, `shipyard`), then start Sea 04.
2. Home 02b returns: look at its pictures, merge, checks, start Home 04 (Fable, browser).
3. Home 03 returns: merge, take its pictures, re-read every price against its gold table.
4. Lighthouses 02 returns: merge (it rewrites Sea's `nextLighthouse`, `beaconPrice`, `relight`), start 03.
5. Fighting's and Neighbours' surveys are written (`areas/<area>/orders/01-survey.md`, Fable, browser):
   Fighting's takes the next free browser after Sea 04 and Home 04 start, Neighbours' after Home 03
   merges. Fighting's order 02 will be the ship's gun (the bandit sloop and sea serpent wait on it).
6. Small, for a fix card: the driftwood log is small from the helm; a helper in
   `src/life/lights/sea/start.ts` for a passing line on the sea pill; the bar's last price is clipped.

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
  the sea graph in one frame. Build it once per world or spread it. A Platform fix order. Also not looked
  into: 180–230 ms frames while a scene opens.
- The interrupted raid fix on `lights/3-defence-b` (WIP, unchecked): input for Fighting's first order.
- Phase 3: joining the battle to the real Red Sails fort (seams in `docs/lights/requests/battle.md` and
  `nations.md`); screens for the fort, the barracks and "Send the fleet".
- The cosy moments not yet built (the trader's crew ashore, the light that answers, birds ahead of the bow,
  the night watchman, noon at the yard): cards, once their areas' cores pass.
- Sound, the phone pass, the full suite: Phase 5, though a quick listen by Derek earlier would be cheap.

## Agent runs so far (tell Derek the count at each gate)

| Phase | Lead runs | Core | Cards | Fix | Notes |
|---|---|---|---|---|---|
| 0 Ground | 0 | 2 | 0 | 1 | 03 split, 04 content by name (core), 02 freeze (fix), Opus. 01 robot stopped after ~3 turns |
| 1 Cores | 3 | 7 | 0 | 0 | Surveys: Sea, Home, Lighthouses (Fable). Sea 02, 06, Home 02, 02b, 03, Lighthouses 02 (Opus), Sea 03 (Fable) |

## Decisions (newest first)

- 2026-12-13, Derek: no robot player, "that could just be me"; "build first, and I'll test and refine". He
  is the playtester and does not want to be the bottleneck: gates are pings, surveys and cores start now.
- 2026-12-13, Derek: the campaign, start to end (`STUDIO.md` section 9): the wreck in a storm; blocks then
  gold; combinations and goods; out to sea; friendly towns that can join for a price; raids; a chain of
  guarded lighthouses, each won differently; shipyard and simple fleet command; the Great Lighthouse as the
  boss fight; play goes on after. Third person everywhere.
- 2026-12-13, director: ten lighthouses and the Great one, lowest dead number is next, a second offered
  from the fourth on; the placed piece is called a beacon (`areas/lighthouses.md`, Log).
- 2026-12-13, director: the lighthouse is the campaign's unit; the ship's gun is built once, after Sea 04.
