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
  - **Home.** Core decided (`areas/home.md`). 02 the rules merged (`4b889e26`). **02b hands seen running**
    (`studio/home/02b-hands-seen`, `wt-studio-home2b`, Opus, browser, port 5309). 03 what goods are for
    merged (`ad728ef0`): eaten, wishes, tills, gold at 1 a second at the Flag; seen in `ready=goods`,
    `away`. Written: 03b people from the first town (the part 03 left; Opus, no browser, after the
    prices). Queue: 02b → 04 → 05 → 06 → (07 ∥ 08). Until 02b merges a fresh start is half changed.
  - **Platform.** **05 every price re-set against the new gold running** (`wt-studio-prices`, Opus, no
    browser). Until it merges seven pacing and trader tests fail on the trunk, and prices are dear.
  - **Lighthouses** (mine, `areas/lighthouses.md`). 02 the chain (`9dcb5dc4`) and 03 the price and the
    slot (`2b22dc6d`) merged: claims, oil and blocks carried out, the gift once. **06a the first three's
    rules running** (`wt-studio-lh6a`, Opus, no browser). Queue: 04 (after Sea 04) → 05 → 06 (drawing).
    Until 05 nothing on screen loads or carries, so play stops after number 1. 4 to 10 wait on Fighting
    and Neighbours.
- Nothing waiting to merge. Derek's local preview (port 5198) is at the trunk's head; the dev site
  https://yaoderek.github.io/littlecity-dev/ is at `edb8902d`; links sent: `ready=dark`, `heavy`,
  `beacon`, `shipyard`.

## Next (in order)

1. Home 02b returns: look at its pictures, merge, checks, publish, start Home 04 (Fable, browser).
2. Platform 05 returns: read its table, merge, run the simulator; set lighthouses 2 to 10 and the
   orders' printed prices to match; start Home 03b. Neighbours' survey (Fable) when a browser is free.
3. Lighthouses 06a returns: merge, open its three scenes myself. 04 the chain seen waits for Sea 04.
4. Sea 04 returns: look, merge, publish, send links; start Lighthouses 04, then Sea 03b and Fighting's
   survey (written, Fable, browser) as browsers free. Fighting's order 02 will be the ship's gun.
5. A Platform order to write: the chapter card and the guide's helm lessons wait until she is left
   (today Sea's CSS hides the note at the helm). Fix cards: the driftwood log is small from the helm;
   a helper in `sea/start.ts` for a passing line on the sea pill; the bar's last price is clipped.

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
| 1 Cores | 3 | 11 | 0 | 0 | Surveys: Sea, Home, Lighthouses (Fable). Sea 02, 06, Home 02, 02b, 03, Lighthouses 02, 03, 06a, Platform 05 (Opus), Sea 03, 04 (Fable) |

## Decisions (newest first)

- 2026-12-13, Derek: no robot player, "that could just be me"; "build first, and I'll test and refine". He
  is the playtester and does not want to be the bottleneck: gates are pings, surveys and cores start now.
- 2026-12-13, Derek: the campaign, start to end (`STUDIO.md` section 9): the wreck in a storm; blocks then
  gold; combinations and goods; out to sea; friendly towns that can join for a price; raids; a chain of
  guarded lighthouses, each won differently; shipyard and simple fleet command; the Great Lighthouse as the
  boss fight; play goes on after. Third person everywhere.
- 2026-12-13, director: ten lighthouses and the Great one; the lowest dead number is next (`areas/lighthouses.md`).
