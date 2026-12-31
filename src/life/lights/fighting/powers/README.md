# Powers (Fighting, order 08a)

A power is one folder, `powers/<name>/`, found by its file name; nobody edits a list.
- `<name>.rules.ts` default-exports `definePower({ name, price })` (./define.ts). Its blast and fire are the raid's
  (src/life/lights/raid/).
- `<name>.lines.ts`: `<name>.name`, `<name>.price` in all nine languages.

./powers.ts holds the rules, by name only: the price (each one bought makes the next of it 15% dearer), buying, giving,
spending. The shell asks the drawer, `contentOf(empire, powers)` (./powers.rules.ts), or the Empire's own
`powers()`/`buyPower`/`usePower`. Saved in `s.powers` and `s.powersBought`.

Today: lightning, the bomb, the Big One. (Home 45: the fog and the wave are gone; no button ever sold them.)
