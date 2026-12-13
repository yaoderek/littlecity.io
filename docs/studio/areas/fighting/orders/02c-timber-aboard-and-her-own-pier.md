# 02c her timber is taken aboard; fitted and mended at her own pier            (fix, small)
Model: Opus   Branch: studio/fighting/02c-timber-aboard   From: lights/main with 02b and 06a merged
Starts: when a logic slot is free, after 06a (the same folder). Browser: no. About 40 turns.

## What the player gets
Sinking a hulk leaves her timber on the water, and the Blocks are hers when she sails up and takes it. A gun
is fitted, and a hull mended, only where the shipwrights are: at her own pier.

## Why (the director's rulings on 02b's and 05a's Asks)
Today the Blocks are paid the moment the hulk sinks and the floating timber is only a drawing, so there is
nothing to sail to. And `fit()` and `mendHull` answer anywhere on the sea; only 02b's tag keeps the gun to
the pier.

## Done when
- **Paid aboard.** A sunk hulk pays nothing at the sinking. Her timber floats where she sank; when her ship
  lies within a column and a half of it the Blocks are paid once (the same 4 as today) and the timber is
  gone. Left alone it sinks after 120 s and pays nothing. Saved and loaded mid-way, it is still there.
- **The lines.** At the sinking: "Sunk. Her timber floats." At the taking: "Her timber aboard: 4 Blocks."
  (the number from the rules). Nine languages; the old "Sunk: 4 blocks of her timber" line is cut in all nine.
- **The show still draws it.** `hulk.show.ts` reads the rules' timber (there, taken, sunk) in place of its
  own timer; nothing else in the drawing changes. `ready=gun` still opens and plays (its scene test).
- **Her own pier.** `fit()` refuses unless she lies at her home pier (the rule the kit's crates use for
  "at the pier"); `mendHull` the same, as well as refusing at the helm. Each refusal has its reason for
  05b's and 02b's tags to say. Tests for both, at the pier and a column off it.
- An old save with a hulk already sunk and paid loads and pays nothing twice.
- `src/empire/lights/README.md`'s contracts list names 06a's five (`claimShips`, `shipsSeen`, `atHelmOf`,
  `landed`, `placeLongships`), a line each in the list's own style, from 06a's Result.
- Targeted tests (`src/life/lights/fighting`, `src/life/lights/sea/acts`, `src/empire/lights/fighting`),
  `src/empire/lights/sim.test.ts` once, typecheck and eslint on your files, the Free build line unchanged.

## Yours to touch
`src/life/lights/fighting/foes/hulk/**`, `src/life/lights/sea/acts/gun.rules.ts` and its lines and test,
the duel's `mendHull` and its test, the README's lines. Nothing in `src/life/lights/sea/` beyond `acts/gun.*`.

## Read
`docs/studio/HOW-TO-WORK.md`. Orders 02a's, 02b's, 05a's and 06a's Results (02b's and 06a's with the director's notes).

## Result   (the builder fills this in, then stops)
Built on `studio/fighting/02c-timber-aboard` in four commits: her own pier (`dc07f886`), the timber taken aboard
(`1aa36d74`), the README's lines (the commit after it), and this Result. No browser (the order's).

