# The board

Kept by the director. Updated whenever something starts, finishes, merges or is decided. Under 80 lines;
finished phases move to `LOG.md`.

## Now

- **Phase 0, Ground: done** (`LOG.md`). **Phase 1, the cores.** Two agents running, both with a browser (the limit).
  - **Sea.** 02 lamp rules, 03 the sea seen, the shipyard half of 06 and 04 fit-out, acts, landfall
    (`a9768cf7`: ring and word, kit for gold, pennant, steps; no colour wave or mist peel) merged and
    seen. Written: 03b a second pass by eye (with 04's leftovers), 06b berths used, 06c the ship's
    card, 09 settlers aboard and ashore (a dark home says why). Queue: 03b → 09 → 06b → 05 → 07 ∥ 08, 06c.
  - **Home.** Core decided (`areas/home.md`). 02 rules, 02b hands seen (`917d7988`) and 03 what goods
    are for (`ad728ef0`) merged and seen; 03b people from the first town merged (`09d38bc7`: homes no walk
    reaches stay empty; `ready=over-the-water` seen, nothing drawn for it until Sea 09). **04 the opening
    running** (`wt-studio-home4`, Fable, browser, port 5313). Queue: 04 → 05 → 06 → (07 ∥ 08).
  - **Fighting.** **Survey running** (`wt-studio-fighting`, Fable, browser, port 5310): the core, the
    slots and its orders; order 02 is the ship's gun, free to start since Sea 04.
  - **Platform.** 05 every price re-set and 05b a route's gold (0.42 a ship; her quay holds twenty
    minutes while away) merged: all pacing tests pass. A night away pays 2,157 at chapter 5, 4,499 at 6.
  - **Lighthouses** (mine, `areas/lighthouses.md`). 02 the chain, 03 the price and the slot, 06a the
    first three's rules merged: scenes `firstlight` (Relight · 400 gold), `dry-lamp`, `fallen-tower`.
    Prices 400, 600, 900, 1,200, 1,500, fort, 2,500, 3,000, 4,000, 5,000, Great 8,000.
    Queue: 04 (next free browser) → 05 → 06. Until 05 nothing on screen loads or carries.
- Nothing waiting to merge. Derek's local preview (port 5198) and the dev site
  https://yaoderek.github.io/littlecity-dev/ are at the trunk's head; links sent: `ready=dark`, `heavy`,
  `beacon`, `shipyard`, `hands`, `goods`, `firstlight`, `fitout`, a fresh start.

## Next (in order)

1. Home 04 returns: look at its eight pictures, merge, publish, ping Derek with a fresh start; start
   Home 05. The browser that frees next after that: Lighthouses 04, then Sea 03b, Neighbours' survey.
2. Fighting's survey returns: read the core and the orders, commit; start its no-browser rules orders
   at once and the ship's gun when a browser is free.
3. Lighthouses 06 checks the Fallen Tower's Flag founds a town (number 3 lies about 25 columns from
   Haverstock on seed 7; `ready=beacon` shows Haverstock's name over number 1's rock: Neighbours' survey
   to judge); if not, a fix to the placing. A Platform order to write: the chapter card and the guide's
   helm lessons wait until she is left. Fix cards: the driftwood log is small from the helm; the bar's
   last price is clipped; the feller in `ready=hands` stands in a bush; `ready=town` still pays jobs
   through `jobPaid`; the Empire bar's happiness number. Home's lead to say: a friendly town's trader
   sails on while away (2,117 of chapter 6's 4,499); capped like a till, chapter 5 pays only 834.
   Platform: an edit with chains costs 3.68 ms of the 4 allowed since Home 03b (was 3.6): win back 0.3.

## Waiting on Derek

Nothing blocks. Lower stakes, unanswered: whether the dev site should send analytics (it sends none); his
yes for the walkers change and the sound fix in Free build before any deploy (`STUDIO.md` section 3,
rule 2); whether he wants the director's window at 400K (his to set; `/autocompact` raises it for every chat on that model).

To confirm when he next plays, not before: gold appearing only at the first sale, the harvest mini-game
going with felling and fishing, "The town asks" card giving way to the almanac (Home's core); hours (my pick 10–12 over five or more days); fleet command
from the view above with one helm takeable; blocks already cost gold (55, then 10% dearer each) and whether
that is the cost he meant.

## Parked (do not start without a reason)

- Mine: one thing per new lit ground that home cannot make (a reason to settle).
- A ship setting out stalls one frame 60–100 ms: `planDeparture` in `src/rules/life/ship-routes.ts` builds
  the sea graph in one frame. Build it once per world or spread it. A Platform fix order. Also not looked
  into: 180–230 ms frames while a scene opens.
- Phase 3: joining the battle to the real Red Sails fort (seams in `docs/lights/requests/battle.md` and
  `nations.md`); screens for the fort, the barracks and "Send the fleet".
- The cosy moments not yet built (the trader's crew ashore, the light that answers, birds ahead of the bow,
  the night watchman, noon at the yard): cards, once their areas' cores pass.
- Sound, the phone pass, the full suite: Phase 5, though a quick listen by Derek earlier would be cheap.

## Agent runs so far (tell Derek the count at each gate)

| Phase | Lead runs | Core | Cards | Fix | Notes |
|---|---|---|---|---|---|
| 0 Ground | 0 | 2 | 0 | 1 | 03 split, 04 content by name (core), 02 freeze (fix), Opus. 01 robot stopped after ~3 turns |
| 1 Cores | 4 | 14 | 0 | 0 | Surveys: Sea, Home, Lighthouses, Fighting (Fable). Sea 02, 06, Home 02, 02b, 03, 03b (done), Lighthouses 02, 03, 06a, Platform 05, 05b (Opus), Sea 03, 04, Home 04 (Fable) |

## Decisions (newest first)

- 2026-12-13, Derek: no robot player, "that could just be me"; "build first, and I'll test and refine". He
  is the playtester and does not want to be the bottleneck: gates are pings, surveys and cores start now.
- 2026-12-13, Derek: the campaign, start to end (`STUDIO.md` section 9): wreck, blocks then gold, goods,
  the sea, towns that join, raids, a chain of guarded lighthouses, a fleet, the Great one. Third person.
- 2026-12-13, director: ten lighthouses and the Great one; the lowest dead number is next (`areas/lighthouses.md`).
