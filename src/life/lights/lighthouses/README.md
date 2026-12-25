# The lights

Win a place, light its light, get its power; six wonders lit wake the Great Lighthouse. What and why:
`docs/studio/areas/lighthouses.md`. The rules: `src/empire/lights/lighthouses/`.

**Give a place its own way to be won.** Claim its light in `<name>.rules.ts`:
`ctx.claimLighthouse({ n, name, won: () => beaten, gift: () => … })`. `n` is the light's number in this world
(`ctx.lighthouseList()`), `won` is asked whenever it matters, `gift` is called once as it is lit. Two claims on one number
throw. With no claim, reaching it wins it. Everyone else asks `empire.placeWon('colossus')`.

**Deepen a power.** Its number is in `POWERS` (`src/empire/lights/lighthouses/powers.ts`); a rule asks `powerOf(state, 'mend')`
(null: not hers yet). Its picture is in `powers.art.ts`, its few words in `powers.lines.ts`, nine languages.

**What is given for every light:** its tower, dead and lit (`towers.show.ts`; a wonder is its own tower), "Light it" at its
foot (`../sea/acts/relight.act.ts`), the lighting and the power's picture (`lighting.show.ts`), its notes and horn
(`../sound/relit.ts`: call nothing), its mark and line on the map (`chart.ts`) and in Missions.

**The great ones' shapes** (Lighthouses 11) are in `src/parts/lights/great/`: `pharos.ts` (the Great Lighthouse, drawn over its
city), `chain.ts` (Firstlight, the Fallen Tower, Wreckers' Rock). A town's mole and an old save's spare light are ordinary beacons
(`src/parts/lights/lighthouse.ts`).

**Shots burst on what is drawn.** Whoever draws a tower tells `standSolid(id, { x, z, foot, outline })`
(`../fighting/blast/solid.ts`), its radius at each height; every ball, bomb, harpoon and aim then stops on it. `null` as it goes.

**Its own drawing:** `drawLighthouse({ n, dark?, show(seen, stage) { … } })` from `slot.ts` in `<name>.show.ts`'s `create`, the
returned function in `dispose`. `show` is told its foot, front and state each time they change, `null` to take it away; with
`dark` it also draws the dead tower itself (the Fallen Tower, in its pieces).

**A prepared scene:** `lieOff(kit, { n, lit })` from `scenes.ts`, held by a test beside it.
