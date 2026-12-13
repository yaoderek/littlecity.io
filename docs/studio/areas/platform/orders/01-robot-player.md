# 01 robot player                                                              (core)
Model: Opus   Branch: studio/platform/01-robot-player   From: lights/main at ca657242
Worktree: /Users/yaoderek/conductor/workspaces/littlecity/prague/.context/wt-studio-robot   Port: 5301

## What the studio gets
A script, `node tools/robot.mjs`, that plays the **built** game from a fresh start (`/?empire=new&seed=7`)
the way a newcomer would: it does only what the guide's note and pointer tell it, and nothing it would have
to already know. It is the check after every merge and the measure of how long the campaign is.

## Done when
- `tools/robot.mjs` builds nothing itself: it is given a URL of a served build and drives it with Playwright
  at 1440 × 900. It reads the guide's current step from the page (the note's text, what the pointer points
  at), acts on it, and waits for the step to change.
- It writes to `.context/robot/<run>/`: a picture at every step, `report.json` and `report.md` with each
  step's name, the seconds it took, and **where it got stuck** (a step that did not change in a set time,
  with the picture, the note's text, and the browser's console errors).
- At each chapter's start it stores the saved game (the storage the game itself writes) as
  `.context/robot/<run>/saves/chapter-N.json`, and `--from <file>` starts a run from such a save.
- `--budget <seconds>` ends a run cleanly with a report, so no single run is longer than about three
  minutes; a long play is a chain of runs, each from the last one's save.
- If the shell already has a way to run game time faster for tests, the robot can use it (`--speed`). If it
  has none, do not add one: write it under Asks.
- You have run it on this build and the Result says exactly how far a newcomer gets and why it stops there.
  Getting stuck is a finding, not a failure of this order: do not fix the guide or the game.
- A short `tools/robot.README.md`: how to run it, what the report means, how to add a step it cannot do.

## Yours to touch
`tools/robot.mjs`, `tools/robot/**`, `tools/robot.README.md`. If the guide exposes nothing the robot can
read, you may add read-only `data-` attributes in `src/ui/lights/guide/**` (no change to what the player
sees, Free build digest unchanged). Nothing else.

## Read
`docs/studio/areas/platform.md` (top). `src/ui/lights/guide/` (its README or header comments, `steps.ts`).
The first director's `guide.mjs` and `open.mjs` in the join-a folder named in the brief, as starting points.

## Not in this order
Fixing anything the robot finds. Chapters past where the guide ends. Phones. Running it in CI.

## Result   (the builder fills this in, then stops)
