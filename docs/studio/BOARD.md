# The board

Kept by the director. Updated whenever something starts, finishes, merges or is decided. Under 80 lines;
finished phases move to `LOG.md`.

## Now

- **Phase 0, Ground: done** (`LOG.md`). **Phase 1, the cores.** Four agents running (the limit), two with a browser (the limit).
  - **Sea.** 02 lamp rules, 03 the sea seen, the shipyard half of 06, 04 fit-out, acts, landfall and 07a
    met at sea by the rules merged. 03c found the trunk's one failing test is the berth, not the slide (under
    a shore she turns on the spot 6 to 7 s): **03d a berth with sea room running** (`wt-studio-berth`, Opus,
    fix). Written: 10 the helm in a fight, 03b, 06b, 06c, 07 the drawing of 07a, 09 settlers.
  - **Home.** 02 rules, 02b hands, 03 goods, 03b people from the first town, 04 the opening and 05 merged:
    a second Block is the first Discovery, the Empire's own almanac (replaces "The town asks"), the night
    indigo with the fire's amber pool. Short: a grey morning, a lantern with no boat, beige-cube recipes.
    **05b night and morning running** (`wt-studio-night`, Fable, browser, 5317). **05c the almanac seen
    running** (`wt-studio-almanac`, Fable, browser, 5318). Written: 04b the storm. Then 06 → (07 ∥ 08).
  - **Fighting.** Survey merged: the core (`areas/fighting.md`) and orders 02 to 09, each an `a` (rules,
    Opus) and a `b` (seen, Fable, browser). Merged, nothing drawn: 02a the ship's gun, 03a the raid as a
    plan, 04a and 04a2 the town's defence (`defend`), 05a the duel (armed foes, boarding, crippled never
    sunk, "Take her", the wreckers' sloop; scenes `duel`, `duel-lost`). 02b the gun seen merged (`ready=gun`:
    fire, hit, sunk; the hulk half off the screen's edge, so no link yet). 06a fleet command merged (pick,
    sail, fire at, land; longship bands; scenes `fleet-command`, `fleet-fort`). **02c her timber paid when
    taken aboard, fitted and mended at her pier, running** (`wt-studio-timber`, Opus, fix).
  - **Platform.** 05 prices, 05b a route's gold, 06 and 07 merged: a new Empire and every scene on landing 3
    (a strand at the water, seen on seeds 7, 23, 12), no seed throws, old saves keep their landing; the
    chapter card and the guide wait until she is left (`atHelm()`, scene `chapter-at-helm`, watched).
  - **Lighthouses** (mine, `areas/lighthouses.md`). 02 the chain, 03 the price and the slot, 06a the first
    three's rules (`firstlight`, `dry-lamp`, `fallen-tower`), 04 the chain seen (eleven names, the far beam, the
    map's marks) merged. Prices 400, 600, 900, 1,200, 1,500, fort, 2,500, 3,000, 4,000, 5,000, Great 8,000. Then 05 → 06.
- Nothing waiting to merge. Derek's local preview (port 5198) has Fighting 02b; the dev site
  https://yaoderek.github.io/littlecity-dev/ has Platform 06 (opened there: `ready=landfall`). Links sent:
  `dark`, `heavy`, `beacon`, `shipyard`, `hands`, `goods`, `firstlight`, `fitout`, `over-the-water`, `landfall`.

## Next (in order)

1. After every rules merge run `sim.test.ts`. Sea 03d returns: look at the berth on seeds 7, 1, 23, 12, the
   trunk's tests all green again. Home 05b returns: publish the dev site and ping Derek (the first night).
2. The first ten minutes come first (not wide before solid). Browser slots, in order: Home 04b, Platform 08
   (the bar with no happiness number, `ready=chains`, the guide's `job`: written), Sea 10 (the
   gun's link waits on it), Sea 03b, Lighthouses 05, Fighting 05b, 03b, Sea 09, Neighbours' survey (5311).
   Logic slots: Fighting 08a, 07a, 09a. Lighthouse 4 takes 05a's two lines in Lighthouses 06. Next port 5319.
   The old "Send the fleet" war is retired whole after 06b, 09a and Lighthouse 6; 06b hides its button.
3. An edit with chains costs 3.68 ms of the 4 allowed (a Platform order with a browser, with the departure
   stall). Fighting's asks: Sea, the helm ring takes a changing size, a taken sloop joins as a cog;
   Lighthouses, 4 asks `beaten('wreckers')`, 6 and 8 place longships, 6 and 7 claim a garrison, 9 claims
   stone; 03b or 04b hands `defend` the Cannons, yards and barracks.
4. Lighthouses 06 checks the Fallen Tower's Flag founds a town (`ready=beacon` shows Haverstock's name
   over number 1's rock). Fix cards: the driftwood log is small from the helm; the feller in `ready=hands`
   stands in a bush. Home's lead: a town's trader sails on while away; castaways stepping off at the pier.

## Waiting on Derek

Nothing blocks. Unanswered: dev-site analytics (it sends none); his yes for the walkers change and the sound
fix in Free build before any deploy; the director's window at 400K. To confirm when he next plays: gold only
at the first sale; no harvest mini-game; the almanac in place of "The town asks"; 10–12 hours over five or
more days; fleet command from above; blocks already cost gold (55, then 10% dearer each).

## Parked (do not start without a reason)

- Mine: one thing per new lit ground that home cannot make (a reason to settle).
- A ship setting out stalls one frame 60–100 ms (`planDeparture`, `src/rules/life/ship-routes.ts`); 180–230
  ms frames while a scene opens; one of 47–84 ms as a hulk sinks. A Platform fix order with a browser.
- The cosy moments (the trader's crew ashore, the light that answers, the night watchman): cards, after the cores.
- Sound, the phone pass, the full suite: Phase 5; a quick listen by Derek earlier would be cheap.

## Agent runs so far (tell Derek the count at each gate)

| Phase | Lead runs | Core | Cards | Fix | Notes |
|---|---|---|---|---|---|
| 0 Ground | 0 | 2 | 0 | 1 | 03 split, 04 content by name (core), 02 freeze (fix), Opus. 01 robot stopped after ~3 turns |
| 1 Cores | 4 | 27 | 0 | 4 | Surveys: Sea, Home, Lighthouses, Fighting (Fable). Sea 02, 06, 07a, Home 02, 02b, 03, 03b, Lighthouses 02, 03, 06a, Platform 05, 05b, 06, 07, Fighting 02a, 03a, 04a, 05a, 06a (Opus), Sea 03, 04, Home 04, 05, 05b, 05c, Lighthouses 04, Fighting 02b (Fable). Fixes: Fighting 04a2, 02c, Sea 03c (no mend), 03d (Opus) |

## Decisions (newest first)

- 2026-12-13, Derek: no robot player, "that could just be me"; "build first, and I'll test and refine". He
  is the playtester and does not want to be the bottleneck: gates are pings, surveys and cores start now.
- 2026-12-13, Derek: the campaign, start to end, third person throughout (`STUDIO.md` section 9).
- 2026-12-13, director: ten lighthouses and the Great one, lowest dead number next; raids wait while she
  is away, at a helm or in a fight; one under way when she leaves is called off and comes again; a Cannon
  fires at one pace alone or in her hand (one ball in five alone); a Cannon a longship saves about half.
