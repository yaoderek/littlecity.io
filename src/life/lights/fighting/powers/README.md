# Powers (Fighting, order 08a)

A power is one folder, `powers/<name>/`, found by its file name; nobody edits a list.
- `<name>.rules.ts` default-exports `definePower({ name, price, mark, lasts, foe, own, breaks, raid? })` (./define.ts):
  its price, the circle or line it is put down with, what it does to a foe's vessel and to hers, and the stone it breaks.
- `<name>.lines.ts`: `<name>.name`, `<name>.price` (and `<name>.mark` if it is put somewhere new) in all nine languages.
- A test, and a scene (`*.scene.ts`) showing it.

./powers.ts holds the rules, by name only: the price (each one bought makes the next of it 15% dearer), buying,
spending where it is put, fogs as veils (src/empire/lights/fighting/foes.ts: no gun laid at a ship in one draws tighter
than wide), a wave striking and carrying foes along its line (never onto land), the longships made late, and claimed
stone. The shell asks the drawer, `contentOf(empire, powers)` (./powers.rules.ts): `list`, `buyPower(name)`,
`usePower(name, at)`, `fogs`, `late(id, at)`. A wave's use says what the shell does to hers: `own` (carry and hit her
vessels) and `ruins` (her Docks and Stalls where its line ends on her shore).

Saved: `raid: true` powers (lightning, the bomb, the Big One, whose blast and fire are the raid's in
src/life/lights/raid/) where they always were, `s.powers` and `s.powersBought`, through the Empire's own
`powers()`/`buyPower`/`usePower` unchanged; every other power, the fogs, broken stone and late longships in
`s.content['@powers']`, written only once one is bought.

Stone: a rules claims it in its install, `ctx.claimStone(id, { x, z })`; only a power with `breaks` (the Big One,
within 6 columns of where it falls) breaks it; `broken(ctx, id)` (from src/empire/lights/fighting/rules.ts) answers.

Today: lightning 60, fog 150 (circle 8 on water, 30 s), bomb 200, wave 400 (line up to 16 on water), the Big One 1000.
