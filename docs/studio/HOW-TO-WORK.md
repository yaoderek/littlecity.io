# How to work (every agent reads this first, and little else)

**Tests and the gate** (Platform 34, 2026-12-24; wins over what is below). Write a test only for what would really hurt if
it broke unseen: saves load, old ones too; gold and Blocks never lost, doubled or stuck; no crash, no NaN; the player can
never get stuck; the Free game unchanged; the build's own rules (translations, module borders, the free graph). No test for
a number, a look, a feel, a wording, that a scene opens (`src/app/ready/scenes.test.ts` opens one; open your play link yourself) or
that something is gone. Browser tests are three (`tests/e2e`) and stay three. Check with `tools/check.sh <files>`, on
GitHub, not on the Mac. The gate (`gate.yml`) never holds up a publish to the dev site; it is green before the live site.

You are one member of a small studio building **Little Empire: The lights went out**, a second mode of the
hand-drawn browser city builder Little City. The player lands with one boat on a big world under mist,
builds a town whose light clears the mist, sails, trades, fights, and in the end relights the Great
Lighthouse. Derek Yao is the game's author; the director (the chat that started you) answers to him.

## Read three things

1. This page.
2. The top section of your area's brief, `docs/studio/areas/<area>.md` (Direction, The core, Slots).
3. Your work order, `docs/studio/areas/<area>/orders/NN-name.md`, and only the files it names under Read.

Do not read `docs/lights/**` or the design document unless your order names a section. Folder READMEs and
header comments in the code you touch are the place to learn how that code works.

## Where and how

- Work only in your own worktree and branch, named in your order. Never switch branches, never touch another
  worktree or the `prague` folder itself. Never push, never deploy, never start sub-agents.
- Touch only what your order lists under "Yours to touch". If you need a change anywhere else, write it
  under Asks in your order's Result and carry on without it. The shared files that cards never edit:
  `src/app/main.ts`, `src/app/lights.ts`, `src/app/lights-ready.ts`, `src/empire/lights/empire.ts`,
  `src/empire/lights/tuning.ts`, and any language file another agent also edits.
- Commit after every unit of work, with a plain sentence saying what the game now does. No "Co-Authored-By"
  or "Generated with" lines.
- Derek's Mac is shared. Typecheck, lint and tests only through `tools/turn.sh heavy <command>`, and only on
  what you changed (`npx vitest run --project unit <your files>`). Never the whole suite. Anything that
  opens a browser only through `tools/turn.sh gpu <command>`, one short run at 1440 × 900.
- Do not wait. No sleep loops, no polling, no foreground job over about four minutes. If something long must
  run, commit, write your Result, and stop: a fresh agent will pick it up.
- Stay within about 150 turns (about 80 for a card). If the order cannot be done in that, do the part that
  can, say so in the Result, and stop.

## Adding one piece of content

One thing (a find, a sea event, a small rule) is one new folder of files, found by their names; nobody edits
a list. Copy `src/life/lights/sea/met/driftwood/` and rename. Each file `export default`s one thing:

- `<name>.rules.ts` `defineRules` (`src/empire/lights/shared/content.ts`): pure (lint: no clock, no chance
  but `rand(seed, …)`, no DOM); imports core to empire, never life, render, ui, app, three. It gets the ctx,
  a tick and its saved bag `state.content.<name>` (read it so that a missing or broken bag never throws).
  Its numbers live in it, never in a `tuning.ts`.
- `<name>.show.ts` `defineSystem`: its drawing, under `src/life/**`; reads the rules with
  `contentOf(empireOf(stage), rules)`. Uses the shared pieces (the sea pill, block cards), never a new kind.
- `<name>.lines.ts` `defineLines('<name>', { en, zh, … })`: all nine languages, keys `<name>.<what>`; said
  with `lines.line(key, vars)`. Never in `src/i18n/locales/*.json`, never a shared line's key.
- `<name>.scene.ts` `defineScene` (`src/app/ready/scene.ts`): starts `from` a listed scene and sets up yours;
  opens at `?empire=new&ready=<name>`, listed at `?empire=scenes`. May import what `src/app` may.
- `<name>.test.ts`, only if it keeps something in the save or pays: the rules through
  `createEmpire(seed, saved, now, [rules])`. The lines and the scenes are checked by the shared tests.

A card never edits `main.ts`, `lights.ts`, `lights-ready.ts`, `empire.ts`, `state.ts`, `clock.ts`,
`context.ts`, a `tuning.ts`, `eslint.config.js`, `src/i18n/**` or any `*.system.ts`: its `git diff --stat`
shows its folder only. Free build never loads these files (the Empire's boot fetches them).

## What the game must be

- **Free build never changes.** Empire is reachable only with `?empire=…`. If your work changes
  `node tools/digest.mjs | grep -v '^empire\.' | shasum` from `78d81893…`, undo it.
- **Every line the player reads goes through `t()`, in all nine languages, in the same change.** Follow
  `docs/empire/glossary.md` for the game's words.
- **It happens in the town or on the sea, not in a panel.** Menus are small and built from the shared screen
  pieces; do not invent a new kind of card, pill or bubble.
- **The look is working: hold to it.** Derek, playing on 2026-12-13: "I really love the aesthetic, what
  you've done with the colour. It really feels very alive… continue to force this aesthetic." New things
  match what is there; nobody brings a new palette.
- **One way to act: E.** The nearest thing wears its word; E, Enter or a click does it. Derek is "a big
  fan". At a helm the view follows the cursor (no drag), and a gun is aimed by the cursor's circle.
- **Warm, cosy, calm.** The reference is the game Sky. Nothing flickers, pops, crawls or floats about; if it
  moves, it moves smoothly and for a reason. One look per thing, small on screen. Draw your own effect for
  your own thing; never borrow one that means something else.
- **Nothing repeats on a loop.** No coin, sound or pop for steady income; rewards show for one-time things.
- **No timers on screen**, no research trees, no building levels.
- **Nobody walks through the ground** and no boat passes through land, a dock or another hull.
- **A visible bug you find on the way gets fixed** if it is in your files, and written under Asks if not.

## Done means seen

Your order is done when:

1. Its "Done when" list holds.
2. A **prepared scene** opens the game already set up with your thing in front of the camera within ten
   seconds (`?empire=new&ready=<scene>`). It needs no test of its own.
3. You have looked at it once in the **built** game and saved the picture; the picture's path is in your
   Result. Judge it honestly: if it is ugly, cluttered or hard to read at the usual zoom, fix it or say so.
4. Your targeted tests, typecheck and lint pass, and `npm run perf:edit` is within budget if you touched
   anything that runs on an edit or every frame. If you touched anything the world is made from (the town
   maker, `src/life/lights/towns/grow.ts`, `src/world/**`, terrain, or what `generateEmpireWorld` calls),
   also run `src/world/big/no-throw/001-010.test.ts` and `src/life/lights/opening/before.test.ts`: a world
   once made must be made the same, or saved Empires move. Never re-take their fingerprints.
5. You have filled in the Result section of your order (done, not done, pictures, tests run, traps, Asks),
   committed, and stopped.
