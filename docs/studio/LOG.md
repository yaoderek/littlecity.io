# The log

Finished phases and old decisions, moved off the board. Newest first.

## Phase 0, Ground (2026-12-13)

Orders in `areas/platform/orders/`.
- 01 robot player: dropped by Derek (he is the playtester). Order kept for the record only.
- 02 the freeze: merged `19ba74c8`. Cause: the page's first AudioContext was built inside the first click.
  It is made at load now and the music shares it. Trader click 16.8 ms; raid click 33 ms, and 50–67 ms with
  the browser set to want a click before sound, as a real Chrome does. Touches Free build's sound (digest
  unchanged): needs Derek's yes before any deploy. `tools/freeze-check.mjs` re-measures it.
- 03 rules split: merged `c4c66542`. `empire.ts` 121 lines; rules in
  `src/empire/lights/{home,sea,fighting,neighbours,shared}/`; digests identical. Open: forts sit half in
  Neighbours (`fortOf`, `nation`), half in Fighting; `shared/look.ts` is one function across all areas.
- 04 content by file name: merged `9a416b9e`. `*.scene.ts`, `*.lines.ts`, `*.rules.ts` found by name, a
  saved bag per piece of content (`state.content[<name>]`), driftwood as the template
  (`src/life/lights/sea/met/driftwood/`), HOW-TO-WORK.md "Adding one piece of content". The director fixed
  one fault after the merge: a log beside the moored boat paid a block as the town opened.
- Sea survey: merged `9b8ad7fe`. Pictures were in `wt-studio-sea/.context/survey/`.

## Older decisions

- 2026-12-11: the Stall costs 60 (a newcomer following the guide could not reach 170).
- 2026-12-10, Derek: the dev preview lives on GitHub Pages, never on the live site; its front page starts
  the career itself, not a list of scenes.
