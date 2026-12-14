# 06 the nation slot, and the Red Sails noticing you            (core, rules then screen; by eye)
Model: Opus   Branch: studio/neighbours/06-the-nation-slot   From: lights/main with Neighbours 02 merged
Starts: after 02. May run beside 03, 04 or 05 (nations are their own folders). Browser: yes. About 140
turns: stop at 160 whatever is left, with the Result written.

## What the player gets
Before any fight, a friendly town warns of red sails and a red smudge sits on the map. When the Red Sails
notice you, a line is told, her horn sounds, her sails shake out, one longship stands on your horizon until
her first raid, and her fort and her sails are marked on the map.

## Done when
- **The slot**, `src/life/lights/nations/<name>/`, by HOW-TO-WORK's five files, `README.md` (at most 40
  lines) and `_template/`. One entry says: her home (a plan of parts from `src/parts/lights/nations.ts`'s
  pieces, and where the world sets it), what she sends (Fighting's raid and fleet kinds by name, never new
  fighting), what makes her notice (a fact: your light or boat within a distance of her coast, or a
  chapter), her notice line, her colours, how she falls (Fighting's) or is paid (tribute terms, or none).
- **The Red Sails moved in** as `nations/red-sails/` with today's numbers and look; `ready=redsails` and
  `ready=noticed` open as before. No tribute: she falls by war (lighthouse 6, Fighting's).
- **Heard of first.** While she is placed and unnoticed, a friendly or neutral town's hail adds her warning
  (02's key), and the map gets a soft red smudge on her side of the mist.
- **Noticed, seen.** A line told once in large type ("The Red Sails have seen your light"), her horn, her
  sails shaken out (today), and one longship sailing out to lie on the edge of your light, seen from your
  shore, until her first raid comes. `nations.marks()` gives her fort and sails, and the map shows them.
- **Her home fixed.** No knoll at her fort's gate on seed 7. Check by eye whether her buildings and piers
  stop walkers; if not, make them, or name it under Asks for Fighting.
- Pictures in `.context/neighbours-06/`: `smudge.png` (the map before), `noticed.png` (the line and her
  sails), `horizon.png` (her longship from your shore), `marked.png` (the map after).
- Tests: the notice fact, the marks, the warning key, an old save with `noticed` loads as it left.

## Yours to touch
`src/life/lights/nations/**`, `src/parts/lights/nations.ts`, the nation parts of `src/empire/lights/neighbours/` (`setNations`, `notice`), the map's
marks drawing, `src/app/ready/nations.ts`.

## Read
`docs/studio/areas/neighbours.md` (top), `docs/studio/areas/fighting.md` (top), `src/life/lights/nations/start.ts`.

## Not in this order
Any fight, raid or squad (Fighting). The Iron Fleet and the Grey Court (08).

## Result (the builder fills this in, then stops)
Branch `studio/neighbours/06-the-nation-slot`, commits e6660f79 and 9c6ab119 (and this one). Free digest is unchanged,
`78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.

**Done.**
- **The slot.** `defineNation` lives in `src/empire/lights/neighbours/nations.ts`. It makes content rules named
  `nation-<id>` with no bag, so her state stays in `state.nations` and `state.forts`. The folder
  `src/life/lights/nations/<name>/` holds the rules, lines, show (+css), scene and test. Also there are
  `entries.ts` (found by glob), `README.md` (36 lines) and `_template/`. The parts are `NATION_PIECES` and
  `NationPart` in `src/parts/lights/nations.ts`.
- **The Red Sails moved in** as `nations/red-sails/` with today's numbers. Her chapter 6, reach 40 and
  share [0.51, 0.64] are checked equal to `NOTICE_CHAPTER`, `NOTICE_REACH` and `FORT_SHARE`. She sends the
  raider `red-sails` and the foe `longship`. She falls by war at lighthouse 6, and her tribute is null.
  `ready=redsails` and `ready=noticed` open as before. They stay in `src/app/ready/nations.ts`.
- **Heard of first.**
  - The hail now warns of every installed nation that is placed, unnoticed and standing. It does so only when
    the town is friendly or neutral, not wary. The key is the town kind's `redSails`.
  - `marks().smudges` gives her waters once a hailed town has warned. The map draws a soft red three-lobe
    smudge (`smudge` art, 120 px) until her fort is seen or she notices you.
- **Noticed, seen.**
  - "The Red Sails have seen your light" is told once, in 34px italic ink-red, over her beacon, in nine
    languages. Her horn and her sails being shaken out are as they were.
  - One watcher longship then sails from her harbour to the first open water of your light (`watchWay`).
    She lies there with her sail half set and her oars shipped until her first assault (`count` > 0).
  - An old save that is already noticed finds her lying there with no moment replayed.
  - `marks()` gives the fort (from notice on) and her sail.
  - Ships that come home no longer pop back in at the mouth (`show.landed`).

**Not done.**
- **The knoll at her gate on seed 7.** Levelling it changes the world, and so the fingerprints of no-throw
  001-010 and opening/before. I left it. See Asks.
- **Walkers.** Her longhouse, huts, tower and jetty do not stop walkers. Fighting's landing knows only the
  palisade and gate. See Asks.

**Pictures** in `.context/neighbours-06/`:
- `smudge.png`: the map, with her red smudge on the right over the mist.
- `noticed.png`: the large line over her fort, with her sails out.
- `horizon.png`: her longship off the light, seen from your shore.
- `marked.png`: the map, with her fort and the watcher's sail.
- The purple-brown explored sea in the `redsails` and `noticed` scenes is how those scenes looked before.
  The baseline is `base-redsails.png`.

**Tests run** (via `tools/turn.sh heavy`). All pass.
- `src/life/lights/nations` (with `red-sails.test.ts`: the entry's numbers, the warning by stance, the smudge,
  the notice fact, the marks, the watcher, and old saves with and without `noticed`).
- `neighbours.test.ts`, `towns/kinds`, `i18n/content.test.ts`, `shared/content.test.ts`, `mapmarks.test.ts`.
- `app/ready/scene.test.ts` and `app/ready/nations.test.ts`.
- `world/big/no-throw/001-010.test.ts` and `opening/before.test.ts`, unchanged.
- tsc and eslint on the changed files are clean.

**Traps.**
- `red-sails` is already Fighting's raider name, so the nation's rules and lines are `nation-red-sails`.
- The nations' states are cached and re-read the next frame. A test of `marks()` right after `notice` needs one
  `frame()` first.
- `__lc.nations.moment()` replays the moment, so never call it from a print.
- A scene's `from` must be a listed SceneId, not a found scene's id.
- main.ts passes `marks()` through by spread, so smudges reach the map with only `MistMask` in
  `src/render/api.ts` gaining an optional `smudges`.

**Asks.**
- **Platform / world.** Level her gate's mouth (the knoll on seed 7) for new worlds only, behind a world
  version, so that worlds already made stay the same.
- **Fighting.** Make her longhouse, huts, watchtower and jetty block walkers and landing parties, as the
  palisade and gate do.
- **Neighbours 08.** A second nation needs the world to place her (`src/world/big/nations.ts`) before her
  entry can do anything. The slot reads her by id.

## After the merge (director, 2026-12-14)
Merged. The Free line unchanged; typecheck clean; eslint clean on the changed files; nations, neighbours, ready,
mapmarks, i18n, towns, opening/before and no-throw 001-010: 55 files, 224 passed. Seen on the preview:
`.context/director/d-rs-watch.png` (the watcher off the light's edge) and `d-rs-heard.png` (the map, a soft red
smudge in the mist). Seen there too, older than this order: a dark plum ring round Haverstock on the map (the
explored sea's dark water drawn on the map): a fix card. The Asks stand: the knoll needs a world version
(Platform), her buildings blocking walkers (Fighting), a second nation placed by the world (08).