**Her own pier: done.** The rules cannot see the sea, so whoever offers the fitting or the mending says where the
ship lies: `Lying` = `{ x, z, helm, moving?, berth }`, in `src/empire/lights/fighting/pier.ts` (new, outside my
list: the gun's rules and the duel's are both life files and may not import each other, so the one rule had to sit
in `src/empire`). `offPier(lies)` is that one rule: null when she lies still within `PIER.reach` (0.5) of her own
berth, else `'helm'` or `'away'` (a column off, under way, nobody said, a broken word). The kit's crates have no
rules-side test of their own (only "mended, not launching, nobody at a helm" in the shell); the gun's tag in
`gun.show.ts` had a second one (2.5 columns of the berth). That one is gone: the tag now asks the rules
(`g.unfit(lyingOf(voyage))`), and `lyingOf` (exported from `gun.show.ts`) turns the voyage into a `Lying`.
- `gun.fit(lies)` and `gun.unfit(lies)`: `'fitted' | 'unmended' | 'helm' | 'away' | 'gold' | null`.
- `duel.mendHull(craft, lies)` and `duel.unmended(craft, lies)`: `'whole' | 'helm' | 'away' | 'blocks' | null`
  (at a helm by `atHelmOf` as before, or the `Lying`'s own `helm`).
- Proven by `gun.test.ts` "is fitted only where the shipwrights are" (a column off, 0.6 off, at the helm, under
  way, no word, a broken word: each refused with its reason and no gold taken; 0.3 off fitted) and "fitted once";
  `duel.test.ts` "mended tied up at her own pier" (helm, a column off, under way, no word, then mended at the
  berth; whole; too few blocks). Both tests ask the game for the berth (`homePier(new Stage(7), 7)`, which reads
  `berthOf`); no berth is a number in a test. The Stage takes ~10 s, so each file's `beforeAll` has 60 s.
- The prepared scenes fit the gun at the pier before she sails out: `hulk.scene.ts` and, outside my list, one line
  in `src/life/lights/fighting/foes/sloop/duel.scene.ts` (`fit({ ...pier, helm: false, berth: pier })` with
  `homePier(st, seed)`). Without it `ready=duel` would open with no gun.

**The timber paid aboard: done.** `hulk.rules.ts`: the sinking pays nothing and leaves `timber` (`x, z, at,
blocks`) where she went down. Her ship at the helm (`atHelmOf`) within `HULK.aboard` (1.5) of it takes it: the 4
Blocks once (`salvage`), `took` set, timber gone. Left `HULK.floats` (120) s it goes under: `lost` set, nothing
paid. The api adds `timber`, `took`, `lost`. Proven in `hulk.test.ts`: "three hits from the gun sink her and pay
nothing" (1.55 off nothing, 1.45 off paid, once, nothing more after), "her timber left alone sinks after 120 s"
(lying beside it off the helm takes nothing), "her timber saved mid-way" (30 s in, saved, loaded, still there,
taken after the load) and in the same test an old 02a save (sunk, paid, no timber in its bag) sailed over pays
nothing; "saved and read back" reads broken timber bags as null and never throws.

**The lines: done.** `hulk.sunk` is now "Sunk. Her timber floats." (no number) and `hulk.aboard` "Her timber
aboard: {n} Blocks" (plural), nine languages, Blocks by the glossary; the old "Sunk: 4 blocks of her timber" is
gone from all nine (the key's text was replaced). No lines were added for the refusals: the gun's tag is only up
at the pier, and 05b writes the mend tag's words.

**The show: done.** `hulk.show.ts` makes its timber from the rules' `timber` (at the sinking, or already floating
in a reopened game), starts the lift to her deck when the rules' `took` changes (and says "Her timber aboard"),
and lets the planks go under over 1.6 s when `lost` changes. Its own 2.6-column reach is gone. Nothing else in the
drawing changed. Not looked at in a browser.

**README: done.** `src/empire/lights/README.md`'s contracts list names `claimShips`, `shipsSeen`, `atHelmOf`,
`landed`, `placeLongships`, and one line for `offPier`.

**Tests run.** `src/life/lights/fighting src/life/lights/sea/acts src/empire/lights/fighting`: 13 files, 125
tests passed. `src/i18n/content.test.ts`: 25 passed. `src/empire/lights/sim.test.ts`: 16 passed. Typecheck clean.
Eslint clean on every file I touched. The Free build line: 78d81893f0ac28b8e2fbbaa8dc179c134e945fb1.

**Traps.** Only her ship at the helm takes the timber; a fleet ship sailing over it does not. A `Lying` must use
where she lies (`voyage.first`), not the drawn hull. `PIER.reach` 0.5 holds because she comes in to lie on her
berth exactly (the voyage's `landing()` gives the home berth a 6-column bonus); if Sea 03d lays her elsewhere
along the pier, `berth` in the `Lying` must be where she then lies.

**Asks.**
- 05b: the mend tag calls `duel.unmended(craft, lyingOf(voyage))` / `mendHull(craft, lyingOf(voyage))` (from
  `gun.show.ts`) and shows only on null or `'blocks'`. For a fleet ship, 06b passes that ship's own berth.
- Director: the gun's tag now shows only while she lies within half a column of her berth (it was 2.5). Worth a
  look in the built game at `ready=fitout` that it still shows.
- Sea 03d: `homePier` (fleet/scenes.ts) is what the gun's and duel's tests and both scenes ask for the berth.

## Director's notes (after the merge)
- Seen by me in the built preview at `81db8819`: "Gun · 250 gold" still shows over her at the berth in
  `ready=fitout` (seeds 7, 1) and `ready=voyage`. The narrower half-column rule holds on screen.
- For 05b: the mend tag asks `unmended(craft, lyingOf(voyage))` and calls `mendHull(craft, lies)`. For 06b:
  a fleet ship is fitted and mended at her own berth (`fleet.moor`), not the first boat's.
- Only her ship at the helm takes timber aboard; a fleet ship sent by order does not. That stands until
  06b is seen. The refusal reasons ("helm", "away") have no lines: the tag is simply not there.
