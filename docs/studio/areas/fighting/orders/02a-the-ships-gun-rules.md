# 02a the ship's gun, by the rules            (core)
Model: Opus   Branch: studio/fighting/02a-the-ships-gun-rules   From: lights/main at 3bd95322 or later
Starts: now (Sea 04 has merged). May run beside 03a. Browser: no. Its seen half is 02b.

## What the player gets
At the helm, a foe within reach of her gun wears Sea's one ring and the word "Fire". The ring is wide when
her side first faces the foe and draws tight while she holds it there; a click, E or Enter sends a ball that
lands inside the ring. Sea's bandit sloop and sea serpent can now be written: a thing at sea can be a foe.

## Done when
- **A foe.** Any rules (an area's, or a content's `<name>.rules.ts`) can put foes in the world and be told
  when one is struck: one new rule on the shared context, in a new file `src/empire/lights/fighting/foes.ts`
  (suggested: `ctx.claimFoes(name, list, struck)`), and one `Empire` member that lists them all. A foe says:
  its id, where it lies (columns), its hull's radius (0.9 if left out), the hits it takes and has taken,
  whether it is afloat or ashore, and its heading if it has one. Old saves and Free build are untouched.
- **`src/life/lights/sea/acts/gun.act.ts`**, found by its name, nothing else in Sea changed: its targets are
  every foe afloat within reach, each `foe: true`, each with `r` the ring's size now, so Sea's ring draws the
  tightening with no new drawing. Its word: "Fire"; "Loading" while the crew reloads; "No gun" with none
  aboard; "Turn her side" when the foe is in reach but off her bow or stern.
- **`gun.rules.ts` beside it** (`defineRules`, pure, its numbers at its top as `GUN`), which makes true:
  - Reach 12 columns from her. The gun bears when the foe is more than 35° off her bow and off her stern.
  - The ring is 3.0 columns wide (radius) when the gun first bears and 0.5 after 2.0 s of bearing. Every
    second in which her heading or the foe's changes by more than 20° takes a second of that back; losing
    the bearing or the reach opens it wide again.
  - Fired, the ball is 0.9 s in the air and lands at a point inside the ring, any point as likely as another
    (`rand(seed, 'gun', …)`: the same seed and moves give the same falls). It is a hit when it lands within
    the foe's hull radius of where the foe then is. So: tight always hits a hull of 0.9; wide hits about one
    time in eleven. A hit tells the foe's owner (`struck`); a miss is a splash at that point. Both are
    readable by a drawing (where, when, hit or miss) for 02b.
  - Reload 3.6 s for each gun. A ship fires one gun a click; a galleon's six a side fire as six balls.
  - `own`: the ring's radius at which one ball in two hits (about 1.27 for a hull of 0.9), exported: orders
    04a and 06a fire guns nobody's hand is on at that size.
  - **Her guns.** A shipyard ship has the `guns` the rules already give her (`Ship.guns`: cog 1, galleon
    12, six a side). The first boat has none until one is fitted at the pier, once, for 250 gold (the
    Cannon's price: 3.2 minutes of the town's gold at the Flag); that it is fitted is kept in this
    content's own bag. The call to fit it and its price are in the rules' `api` for 02b's pill.
