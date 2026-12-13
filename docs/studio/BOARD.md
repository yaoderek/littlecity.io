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
  - 03 rules split: **merged** (`c4c66542`). `empire.ts` 121 lines; rules in `src/empire/lights/{home,sea,
    fighting,neighbours,shared}/`; both digests identical; 311 rules tests pass. Open: forts sit half in
    Neighbours (`fortOf`, `nation`), half in Fighting; `shared/look.ts` is one function across all areas.
  - 04 content by file name: running (`studio/platform/04-content-by-name`, worktree `wt-studio-shell`).
- **Phase 1, two cores.**
  - Sea survey: **merged** (`9b8ad7fe`). Core decided (`areas/sea.md`): lit water and the lamp, fitting
    out, shipwreck as a voyage home, one way to act, the shipyard of four pieces. Orders 02–08 written.
    **02 lamp-rules running** (`studio/sea/02-lamp-rules`, worktree `wt-studio-sea2`, Opus).
    Queue: 02 lamp-rules → 03 the-sea-seen ∥ 06 shipyard → 04 → 05 → 07 ∥ 08 (after
    platform 04). Pictures: `wt-studio-sea/.context/survey/`. Add to 03 when starting it: the dark sea at
    the lamp's end stays warm (dusk rose and gold), never grey.
  - Home survey: running (`studio/home/01-survey`, worktree `wt-studio-home`, browser, Fable).
- Nothing waiting to merge. Dev site https://yaoderek.github.io/littlecity-dev/ is at `38844466`.

## Next (in order)

1. Merge Sea 02, then start Sea 03 and 06 side by side.
2. Merge platform 04; Sea 07 and 08 wait on it.
3. Ground order 05: agent files and context windows.
4. Home survey when a browser is free; then each area's core orders as its survey returns. Home's core includes: the storm opening, blocks taught before gold,
   first-person felling and fishing removed, more productive buildings.
5. The lighthouse slot (the director's), written once Sea 02 lands `nextLighthouse()`: a place, a price
   (900 gold, growing by half, today), a guard, a trick. About ten before the Great one. Sea's measure: each
   within 70 columns of the last one lit for the first boat, 105 for a ketch or cog.
6. Fighting's first sea order straight after Sea 04: `src/life/lights/sea/acts/gun.act.ts`, the `foe` mark,
   `guns` on a ship. Waiting on it: the bandit sloop, the sea serpent.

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
| 0 Ground | 0 | 2 | 0 | 1 | 03 split, 04 content by name (core), 02 freeze (fix), Opus. 01 robot stopped after ~3 turns |
| 1 Two cores | 2 | 1 | 0 | 0 | Sea and Home surveys (Fable); Sea 02 (Opus) |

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
