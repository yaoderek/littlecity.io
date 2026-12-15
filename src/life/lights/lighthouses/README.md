# Adding a lighthouse

Copy `firstlight/` and rename it: the simplest of them, gold only, with its own drawing beside the plain tower.

1. A lighthouse is a folder here named for it, `<name>/`, with five files: `<name>.rules.ts`, `<name>.lines.ts`, `<name>.scene.ts`, `<name>.test.ts`, and `<name>.show.ts` only if it is drawn its own way.
2. The claim: in `<name>.rules.ts`, `defineRules({ name, install({ ctx }) { ctx.claimLighthouse({ n, name, gold: CHAIN.gold[n - 1], gift }) } })`. Two claims on one number throw. Prices live in `src/empire/lights/lighthouses/tuning.ts`, never in the folder.
3. What the chain gives for the claim (rules): its place, dead then contested then lit, the gold taken whole when E lights it, the gift called once, all of it saved by the chain. (Slice 01: nothing is carried out to a lighthouse any more; its price is gold alone.)
4. What the chain gives on screen: the plain tower, dead dark and lit warm (`plain.show.ts`); "Light it · N gold" over it when she lies off it (E lights it at once; short of gold, "Need N gold"), and the gift named once (`price.show.ts`).
5. Its lines, in all nine languages in `<name>.lines.ts`: `<name>.gift` (with `{n}` for blocks) is said once when it is relit; with no such line the plain one is said ("From its store: 12 blocks"). Its name on the map is `chain.lines.ts`'s.
6. Its own drawing, if it has one: in `<name>.show.ts`'s `create`, `drawLighthouse({ n, tower: true, show(seen, stage) { … } })` from `slot.ts`, and the returned function in `dispose`. The plain drawing then steps aside for that number and no other; `show` is told its state each time it changes, and `null` to take it away.
7. What it must make true: its line under "The ten" in `docs/studio/areas/lighthouses.md`; an old save without its bag loads and never throws; nothing of the free build changes (`node tools/digest.mjs | grep -v '^empire\.' | shasum`).
8. Its scene is named for it, `?empire=new&ready=<name>`: lying off it with its gold, made with `lieOff(kit, { n, gold, lit })` from `firstlight/firstlight.scene.ts`; its set-up is held by `<name>.test.ts`.
9. Its two pictures, taken in that scene in the built game at 1440 × 900: `dark.png`, from 20 columns at the helm before it is lit, and `gift.png`, relit with its gift named.
10. Judge both beside a plain dead and a plain lit lighthouse from the same distance, by day and once by night: the three must not be confused.
