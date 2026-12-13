# The board

Kept by the director. Updated whenever something starts, finishes, merges or is decided. Under 80 lines;
finished phases move to `LOG.md`.

## Now

- **Phase 0, Ground: done** (`LOG.md`). **Phase 1, the cores.** Four agents running (the limit), two with a browser (the limit).
  - **Sea.** 02 lamp rules, 03 the sea seen, the shipyard half of 06, 04 fit-out, acts, landfall and 07a
    met at sea by the rules (squall, castaways, a deck; scenes `squall`, `castaways`; nothing drawn but
    the boat) merged. Written: 03b a second pass by eye, 06b berths used, 06c the ship's card, 07 the
    drawing of 07a, 09 settlers aboard and ashore. Queue: 03b → 09 → 06b → 05 → 07 ∥ 08, 06c.
  - **Home.** 02 rules, 02b hands, 03 goods, 03b people from the first town, 04 the opening and 05 merged:
    a second Block is the first Discovery (Long or Tall house, pencilled, named on the ground), the Empire's
    own almanac (replaces "The town asks"), the night indigo with the fire's amber pool. Seen by me and
    short: a grey morning, a lantern smudge with no boat, beige-cube recipes, two notes overlapping.
    Written: 04b the storm in the game itself, 05b night and morning, 05c the almanac. Then 06 → (07 ∥ 08).
  - **Fighting.** Survey merged: the core (`areas/fighting.md`) and orders 02 to 09, each an `a` (rules,
    Opus) and a `b` (seen, Fable, browser). 02a the ship's gun, 03a the raid as a plan and 04a the town's
    defence (`defend`: Cannon, troop, squad, her hand, a power) merged, nothing drawn; the screen still runs
    raids the old way. **05a the duel running** (`wt-studio-duel`, Opus). **02b the gun seen running**
    (`wt-studio-gunseen`, Fable, browser, port 5316). Written: 04a2 a Cannon a ship (small fix).
  - **Platform.** 05 every price re-set and 05b a route's gold merged. **06 every scene on a sound
    landing running** (`wt-studio-landing`, Opus, no browser): landing 3 (strand at the water, six crates
    in sight), prepared scenes on it, no throw on seeds with no headland (seed 62).
  - **Lighthouses** (mine, `areas/lighthouses.md`). 02 the chain, 03 the price and the slot, 06a the
    first three's rules merged: scenes `firstlight` (Relight · 400 gold), `dry-lamp`, `fallen-tower`.
    Prices 400, 600, 900, 1,200, 1,500, fort, 2,500, 3,000, 4,000, 5,000, Great 8,000.
    **04 the chain seen running** (`wt-studio-lh4`, Fable, browser, port 5314). Then 05 → 06.
- Nothing waiting to merge. Derek's local preview (port 5198) is at `d10a8dac`; the dev site
  https://yaoderek.github.io/littlecity-dev/ at `b3da472e`: both behind the trunk until Platform 06 merges.
  Links sent: `ready=dark`, `heavy`, `beacon`, `shipyard`, `hands`, `goods`, `firstlight`, `fitout`,
  `over-the-water`, a fresh start.

## Next (in order)

1. Platform 06 returns: merge, open `ready=landfall` on seeds 7, 23 and 12 myself, refresh the preview,
   publish, ping Derek with the first ten minutes (opening, second Block, almanac, night). Lighthouses 04
   returns: four pictures, merge. After every rules merge run `sim.test.ts`.
2. The first ten minutes come first (not wide before solid). Browser slots, in order: Home 05c, Home 05b
   (both after Platform 06, side by side), Home 04b, then Sea 03b, Lighthouses 05, Fighting 03b, Sea 09,
   Neighbours' survey (5311). Logic slots: Platform 07 (the chapter card and the guide wait until she is
   left; before 05c, same guide files), Fighting 04a2, then 06a after 05a. Next free port 5317.
3. An edit with chains costs 3.68 ms of the 4 allowed (a Platform order with a browser, with the departure
   stall). Fighting's asks: Sea, the helm ring takes a changing size, a taken sloop joins as a cog;
   Lighthouses, 4 asks `beaten('wreckers')`, 6 and 8 place longships, 6 and 7 claim a garrison, 9 claims
   stone; 03b or 04b hands `defend` the Cannons, yards and barracks. Home 05's asks: a real warm light (05b).
4. Lighthouses 06 checks the Fallen Tower's Flag founds a town (`ready=beacon` shows Haverstock's name
   over number 1's rock). Fix cards: the driftwood log is small from the helm; the bar's last price is
   clipped; the feller in `ready=hands` stands in a bush; `ready=town` pays through `jobPaid`; the bar's
   happiness number. Home's lead: a town's trader sails on while away; castaways stepping off at the pier.

## Waiting on Derek

Nothing blocks. Unanswered: whether the dev site should send analytics (it sends none); his yes for the
walkers change and the sound fix in Free build before any deploy; the director's window at 400K (his to set).
To confirm when he next plays: gold appearing only at the first sale, the harvest mini-game going with
felling and fishing, "The town asks" card giving way to the almanac; hours (my pick 10–12 over five or more
days); fleet command from above with one helm takeable; blocks already cost gold (55, then 10% dearer each).

## Parked (do not start without a reason)

- Mine: one thing per new lit ground that home cannot make (a reason to settle).
- A ship setting out stalls one frame 60–100 ms (`planDeparture`, `src/rules/life/ship-routes.ts`); also
  180–230 ms frames while a scene opens. A Platform fix order with a browser.
- The cosy moments (the trader's crew ashore, the light that answers, the night watchman): cards, after the cores.
- Sound, the phone pass, the full suite: Phase 5; a quick listen by Derek earlier would be cheap.

## Agent runs so far (tell Derek the count at each gate)

| Phase | Lead runs | Core | Cards | Fix | Notes |
|---|---|---|---|---|---|
| 0 Ground | 0 | 2 | 0 | 1 | 03 split, 04 content by name (core), 02 freeze (fix), Opus. 01 robot stopped after ~3 turns |
| 1 Cores | 4 | 23 | 0 | 0 | Surveys: Sea, Home, Lighthouses, Fighting (Fable). Sea 02, 06, 07a, Home 02, 02b, 03, 03b, Lighthouses 02, 03, 06a, Platform 05, 05b, 06, Fighting 02a, 03a, 04a, 05a (Opus), Sea 03, 04, Home 04, 05, Lighthouses 04, Fighting 02b (Fable) |

## Decisions (newest first)

- 2026-12-13, Derek: no robot player, "that could just be me"; "build first, and I'll test and refine". He
  is the playtester and does not want to be the bottleneck: gates are pings, surveys and cores start now.
- 2026-12-13, Derek: the campaign, start to end, third person throughout (`STUDIO.md` section 9).
- 2026-12-13, director: ten lighthouses and the Great one, lowest dead number next; raids wait while she
  is away, at a helm or in a fight; one under way when she leaves is called off and comes again; a Cannon
  fires at one pace alone or in her hand, and a Cannon for each longship saves about half (04a2).
