# The board

Kept by the director. Updated whenever something starts, finishes, merges or is decided. Under 80 lines;
finished phases move to `LOG.md`.

## Now

- **Phase 0, Ground: done** (`LOG.md`). **Phase 1, the cores.** Four agents running (the limit), two with a browser (the limit).
  - **Home (the first ten minutes).** 02 to 05 merged. 05b merged: a real warm light in the picture (the
    fire, the boat's lantern; `useWarmLight`), dusk and dawn in three stops, the promised boat at anchor in
    the morning, `ready=dusk`. 05c merged: the almanac one sheet beside the town with drawings, a tap
    pencils the plot, the first roof never a Discovery (5 Blocks, then 7 with the first Discovery),
    `ready=second-block`. Both seen by me in the preview; a tapped spar feeds the fire about 12 s later.
    **05d the first morning told running** (`wt-studio-morning`, Fable, fix, browser, 5318: the morning
    note, khaki grass at the half, the door's pool, the promise through a reload, the stale opening
    browser test). **04b the storm running** (`wt-studio-storm`, Fable, browser, 5317). Then 06 → (07 ∥ 08);
    06 offers the Lookout cottage only by a height and takes the third-Block hold into `discover()`.
  - **Sea.** 02, 03, 03c, 04, the shipyard half of 06, 07a merged. 03d merged: she lies on open water, bow
    to sea, on landing 3 (`homeBerth`; seen on seeds 7, 1, 23, 12). Written: 10 the helm in a fight, 03b,
    06b, 06c, 07 the drawing of 07a, 09 settlers.
  - **Fighting.** Survey and the rules 02a, 03a, 04a, 04a2, 05a, 06a merged; 02b the gun seen (`ready=gun`,
    no link until Sea 10); 02c merged (timber paid when taken aboard, fitted and mended at her own pier).
    **08a guns and powers rules running** (`wt-studio-guns`, Opus). **07a raiders and defences rules
    running** (`wt-studio-raiders`, Opus). They share `rules.ts` and `tuning.ts`: dry-run each merge.
  - **Platform.** 05, 05b, 06, 07 merged (every scene on landing 3; the card and the guide wait at a helm).
  - **Lighthouses** (mine, `areas/lighthouses.md`). 02, 03, 04, 06a merged. Prices 400, 600, 900, 1,200,
    1,500, fort, 2,500, 3,000, 4,000, 5,000, Great 8,000. Then 05 → 06.
- Trunk `ada7480b` and on: nothing waiting to merge. Derek's local preview (port 5198) has it. The dev site
  https://yaoderek.github.io/littlecity-dev/ has Platform 06 until the gate's run is read. Links sent:
  `dark`, `heavy`, `beacon`, `shipyard`, `hands`, `goods`, `firstlight`, `fitout`, `over-the-water`, `landfall`.
- The gate runs in its own copy (`wt-studio-gate`, detached at the head, re-added for a newer head), so a
  merge never waits for a run. The browser tests (`--project e2e`) were never in my gate: the opening's
  one is stale (05d mends it); run the e2e files touched by a merge from now on.

## Next (in order)

1. Read the gate's run, publish the dev site, ping Derek: `night`, `dusk`, `second-block`, `almanac`, a
   fresh `?empire=new`; the storm is still the old film until 04b. After every rules merge run `sim.test.ts`.
2. The first ten minutes come first (not wide before solid). Browser slots, in order: Platform 08 (the bar
   with no happiness number, `ready=chains`, the guide's `job`: written), Sea 10 (the gun's link waits on
   it), Sea 03b, Lighthouses 05, Fighting 05b, 03b, Sea 09, Neighbours' survey (5311). Logic slots:
   Fighting 09a (after 07a), Home 06. Lighthouse 4 takes 05a's two lines in Lighthouses 06. Next port 5319.
   The old "Send the fleet" war is retired whole after 06b, 09a and Lighthouse 6; 06b hides its button.
3. An edit with chains costs 3.68 ms of the 4 allowed (a Platform order with a browser, with the stalls).
   Fighting's asks: a taken sloop joins as a cog (06b); Lighthouses, 4 asks `beaten('wreckers')`, 6 and 8
   place longships, 6 and 7 claim a garrison, 9 claims stone; 03b or 04b hands `defend` the Cannons.
4. Lighthouses 06 checks the Fallen Tower's Flag founds a town. Fix cards: the driftwood log is small from
   the helm; the feller in `ready=hands` stands in a bush; the almanac sheet over the compass card at
   1024 × 700; a pencilled plot under the tray (seed 1); no Orchard in `ready=almanac` on seed 12.
   Home's lead: a town's trader sails on while away; castaways stepping off at the pier.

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
| 1 Cores | 4 | 30 | 0 | 5 | Surveys: Sea, Home, Lighthouses, Fighting (Fable). Sea 02, 06, 07a, Home 02, 02b, 03, 03b, Lighthouses 02, 03, 06a, Platform 05, 05b, 06, 07, Fighting 02a, 03a, 04a, 05a, 06a, 07a, 08a (Opus), Sea 03, 04, Home 04, 04b, 05, 05b, 05c, Lighthouses 04, Fighting 02b (Fable). Fixes: Fighting 04a2, 02c, Sea 03c (no mend), 03d (Opus), Home 05d (Fable) |

## Decisions (newest first)

- 2026-12-13, Derek: no robot player, "that could just be me"; "build first, and I'll test and refine". He
  is the playtester and does not want to be the bottleneck: gates are pings, surveys and cores start now.
- 2026-12-13, Derek: the campaign, start to end, third person throughout (`STUDIO.md` section 9).
- 2026-12-13, director: ten lighthouses and the Great one, lowest dead number next; raids wait while she
  is away, at a helm or in a fight; one under way when she leaves is called off and comes again; a Cannon
  fires at one pace alone or in her hand (one ball in five alone); a Cannon a longship saves about half.
