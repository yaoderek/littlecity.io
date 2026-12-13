# 04 content found by file name                                                 (core)
Model: Opus   Branch: studio/platform/04-content-by-name   From: lights/main at c4c66542
Worktree: /Users/yaoderek/conductor/workspaces/littlecity/prague/.context/wt-studio-shell   Port: 5305

## What the studio gets
One small piece of Empire content (a thing met at sea, a find, a kind of ship, a productive building, a
visitor) is **one folder of new files**, and adding it edits no shared file: not `src/app/main.ts`,
`src/app/lights.ts`, `src/app/lights-ready.ts`, `src/empire/lights/empire.ts`, any `tuning.ts`, nor a file
in `src/i18n/locales/`. Ten card builders can then work at once without a merge conflict.

## Done when (in this sequence; commit after each)
1. **Scenes by name.** A file `*.scene.ts` anywhere under `src/life/lights/**` or `src/app/ready/**`
   declares one prepared scene (its name, a one-line description, its set-up) and is found by file name,
   as `*.system.ts` is (`src/life/discover.ts` is the pattern). `?empire=new&ready=<name>` opens it and
   `?empire=scenes` lists it. The scenes already in `lights-ready.ts` and `src/app/ready/*.ts` stay where
   they are and keep working (another agent is editing a few of their lines now: do not move or reflow them).
2. **Lines by name.** A file `*.lines.ts` beside a piece of content holds that content's own player lines
   in all nine languages (one object by language, keys prefixed by the content's name) and is found by file
   name and merged into what `t()` reads. A test fails if any `*.lines.ts` lacks a language or a key in
   one. `npm run translate` and the existing checks on `src/i18n/locales/*.json` still pass and neither
   needs to know about these files. A key in a `*.lines.ts` may not shadow a key of the shared files (test).
3. **Rules by name.** A file `*.rules.ts` in a content folder is pure (it imports only what a file under
   `src/empire` may: make the lint's layer rule say so by file name) and is found by file name by the
   rules' assembler, in a fixed, sorted sequence so play stays deterministic. It gets what an area's rules
   get: the context (`src/empire/lights/shared/context.ts`), a tick, and **a saved bag of its own**
   (`state.content[<name>]`, plain data), so a piece of content can keep state without editing the save's
   shape. A save without the bag loads; a save holding a bag for content that no longer exists loads and
   keeps it untouched. Its numbers live in its own file, not in a `tuning.ts`.
4. **A trial card**, to prove 1 to 3: `src/life/lights/sea/met/driftwood/` (a log adrift, seen from the
   helm; sailing within 3 columns of it once pays 1 block and it is gone; it comes again elsewhere after
   five minutes of play). Its rules, its drawing (a `*.part.ts` or a system, small and plain), its line
   ("Driftwood: 1 block" on the shared pill) in nine languages, its test, its scene `ready=driftwood`.
   `git diff --stat` for that commit shows **only** files inside its folder. One picture of it from the
   built game at 1440 × 900.
5. **The slot rules written**: a section "Adding one piece of content" in `docs/studio/HOW-TO-WORK.md`, at
   most 25 lines: the folder, the five files, what each may import, how to open its scene, and the list of
   shared files a card never edits. Point at the driftwood folder as the template to copy.
- Throughout: `node tools/digest.mjs | grep -v '^empire\.' | shasum` stays `78d81893…`; the whole digest
  changes only by what the driftwood adds, and you say exactly how; typecheck, lint, the targeted tests and
  `npm run perf:edit` pass; Free build loads no Empire content file (check the built chunks or say how you
  know).
- **Cut line.** If by about turn 110 step 4 is not begun, stop after the step you are on and write the
  rest under "Left" in the Result: a fresh agent takes it.

## Yours to touch
`src/app/lights.ts`, `src/app/lights-ready.ts` (add the registry; leave the scenes' bodies), `src/life/discover.ts`
or a sibling, `src/i18n/**` (the loader and a test; not the nine `locales/*.json`), `src/empire/lights/empire.ts`,
`src/empire/lights/shared/{context,state,clock}.ts`, `eslint.config.js`, `docs/studio/HOW-TO-WORK.md`,
`src/life/lights/sea/met/driftwood/**`. Another agent is working in `src/empire/lights/sea/**` and
`src/empire/voyage/**`: do not edit there.

## Read
`docs/studio/areas/platform.md` (top). `src/empire/lights/README.md`. `src/life/discover.ts`.
`docs/studio/STUDIO.md` section 7, "What a slot must be" only.

## Not in this order
Moving the existing scenes, lines or rules into the new shape. The Sea's own slots (its orders 07 and 08
build them on this). Any change to what a player sees, beyond the driftwood.

## Result   (the builder fills this in, then stops)
