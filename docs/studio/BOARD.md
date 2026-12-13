# The board

Kept by the director. Updated whenever something starts, finishes, merges or is decided. Under 80 lines;
finished phases move to `LOG.md`.

## Now

- **Phase 0, Ground: done** (`LOG.md`). **Phase 1, the cores.** Two agents running, both with a browser (the limit).
  - **Home (the first ten minutes): whole on the trunk, storm to morning.** 02 to 05, 05b (the fire's real
    warm light, the lantern boat, dusk and dawn, `ready=dusk`), 05c (the almanac one sheet, the first roof
    never a Discovery, `ready=second-block`), 05d (the morning told, green grass under dusk and dawn, the
    promise kept through a reload) and 04b (the storm is the game's own world: 12 s, her lantern on the
    real sea, three flashes, the strike where the wreck lies, a tap skips after 1 s) merged. All seen by me
    on the preview. 06 is split: 06a (written: the morning to the first sale) → 06b → 06c → (07 ∥ 08).
    06a also mends "They have a roof now…" not coming on seed 7. A small by-eye fix order after 06a
    (05e, unwritten; its list is in 04b's Director's notes: the lit window by day first).
  - **Sea.** 02, 03, 03c, 03d (she lies on open water, `homeBerth`), 04, the shipyard half of 06, 07a
    merged. **10 the helm in a fight running** (`wt-studio-helm`, Fable, browser, 5318). Written: 03b,
    06b, 06c, 07 the drawing of 07a, 09 settlers.
  - **Fighting.** Survey and every rules order merged (02a to 09a; 09a: squads by name, `claimGarrison`,
    the ground fight); 02b the gun seen (`ready=gun`, no link until Sea 10); 02c merged. **The rules are
    whole and nothing of 03a to 09a is drawn**: the "seen" orders go one at a time, 05b first.
  - **Platform.** 05, 05b, 06, 07 merged. **08 the bar and four small things running** (`wt-studio-bar`,
    Fable, fix, browser, 5317: no happiness number in an Empire, prices whole, `ready=chains`).
  - **Lighthouses** (mine, `areas/lighthouses.md`). 02, 03, 04, 06a merged; prices in the brief. Then 05 → 06.
- Trunk `9e85d054` and on: nothing waiting to merge; the gate green at `a8cfeeef` (262 files, 1,706
  tests), running at `a2bbfdc8`. Derek's local preview (port 5198) has `a2bbfdc8`; the dev site
  https://yaoderek.github.io/littlecity-dev/ has `d26eba0c` (opened there: the storm, `dusk`). Links sent: `dark`, `heavy`,
  `beacon`, `shipyard`, `hands`, `goods`, `firstlight`, `fitout`, `over-the-water`, `landfall`, `night`,
  `dusk`, `second-block`, `almanac`.
- The gate runs in its own copy (`wt-studio-gate`, re-added at a newer head), so a merge never waits for a
  run. Browser tests (`--project e2e`) were never in it: run the e2e files a merge touches from now on.

## Next (in order)

1. Derek pinged with the first ten minutes on the dev site (a fresh `?empire=new`, `dusk`, `night`,
   `second-block`, `almanac`). Platform 08 and Sea 10 return: look, merge, the next browser order starts.
2. The first ten minutes come first (not wide before solid). Browser slots, in order: Home 06a (the
   morning to the first sale; then 06b a chain, a wish, the Flag; 06c goods at a glance), Sea 03b, Lighthouses 05, Fighting 05b, 03b,
   Sea 09, Neighbours' survey (5311). No logic order is left unwritten or waiting: the browser is the
   bottleneck, and no new rules before theirs are seen. Lighthouse 4 takes 05a's two lines in Lighthouses
   06. Next port 5319. The old "Send the fleet" war is retired whole after 06b, 09a and Lighthouse 6.
3. A Platform stalls order with a browser (unwritten): an edit with chains costs 3.68 ms of the 4
   allowed; the `harbour` step takes 97 and 41 ms once each in the first dawn; and the Parked stalls.
   Fighting's asks: a taken sloop joins as a cog (06b); Lighthouses 4, 6 to 9 take their claims (shapes
   in the brief); 03b or 04b hands `defend` the Cannons and `defencesOf` `ground.homePieces`.
4. Lighthouses 06 checks the Fallen Tower's Flag founds a town. Fix cards: the driftwood log is small from
   the helm; the feller in `ready=hands` stands in a bush; the almanac sheet over the compass card at 1024
   × 700; a pencilled plot under the tray (seed 1). Home's lead: a town's trader sails on while away.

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
| 1 Cores | 4 | 32 | 0 | 6 | Surveys: Sea, Home, Lighthouses, Fighting (Fable). Sea 02, 06, 07a, Home 02, 02b, 03, 03b, Lighthouses 02, 03, 06a, Platform 05, 05b, 06, 07, Fighting 02a, 03a, 04a, 05a, 06a, 07a, 08a, 09a (Opus), Sea 03, 04, Home 04, 04b, 05, 05b, 05c, Lighthouses 04, Fighting 02b, Sea 10 (Fable). Fixes: Fighting 04a2, 02c, Sea 03c (no mend), 03d (Opus), Home 05d, Platform 08 (Fable) |

## Decisions (newest first)

- 2026-12-13, Derek: no robot player, "that could just be me"; "build first, and I'll test and refine". He
  is the playtester and does not want to be the bottleneck: gates are pings, surveys and cores start now.
- 2026-12-13, Derek: the campaign, start to end, third person throughout (`STUDIO.md` section 9).
- 2026-12-13, director: ten lighthouses and the Great one, lowest dead number next; raids wait while she
  is away, at a helm or in a fight; one under way when she leaves is called off and comes again; a Cannon
  fires at one pace alone or in her hand (one ball in five alone); a Cannon a longship saves about half.
