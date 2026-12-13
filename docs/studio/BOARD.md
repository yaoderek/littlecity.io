# The board

Kept by the director. Updated whenever something starts, finishes, merges or is decided. Under 80 lines;
finished phases move to `LOG.md`.

## Now

- **Phase 0, Ground. Started 2026-12-13.** Orders in `areas/platform/orders/`:
  - 01 robot player: dropped by Derek (he is the playtester). Order kept for the record only.
  - 02 the freeze: **merged** (`19ba74c8`). Cause: the page's first AudioContext was built inside the
    first click. It is made at load now and the music shares it. Trader click 16.8 ms; raid click 33 ms,
    and 50–67 ms with the browser set to want a click before sound, as a real Chrome does. This touches
    Free build's sound too (digest unchanged): needs Derek's yes before any deploy, with the walkers fix.
    `tools/freeze-check.mjs` re-measures it.
  - 03 rules split: running (`studio/platform/03-rules-split`, worktree `wt-studio-split`, no browser).
- **Phase 1 opened beside it.** Sea survey running (`studio/sea/01-survey`, worktree `wt-studio-sea`,
  browser, Fable). Home survey running (`studio/home/01-survey`, worktree `wt-studio-home`, browser, Fable).
- Nothing waiting to merge. Dev site https://yaoderek.github.io/littlecity-dev/ is at `38844466`.

## Next (in order)

1. Look at each ground result, merge (03 first, it is the widest), run the checks.
2. Ground order 04 (shell and words untangled, slot rules written) after 03 merges.
3. Ground order 05: agent files and context windows.
4. Home survey when a browser is free; then each area's core orders as its survey returns. Home's core includes: the storm opening, blocks taught before gold,
   first-person felling and fishing removed, more productive buildings.
5. Write the lighthouse slot (the director's): a place, a price, a guard, a trick. About ten before the Great one.

## Waiting on Derek

Nothing blocks. Lower stakes, unanswered: whether the dev site should send analytics (it sends none); his
yes for the walkers change in Free build before any deploy (`STUDIO.md` section 3, rule 2).

To confirm when he next plays, not before: hours (my pick 10–12 over five or more days); fleet command
from the view above with one helm takeable; blocks already cost gold (55, then 10% dearer each) and whether
that is the cost he meant.

## Parked (do not start without a reason)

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
| 0 Ground | 0 | 1 | 0 | 1 | 03 split (core), 02 freeze (fix), Opus. 01 robot stopped after ~3 turns |
| 1 Two cores | 2 | 0 | 0 | 0 | Sea and Home surveys (Fable) |

## Decisions (newest first)

- 2026-12-13, Derek: no robot player, "that could just be me"; "build first, and I'll test and refine". He
  is the playtester and does not want to be the bottleneck: gates are pings, surveys and cores start now.
- 2026-12-13, Derek: the campaign, start to end (`STUDIO.md` section 9): the wreck in a storm; blocks then
  gold; combinations and goods; out to sea; friendly towns that can join for a price; raids; a chain of
  guarded lighthouses, each won differently; shipyard and simple fleet command; the Great Lighthouse as the
  boss fight; play goes on after. Third person everywhere.
- 2026-12-13, director: the lesser lighthouse is the campaign's unit and a slot of its own; first-person
  felling and fishing are deleted; the ship's gun is built once, straight after the Sea core.
- 2026-12-13, Derek: leads are not their own chats; a fresh chat directs the studio from this handbook.
- 2026-12-13, Derek: a campaign of several days at least; teams by area; a solid core before small content.
- 2026-12-11: the Stall costs 60 (a newcomer following the guide could not reach 170).
- 2026-12-10, Derek: the dev preview lives on GitHub Pages, never on the live site; its front page starts
  the career itself, not a list of scenes.
