# The defences

One defence is one folder here, `<name>/`, found by its file names (`index.ts`); nobody edits a list.

## Adding one

1. Copy `watch/` and rename. `<name>.rules.ts` default-exports `defineDefence({...})`
   (`src/empire/lights/fighting/defence.ts`): `name` (the folder's); `rides` (the kinds of her pieces it stands
   on: `'cannon'`, `'castle'`, `'barracks'`, `'tower'`, `'fountain'`, …); `reach` (columns from the beach within
   which it acts); `joins` (it stands with the Cannons, troops or squads) or `bell` (what it does to the plan at
   the bell: `sooner`, `sure` first balls, `around` columns with `torch` seconds and `putOut`).
2. Pure, like any `*.rules.ts`: its numbers live in it. `defend` reads `rides`, `reach`, `joins` and `bell`, never a name.
3. `<name>.lines.ts`: `defineLines('<name>', …)` in all nine languages, keys `<name>.name` and `<name>.does`.
4. `<name>.test.ts` (installed through `createEmpire`, and what it does to a raid); a sizing test of its own
   (`sizing.ts`, 300 seeds a raid size) in a file of its own; a `<name>.scene.ts` if it is seen.
5. Life hands `defend(plan, defencesOf(pieces, { from, hand, powers }), seed)` her pieces (here, `index.ts`).
