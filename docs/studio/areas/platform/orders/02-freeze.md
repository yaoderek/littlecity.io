# 02 the freeze                                                                (fix)
Model: Opus   Branch: studio/platform/02-freeze   From: lights/main at ca657242
Worktree: /Users/yaoderek/conductor/workspaces/littlecity/prague/.context/wt-studio-freeze   Port: 5302

## What the player gets
The game no longer stops dead for a second and a half when a trader's deal is taken, or when a block is
placed during a raid.

## Done when
- The frozen frame of 1.6–1.8 s is reproduced in the built game with a script (`ready=trader`: take a deal;
  `ready=raid`: place a block while the raid is on), measured, and its **cause named**: which call, in
  which file, doing what, shown by a profile or by timing marks, not by guessing. The art review that found
  it is `docs/lights/art-3.md` (search "1.6"); an earlier attempt wrote nothing down.
- If the fix is small and outside `src/empire/lights/**` (another agent is splitting those files now), it is
  made, the same script shows the longest frame at each of the two moments under 50 ms, and
  `npm run perf:edit` is within budget. If the fix belongs inside `src/empire/lights/**` or is large, write
  the cause and the exact change under Asks and stop.
- The measuring script is kept as `tools/freeze-check.mjs` so the director can run it after merges.
- Look once for the same cause at other moments (any gold spent, any building appearing, a ship launched)
  and list what you find.

## Yours to touch
Whatever file holds the cause, except `src/empire/lights/**` and `src/empire/lights-api.ts`.
`tools/freeze-check.mjs`.

## Read
`docs/studio/areas/platform.md` (top). `docs/lights/art-3.md` only around "1.6".

## Not in this order
The 86–115 ms first ship leaving a pier. The 160 ms first-click audio start. Any other speed work.

## Result   (the builder fills this in, then stops)
