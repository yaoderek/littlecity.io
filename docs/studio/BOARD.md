# The board

Kept by the director. Updated whenever something starts, finishes, merges or is decided. Under 80 lines;
finished phases move to `LOG.md`.

## Now

- **Phase 0, Ground: done.** Agent files in `docs/studio/agents/`; the director stays at 200K. See `LOG.md`.
- **Phase 1, the cores.** Four agents running, two with a browser (the limit).
  - **Sea.** 02 lamp rules, 03 the sea seen (`4ceb0d5b`, part done: see its Result) and the shipyard
    half of 06 (`040a92d9`) merged. **04 fit-out, acts, landfall running** (`wt-studio-sea4`, Fable,
    browser, port 5312). Written: 03b a second pass by eye (after 04), 06b berths used, 06c the ship's
    card. Queue: 04 → 03b → 06b → 05 → 07 ∥ 08, 06c, then 09 settlers aboard and ashore (Home's ask).
  - **Home.** Core decided (`areas/home.md`). 02 rules (`4b889e26`), 02b hands seen (`917d7988`: one-tap
    jobs, felling in the town's view, first-person jobs deleted) and 03 what goods are for (`ad728ef0`)
    merged and seen. **04 the opening running** (`wt-studio-home4`, Fable, browser, port 5313). **03b
    people from the first town running** (`wt-studio-home3b`, Opus, no browser).
    Queue: 04 → 05 → 06 → (07 ∥ 08).
  - **Platform.** 05 every price re-set merged (`2b5bd920` with the chain's): the pacing tests pass
    again. **05b a route's gold running** (`wt-studio-routes`, Opus, no browser): the one income 03's
    cut missed; a cog on a route more than triples a town, and a night away at chapter 6 pays 30,000.
  - **Lighthouses** (mine, `areas/lighthouses.md`). 02 the chain, 03 the price and the slot, 06a the
    first three's rules merged: scenes `firstlight` (Relight · 400 gold), `dry-lamp`, `fallen-tower`.
    Prices now 400, 600, 900, 1,200, 1,500, fort, 2,500, 3,000, 4,000, 5,000, Great 8,000; 7 up are set
    again from 05b's table. Queue: 04 (after Sea 04) → 05 → 06. Until 05 nothing on screen loads or carries.
- Nothing waiting to merge. Derek's local preview (port 5198) is at the trunk's head; the dev site
  https://yaoderek.github.io/littlecity-dev/ is at `2b5bd920`; links sent: `ready=dark`, `heavy`,
  `beacon`, `shipyard`, `hands`, `goods`, `firstlight`, a fresh start.

## Next (in order)

1. Sea 04 returns: look, merge, publish, send links; start Lighthouses 04, then Sea 03b and Fighting's
   survey (written, Fable, browser) as browsers free. Fighting's order 02 will be the ship's gun.
2. Home 04 returns: look at its eight pictures, merge, publish, ping Derek with a fresh start; start
   Home 05. Neighbours' survey (Fable) when a browser is free.
3. Platform 05b returns: read its table, merge, run the simulator; set lighthouses 7 to 10 and the Great one.
4. Home 03b returns: merge, open `ready=over-the-water` myself; then Sea 09 can be written.
5. Lighthouses 06 checks the Fallen Tower's Flag founds a town (number 3 lies about 25 columns from
   Haverstock on seed 7); if not, a fix to the placing. A Platform order to write: the chapter card and
   the guide's helm lessons wait until she is left. Fix cards: the driftwood log is small from the helm;
   a sea-pill helper in `sea/start.ts`; the bar's last price is clipped; the feller in `ready=hands`
   stands in a bush; `ready=town` still pays jobs through `jobPaid`; the Empire bar's happiness number.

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
| 1 Cores | 3 | 14 | 0 | 0 | Surveys: Sea, Home, Lighthouses (Fable). Sea 02, 06, Home 02, 02b, 03, 03b, Lighthouses 02, 03, 06a, Platform 05, 05b (Opus), Sea 03, 04, Home 04 (Fable) |

## Decisions (newest first)

- 2026-12-13, Derek: no robot player, "that could just be me"; "build first, and I'll test and refine". He
  is the playtester and does not want to be the bottleneck: gates are pings, surveys and cores start now.
- 2026-12-13, Derek: the campaign, start to end (`STUDIO.md` section 9): wreck, blocks then gold, goods,
  the sea, towns that join, raids, a chain of guarded lighthouses, a fleet, the Great one. Third person.
- 2026-12-13, director: ten lighthouses and the Great one; the lowest dead number is next (`areas/lighthouses.md`).
