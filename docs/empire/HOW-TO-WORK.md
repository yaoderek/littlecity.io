# Empire: how to work (every owner reads this first)

You are one of eight owners building **Little Empire**, a second way to play
Little City. Derek (the game's author) approved the design on 2026-12-09 and
asked for it to be ambitious, beautiful and well thought out: "almost a
different game", not a feature tacked on. You own a whole domain end to end.
Nobody reviews your pictures before Derek does, so look at them yourself.

## Read, in this order

1. `docs/superpowers/specs/2026-12-09-little-empire-design.md` (all of it).
2. `docs/empire/CONTRACTS.md` and `src/empire/api.ts`.
3. `docs/swarm/CONTRACTS.md` (how the game's code is laid out and found),
   `docs/swarm/ART.md` if you draw anything, and the README or header
   comment of every folder you touch.

## Where to work

- Your worktree: `/Users/yaoderek/conductor/workspaces/littlecity/prague/.context/wt-empire-<owner>`,
  branch `empire/<owner>`, `node_modules` already linked. Work only there.
  Never switch branches, never touch another worktree or the `prague`
  folder itself: other chats share them.
- Commit after every unit of work, with a plain sentence saying what the
  game now does. No Co-Authored-By or "Generated with" lines.
- Never push, never deploy, never run `tools/deploy-pages.sh`.
- Do not start sub-agents.

## Derek's Mac is shared

It has 16 GB of memory and one graphics card, and seven other owners are
working beside you.

- Run typecheck, lint and tests only through `tools/turn.sh heavy <command>`
  (three at a time), and only on what you changed:
  `tools/turn.sh heavy npx tsc --noEmit`,
  `tools/turn.sh heavy npx eslint src/empire`,
  `tools/turn.sh heavy npx vitest run --project unit src/empire/purse.test.ts`.
  **Never** run `npm run check`, a whole `vitest run`, or the e2e project
  whole. The orchestrator runs the full gate.
- Anything that opens a browser (`npm run shots`, one e2e file, a script of
  your own with Playwright) goes through `tools/turn.sh gpu <command>` (two
  at a time). Keep each run short, close the browser, leave no dev server
  running when you stop.

## What "good" means here

- **It is still Little City.** Placing a block is the interface. If a number
  or a choice can live in the town, it does not get a panel.
- **Make it obvious.** Anything that happens must read from the default view
  without zooming: costume, an ordered moving group, effects above head
  height. "Could a stranger name it in two seconds?"
- **Things do not shrink or fade out of existence.** They leave by walking,
  sailing, folding up with a puff, or being carried.
- **Never lose what the player built or saved.** Nothing in Empire deletes a
  placed block or writes a Free build key (CONTRACTS section 4).
- **Free build does not change**: not a pixel, not a millisecond. Every
  empire path is behind `empireOf(stage)` or the mode.
- **Phones first for speed.** Respect the quality governor
  (`src/render/quality.ts`). Every new moving thing has a cap per device and
  a cheaper form at the rough levels.
- **Deterministic.** No `Math.random()`, no clock inside logic: time is
  passed in, chance is `rand(seed, …)`.
- **Every line the player reads goes through `t()`** in plain English; the
  orchestrator has it translated (do not edit the locale files).
- A visible bug you find on the way gets fixed if it is in your files, and
  written in your requests file if it is not.
- Follow the code around you: its naming, its header comments that say what
  a file is for, tests beside the code.

## Done means

1. Typecheck and lint clean on your files; tests for your rules beside the
   code, passing.
2. You have looked at it running (a picture or a short browser run through
   `tools/turn.sh gpu`) and it looks right.
3. Your branch is committed. Your last message says: what works, what does
   not yet, what you changed outside your own files, how to see it (address
   and steps), and anything Derek should decide.
