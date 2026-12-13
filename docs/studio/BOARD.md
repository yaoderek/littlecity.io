# The board

Kept by the director. Updated whenever something starts, finishes, merges or is decided. Under 80 lines;
finished phases move to `LOG.md`.

## Now

- **Phase 0, Ground: done** (`LOG.md`). **Phase 1, the cores.** Four agents running (the limit), one with a browser.
  - **Sea.** 02 lamp rules, 03 the sea seen, the shipyard half of 06, 04 fit-out, acts, landfall and 07a
    met at sea by the rules (squall, castaways, a deck; scenes `squall`, `castaways`; nothing drawn but
    the boat) merged. Written: 03b a second pass by eye, 06b berths used, 06c the ship's card, 07 the
    drawing of 07a, 09 settlers aboard and ashore. Queue: 03b → 09 → 06b → 05 → 07 ∥ 08, 06c.
  - **Home.** 02 rules, 02b hands, 03 goods, 03b people from the first town (`ready=over-the-water`;
    drawn by Sea 09) and 04 the opening merged: storm film, wreck, dawn, "Put up a roof by the fire."
    New Empires land on landing 2 (500 of 500 seeds sound); old saves stay on landing 1. **05 the
    almanac and the first night running** (`wt-studio-home5`, Fable, browser, port 5315). Then 06 → (07 ∥ 08).
  - **Fighting.** Survey merged: the core (`areas/fighting.md`: one ring that draws tight for every gun,
    the raid as a plan of times, fleet command by pick and click) and orders 02 to 09, each an `a` (rules,
    Opus) and a `b` (seen, Fable, browser). **02a the ship's gun and 03a the raid, by the rules, running**
    (`wt-studio-gun`, `wt-studio-raid`, Opus, no browser). Then 04a, 05a after 02a; 02b, 03b by browser.
  - **Platform.** 05 every price re-set and 05b a route's gold merged. **06 every scene on a sound
    landing running** (`wt-studio-landing`, Opus, no browser): landing 3 (strand at the water, six crates
    in sight), prepared scenes on it, no throw on seeds with no headland (seed 62).
  - **Lighthouses** (mine, `areas/lighthouses.md`). 02 the chain, 03 the price and the slot, 06a the
    first three's rules merged: scenes `firstlight` (Relight · 400 gold), `dry-lamp`, `fallen-tower`.
    Prices 400, 600, 900, 1,200, 1,500, fort, 2,500, 3,000, 4,000, 5,000, Great 8,000.
    Queue: 04 (next free browser, port 5314) → 05 → 06. Until 05 nothing on screen loads or carries.
- Nothing waiting to merge. Derek's local preview (port 5198) is at `41cef6f1`; the dev site
  https://yaoderek.github.io/littlecity-dev/ at `b3da472e`, a fresh start seen there. Links sent: `ready=dark`,
  `heavy`, `beacon`, `shipyard`, `hands`, `goods`, `firstlight`, `fitout`, `over-the-water`, a fresh start.

## Next (in order)

1. Platform 06 returns: merge, open `ready=landfall` on seeds 7, 23 and 12 myself, publish. Home 05
   returns: its seven pictures (`.context/home-05/`), merge, publish, ping. Fighting 02a, 03a return:
   merge (both add lines to `fighting/rules.ts` and `lights-api.ts`), start 04a and 05a.
2. The one free browser, in this order: Lighthouses 04 (port 5314), Fighting 02b, Sea 03b, Fighting 03b,
   Sea 09, Neighbours' survey (5311). Next free port 5316. Four agents at most, two with a browser.
3. To write: Home 04b, the storm's artist's pass (the film is a flat first drawing: the game's own hand,
   the lit window of the first roof). Platform: the chapter card and the guide's helm lessons wait until
   she is left; an edit with chains costs 3.68 ms of the 4 allowed. Fighting's asks: Sea, the helm ring
   takes a changing size, a place for a "Gun · 250 gold" pill, a taken sloop joins as a cog; Lighthouses,
   4 asks `beaten('wreckers')`, 6 and 8 place longships, 6 and 7 claim a garrison, 9 claims stone.
4. Lighthouses 06 checks the Fallen Tower's Flag founds a town (`ready=beacon` shows Haverstock's name
   over number 1's rock). Fix cards: the driftwood log is small from the helm; the bar's last price is
   clipped; the feller in `ready=hands` stands in a bush; `ready=town` still pays through `jobPaid`; the
   Empire bar's happiness number. Home's lead to say: a friendly town's trader sails on while away; an
   event for people stepping off her own boat at the pier (castaways).

## Waiting on Derek

Nothing blocks. Unanswered: whether the dev site should send analytics (it sends none); his yes for the
walkers change and the sound fix in Free build before any deploy; the director's window at 400K (his to set).
To confirm when he next plays: gold appearing only at the first sale, the harvest mini-game going with
felling and fishing, "The town asks" card giving way to the almanac; hours (my pick 10–12 over five or more
days); fleet command from above with one helm takeable; blocks already cost gold (55, then 10% dearer each).

## Parked (do not start without a reason)

- Mine: one thing per new lit ground that home cannot make (a reason to settle).
- A ship setting out stalls one frame 60–100 ms: `planDeparture` in `src/rules/life/ship-routes.ts` builds
  the sea graph in one frame; also 180–230 ms frames while a scene opens. A Platform fix order.
- Phase 3: the screens for the fort, the barracks and "Send the fleet" (now Fighting's orders 06 and 09).
- The cosy moments not yet built (the trader's crew ashore, the light that answers, birds ahead of the bow,
  the night watchman, noon at the yard): cards, once their areas' cores pass.
- Sound, the phone pass, the full suite: Phase 5; a quick listen by Derek earlier would be cheap.

## Agent runs so far (tell Derek the count at each gate)

| Phase | Lead runs | Core | Cards | Fix | Notes |
|---|---|---|---|---|---|
| 0 Ground | 0 | 2 | 0 | 1 | 03 split, 04 content by name (core), 02 freeze (fix), Opus. 01 robot stopped after ~3 turns |
| 1 Cores | 4 | 19 | 0 | 0 | Surveys: Sea, Home, Lighthouses, Fighting (Fable). Sea 02, 06, 07a, Home 02, 02b, 03, 03b, Lighthouses 02, 03, 06a, Platform 05, 05b, 06, Fighting 02a, 03a (Opus), Sea 03, 04, Home 04, 05 (Fable) |

## Decisions (newest first)

- 2026-12-13, Derek: no robot player, "that could just be me"; "build first, and I'll test and refine". He
  is the playtester and does not want to be the bottleneck: gates are pings, surveys and cores start now.
- 2026-12-13, Derek: the campaign, start to end (`STUDIO.md` section 9): wreck, blocks then gold, goods,
  the sea, towns that join, raids, a chain of guarded lighthouses, a fleet, the Great one. Third person.
- 2026-12-13, director: ten lighthouses and the Great one, lowest dead number next; raids wait while she
  is away from the town, at a helm or in a fight (Fighting's survey; Derek to say if he would rather not).