- **One real foe to fire at**, a new folder `src/life/lights/fighting/foes/hulk/` (`hulk.rules.ts`,
  `hulk.lines.ts`, `hulk.scene.ts`, `hulk.test.ts`; its drawing is 02b's): a burnt-out longship adrift.
  She lies 10 to 20 columns from the boat in open water, drifts a column a minute, takes 3 hits, never
  fires. Sunk, her timber is 4 blocks, given once; another comes after 600 s of play. Scene `gun`: seed 7,
  the first boat fitted with a gun, at sea, the hulk 9 columns off her beam, the helm not taken.
- **Lines** in nine languages (`gun.lines.ts`, `hulk.lines.ts`): the four words above, "Gun · {n} gold",
  "A hit!", "Short", "A burnt longship, adrift", "Sunk: {n} blocks of her timber".
- **Tests** (`gun.test.ts`, `hulk.test.ts`, the foes' test beside `foes.ts`), each through
  `createEmpire(seed, saved, now, [rules])`: a foe claimed is listed and struck; reach and bearing at their
  edges; the ring's size at 0, 1 and 2 s and after a hard turn; over 400 seeded balls, tight hits every time
  and `own` between 45% and 55%; reload; no gun, no shot; the fitting paid once and kept through a save;
  a broken or missing bag never throws; the scene opens with the hulk in reach and the act offered on it.
- Targeted tests pass (`src/life/lights/sea/acts`, `src/life/lights/fighting`, `src/empire/lights/fighting`,
  `src/life/lights/sea/scenes.test.ts`, `src/app`), typecheck and eslint clean on your files, the Free build
  line unchanged.

## Yours to touch
New: `src/life/lights/sea/acts/gun.act.ts`, `gun.rules.ts`, `gun.lines.ts`, `gun.test.ts`;
`src/life/lights/fighting/foes/hulk/**` (no `.show.ts`); `src/empire/lights/fighting/foes.ts` and its test.
Lines only: the rule's line in `src/empire/lights/shared/context.ts`, its name in
`src/empire/lights/fighting/rules.ts`, the member in `src/empire/lights-api.ts`. Nothing else of Sea's.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/fighting.md` above the rule. `src/life/lights/sea/acts/`
(`README.md`, `act.ts`, `net.act.ts` with `net.rules.ts`). `src/life/lights/sea/met/driftwood/` (a thing at
sea found by file name, told where the boat is).

## Not in this order
Any drawing, any picture, the browser (02b). A foe that fires back, her own hull, boarding (05a). The town's
Cannon (04a). The old sea fight in `src/life/lights/battle/`: leave it as it is.

## Director's notes (2026-12-13, at the start)
- `src/life/lights/sea/acts/acts.test.ts` keeps a hand-written list of the act files: add `'gun'` to it
  (that one line is yours).
- Contents are found across `src/` by file name (`*.rules.ts`, `*.lines.ts`, `*.scene.ts`), so the new
  folder `src/life/lights/fighting/foes/hulk/` needs no list edited. Sea 07a's Result
  (`docs/studio/areas/sea/orders/07a-met-at-sea-rules.md`) says how a thing at sea by the rules is told
  where the boat is; read it before writing the hulk.
- 03a runs beside you and also edits `src/empire/lights/fighting/rules.ts` and `src/empire/lights-api.ts`.
  Keep what you add to those two as whole new lines, not edits of lines that are there, so the join is clean.
- Port: none (no browser). Worktree: `.context/wt-studio-gun`.

## Result   (the builder fills this in, then stops)
Say first: the names other orders call (the foe rule, the `Empire` member, the rules' `api`, `GUN`, `own`).

Built on `studio/fighting/02a-the-ships-gun-rules` in three commits: the foe rule (`0148b1e0`), the gun's rules
and act (`17e5fdaa`), the hulk and its scene (`799f86a6`). No browser was opened (the seen half is 02b).

**Names other orders call**
- The foe rule, `src/empire/lights/fighting/foes.ts`: `ctx.claimFoes(name, list, struck)` in any rules' install.
  `list()` returns `FoeClaim[]` (`id`, `x`, `z`, `r?` (default `FOE_HULL` 0.9), `hits`, `taken`, `afloat`,
  `heading?`) and is asked again whenever foes are wanted, so it is always the owner's own state. `struck(id)`
  is called once for each ball that hits. Rules-side helpers: `foesOf(ctx)`, `strikeFoe(ctx, id)`, and where she
  is, `tellHer(ctx, her)` / `herOf(ctx)` (told by the gun's act at the helm; null until then; not saved).
- The `Empire` member: `foes(): readonly Foe[]` (a `FoeClaim` with `owner`, `r` and `heading` filled in).
- The gun's rules, `src/life/lights/sea/acts/gun.rules.ts`, `contentOf(empire, gun)`: `her(h)`, `foes()`,
  `ring(id)`, `state(id)` (`'fire' | 'loading' | 'none' | 'side' | 'far'`), `fire(id)`, `guns(craft?)`,
  `balls` (in the air: `from`, `to`, `fired`, `lands`), `falls` (`x`, `z`, `at`, `hit`, the last 6 s), and for
  02b's pill `price` (250), `fitted`, `fit()`.
- `GUN` (reach 12, arc 35, wide 3.0, tight 0.5, lay 2.0, hard 20, flight 0.9, reload 3.6, price 250),
  `own` (= 0.9 × √2 ≈ 1.273), and `landing(seed, shot, i, r)`, the one place a ball's fall is drawn by lot.
- The hulk, `src/life/lights/fighting/foes/hulk/hulk.rules.ts`, `contentOf(empire, hulk)`: `id`, `at`,
  `heading`, `taken`, `sunk`, `last` (`x`, `z`, `at`, `blocks`: the pill's), `lay(x, z, heading?)`; `HULK`.
  Scene `gun` (`hulk.scene.ts`, `GUN_SCENE`).

**Done, and the test that proves each**
- A foe: claimed foes are listed by the Empire with owner, radius and heading, struck tells the owner, a list
  that throws or lies gives none, and nothing is saved by the rule (`foes.test.ts`, 5 tests). The context and
  `Empire` got one member each, and `fighting/rules.ts` got two whole new lines (`installFoes(ctx)`,
  `...foesApi(ctx)`) plus imports.
- `gun.act.ts`: every foe afloat is a target (`foe: true`, `reach` 12, `r` the ring now). The word is "Fire",
  "Loading", "No gun" or "Turn her side". Act test in `gun.test.ts` ("the act: …"). `acts.test.ts` lists
  `'gun'`.
- Reach and bearing at their edges: 12 / 12.1, 34°/36°, 144°/146°, and either side (`gun.test.ts`, "reaches
  12 columns…").
- The ring: 3.0 / 1.75 / 0.5 at 0, 1 and 2 s. A 30° turn of hers or the foe's takes a second back. A slow turn
  costs nothing. Losing the bearing, the reach or the helm opens it wide ("the ring is 3 wide…", "losing the
  bearing…").
- The balls: 0.9 s in the air. A hit tells the owner. A miss is a fall with `hit: false`. Falls are kept 6 s.
  The aim leads a moving foe ("a ball is 0.9 s…", "aims where a moving foe…").
- Over 400 balls each for seeds 1, 7 and 42: tight hits every time, `own` 45 to 55%, wide 5 to 14%. The same
  seed gives the same falls ("over 400 balls…"). A galleon's broadside is 6 balls, and all 60 hit when tight.
- Reload 3.6 s, and a galleon's two sides each load their own ("reloads in 3.6 s…").
- No gun, no shot: the first boat unfitted, the dinghy and a skiff ("no gun, no shot…").
- The fitting is paid once (250 gold), needs her mended and the gold, and is kept through a save ("the first
  boat's gun is fitted once…").
- A broken or missing bag never throws, for gun and hulk alike (`gun.test.ts`, `hulk.test.ts`).
- The hulk:
  - It comes only once she is at the helm, 10 to 20 columns off on open water (2 all round).
  - It drifts a column a minute and stops short of land.
  - Three hits from the gun sink it for 4 blocks, given once.
  - The next comes after 600 s.
  - It is saved and read back (`hulk.test.ts`, 6 tests).
- Scene `gun` (seed 7) opens as the shell opens it: the kit and the gun aboard, the hulk 9 columns off her beam,
  the helm not taken, and the gun offered on the hulk with "Fire" (`hulk.test.ts`, "its scene opens…").
- Lines in nine languages: `gun.lines.ts` (fire, loading, none, side, price, hit, short) and `hulk.lines.ts`
  (name, sunk, counted).
- Tests run: `src/life/lights/sea/acts src/life/lights/fighting src/empire/lights/fighting
  src/life/lights/sea/scenes.test.ts src/app src/i18n/content.test.ts`, 24 files and 157 tests, all passed.
  Typecheck is clean, eslint is clean on my files, and the Free build line is still `78d81893…`.

**Not done**
- No drawing, pill or picture (02b). The order's "Done means seen" picture belongs to 02b.
- The pier condition for fitting the gun is not in the rules: `fit()` asks only that she is mended and the gold
  is there. 02b's pill offers it only at the pier.

**Traps**
- The gun knows where she is only through the act. `targets(w)` calls `her()` each frame at the helm, and after
  0.5 s of play with no word the gun treats her as gone from the helm: the ring opens, `state` is `'far'`. A
  test or a fleet order that fires a gun without the act must call `her()` itself each tick.
- The act reads the craft from the real voyage (`w.voyage.craft`), which `ActWorld`'s type does not list. A
  world without it counts as the first boat.
- `foes()` and `state()` call each owner's `list()` every time. Keep a `list` cheap.
- A hulk is laid only from `herOf(ctx)`, so with the gun's act absent (a test without it) no hulk ever comes.
- Reload is compared with a 1e-6 margin: `s.played` is a sum of floats.

**Asks**
- `src/empire/lights/README.md` (the contracts list): add "Any rules may call `claimFoes` (fighting/foes.ts);
  the Empire lists them with `foes()`". It is not mine to touch.
- Sea (`act.ts`): put `craft` in `ActWorld['voyage']`'s `Pick` so the gun's act need not cast to read it.
- 02b: offer "Gun · 250 gold" (`gun.price`) only at the home pier, and draw `balls` and `falls` ("A hit!",
  "Short") and the hulk with "Sunk: 4 blocks of her timber" from `last`.
