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

**Done**, all five steps, on `studio/platform/04-content-by-name`: 55a6900d scenes, d2794e6e lines, 3df83a5a rules,
57759d79 driftwood, 6d7ffe6a docs.

1. **Scenes by name: done.** A `*.scene.ts` under `src/life/lights/**` or `src/app/ready/**` that default-exports
   `defineScene` (`src/app/ready/scene.ts`) is found by `src/app/lights-ready.ts` (`FOUND`, an eager glob in that
   lazy chunk). It opens at `?empire=new&ready=<name>` and is listed at `?empire=scenes`. It starts `from` a
   listed scene, and its `up(lc)` runs once the page is up. No existing scene was moved or reflowed. A name
   clash with a listed scene or another file throws. Test: `src/app/ready/scene.test.ts`.
2. **Lines by name: done.** A `*.lines.ts` file holds `defineLines('<name>', { en, zh, … })`
   (`src/i18n/content.ts`). `addLines` in `src/i18n/index.ts` merges it into what `t()` reads, *after* the
   shared table, so it can never shadow a shared line. Content says its line with `lines.line(key, vars)`.
   `src/i18n/content.test.ts` checks every found file for:
   - a missing language or key
   - an extra key, or one without the name prefix
   - a key that is also a shared key
   - empty forms, differing `{details}`, a missing `other`

   The locales and `npm run translate` are untouched. `tools/translate/lines.test.ts` passes, and the scanner
   never sees content keys, because property calls are not scanned.
3. **Rules by name: done.**
   - A `*.rules.ts` file holds `defineRules({ name, read, install })` (`src/empire/lights/shared/content.ts`).
   - Purity is set by file name in `eslint.config.js`: the purity bans, and no imports from
     life/render/fly/ui/app/three or its own show/scene file. I checked this with a throwaway file; all 4
     errors fired.
   - `createEmpire(seed, saved, now, content = foundRules())` installs each one after the areas, sorted by
     name. Each gets the ctx, a tick, and its bag at `state.content[<name>]`.
   - The clock runs `ctx.contentTick(dt)` after the raids and before `checkChapter`.
   - `readState` keeps `content` as saved, so a bag whose content is gone stays untouched, and a save
     without `content` loads.
   - `contentOf(empire, rules)` gives the content's api.
   - Test: `src/empire/lights/shared/content.test.ts`.
4. **Trial card: done.** The folder `src/life/lights/sea/met/driftwood/` holds rules, show, lines, scene and
   test.
   - The log comes once the boat is mended, on open water 8–18 columns from the boat (or the fire).
   - Sailing within 3 columns pays 1 block (`salvage`) and the log is gone. Another comes at least 6 columns
     away after 300 s of play.
   - Drawn as a bleached log, rocking and turning slowly. It rises aboard as the bottle does, flies a block
     card, and shows "Driftwood: 1 block" on the sea's own pill (`.lc-sea-bubble`, not pressable) for 2.5 s.
   - Its numbers are in `DRIFT` in its rules file.
   - Pictures from the built game at 1440×900:
     - `.context/wt-studio-shell/.context/driftwood/driftwood-helm.png`: at the helm, the log ahead, left of
       the mast.
     - `.context/wt-studio-shell/.context/driftwood/driftwood-picked.png`: after pressing W, the pill reads
       "Driftwood: 1 block" and the card is flying. Blocks went 92 → 93.
   - `git diff --stat` of 57759d79:
     ```
     .../lights/sea/met/driftwood/driftwood.lines.ts    |  14 +++
     .../lights/sea/met/driftwood/driftwood.rules.ts    | 100 +++++++++++++++++
     .../lights/sea/met/driftwood/driftwood.scene.ts    |  37 +++++++
     .../lights/sea/met/driftwood/driftwood.show.ts     | 122 +++++++++++++++++++++
     .../lights/sea/met/driftwood/driftwood.test.ts     |  59 ++++++++++
     5 files changed, 332 insertions(+)
     ```
5. **Docs: done.** "Adding one piece of content" in `docs/studio/HOW-TO-WORK.md` (22 lines) points at the
   driftwood folder.

**Tests run** (all through `tools/turn.sh heavy`):
- vitest unit:
  - `src/i18n/` with `tools/translate/` (26)
  - `src/empire/lights` (174)
  - `src/app/lights.test.ts`, `src/app/lights-ready.test.ts`, `src/app/ready`, the content tests (51)
  - `src/life/lights/sea/met` with the i18n and scene tests (33)
- eslint on every changed file
- `npm run typecheck`, the full run at the end: clean
- `npm run perf:edit`: within budget. The first of three runs went over (town dress 37.27 / 36), which was
  noise; this work adds nothing to the edit path.

**Digest:** `node tools/digest.mjs | grep -v '^empire\.' | shasum` = `78d81893…`. The *whole* digest is
byte-identical to before (402 lines), so the driftwood adds nothing to it. The digest, the sim and the tests
never load content files; only the Empire's boot does, and tests pass their rules explicitly.

**Free build:** `bootLights` fetches content only after `?empire` is seen
(`await Promise.all([loadContentRules(), loadContentShows(), loadContentLines()])`), before any empire is
made or life is created. All three globs are lazy. In `dist`:
- each content file is its own chunk;
- no chunk statically imports a `driftwood.*` chunk (I checked every `import` in `dist/assets`);
- `index.html` preloads only the two small loader modules (`content-*.js`), not any content file.

**Traps**
- The built game has two chunks per content file (a re-export facade plus the body). This is harmless.
- `foundRules()` is module state, filled by the boot. Code that makes an empire before the boot gets no
  content.
- A content's `*.show.ts` is a system loaded later, and `allSystems()` resets its cache when shows load.
  This is fine because `bootLights` runs before `createLife` in `main.ts`.
- Never call `t('driftwood.found')` directly in shared code: the translate scanner would flag it as a missing
  shared line. Use `lines.line`.
- The scene lays the log 6 columns ahead of `berthOf`'s berth. The boat really moors about 4 columns off
  that, so the log ends up about 5 columns ahead-left of the bow. It is in view from the helm, and holding W
  picks it up.

**Left:** nothing in this order. From the helm the log is small (about 1.1 long) and reads as a pale stick at
5 columns. Derek may want it a little bigger.

**Asks**
- Sea owner: a helper in `src/life/lights/sea/start.ts` for showing a passing line on the sea pill (not
  pressable). Driftwood makes its own `div.lc-sea-bubble` in the `[data-ui="sea"]` layer. That is the same
  pill, but a helper would keep content out of the sea's DOM.
