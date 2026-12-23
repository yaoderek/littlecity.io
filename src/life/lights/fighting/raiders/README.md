# The raiders

One kind of raider is one folder here, `<name>/`, found by its file names (`index.ts`); nobody edits a list.

## Adding one

1. Copy `torchmen/` and rename. `<name>.rules.ts` default-exports `defineRaider({...})`
   (`src/empire/lights/fighting/raids.ts`): `name` (the folder's); `comes` (`'raid'`, or `{ assault: nation }`);
   `odds({ count, first })` (how likely, against the other kinds' odds; torchmen's are 1; 0: never);
   `size(people, first)` (raiders and ships); `shape` (the plan's: men and ships at most, the hull's hits, `aims`
   buildings or gold, seconds ashore, gold `takenBack`); `call` (`'bell'` or `'horn'`); `steal`; `lines`.
2. Pure, like any `*.rules.ts`: its numbers live in it. `planRaid` reads only `shape`, never a name.
3. `<name>.lines.ts`: `defineLines('<name>', …)` in all nine languages, keys `<name>.coming` ({piece}, {n}) and
   `<name>.comingEmpty`.
4. `<name>.test.ts` through `createEmpire(seed, saved, now, [rules])`; `<name>.scene.ts` from the `raid` scene,
   `raidAtMidday(st, () => contentOf(st.e, rules)?.next())` (`scenes.ts`), and its `<name>.scene.test.ts`.
5. Life asks `raiderOf(empire, raidId)` (here) for a raid's kind and hands `kind.shape` to `planRaid`.

## Never through another ship (Sea 37)

A raider that sails by rules calls `sailClear(ctx, { what: 'foe:<id>', me, want, pace, turn, dt, fits })` each tick and lies where it says (`src/empire/lights/fighting/hulls.ts`): it rounds land and every hull, bumps, and never sticks. A foe the duel moves (`moves: 'hunt'`) and a raid's own boats already do. Then add it to `KINDS` in `src/life/lights/sea/raid-traffic.test.ts`.
