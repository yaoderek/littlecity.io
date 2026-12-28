# Wonders 01: the bell

Derek, 2026-12-27: "Change the drowned cathedral mission to be shooting the bell to light it instead of going to a specific spot, because you have so many ships in a fleet that it is genuinely impossible... and maybe give it more space because your fleet can't barely fit in the middle of it."

1. The Drowned Cathedral is lit by shooting its bell: any gun, mortar, rocket or missile of hers, her fleet's guns too if she points them. No spot to sail to, no E. Up to three rings if the fight needs them.
2. Obvious: "Shoot the bell" first in the Missions on arrival; the bell marked and seen from where she enters; easy to aim at from the helm.
3. Room for a fleet of five to seven, and no old save's land changed.
4. Lit in an old save stays lit; half done goes on sensibly.

With Wonders 02 (`fighting/wonder-task`): winning lights it by itself, its mark, its row.

## Result (2026-12-27)
**The bell.** One great bell hangs out from the spire on an arm of oak, over the open sea on the side she comes from, high over every wall. A long gun reaches it from open water on every side but the west front's. The five small bells in the nave are gone.

**Three rings light it.** Any hit rings it; it swings, tolls, and rings of sound run over the water. It rings again after `settles` (6 s), when it hangs still, glows and glints; a hit before that only sounds. Why three: a fleet of six fires all at once, and one ring would be over with the first broadside.
- The first ring: a ghost boat rows at her (two at a fleet).
- The second: the drowned choir rises under the bell and their song draws her in. They may be hushed, and need not be.
- The third: it peals, its gold floats up before her, and 1.6 s later its light comes on.

**Her fleet** leaves the bell alone till she has hit it or picked it with T, else they would win it before she had aimed (`waits` in `FoeClaim`). Her aim anywhere on the bell is on it (`bulk`).

**Room.** Nobody need go in among the walls. They are as they were: the recipe and its version are untouched, and the bell and its arm are only drawn, so no save's land changes. She may still sail into the nave.

**Old saves.** Lit: lit. Verses sung: as many rings. Won and never lit: it lights as she comes near, its gold not given twice.

**Tune:** `CHOIR_FIGHT` in `cathedral.rules.ts`. **Scenes:** `cathedral-fight` (one cog), `cathedral-fleet` (six ships), `cathedral-won` (one ring from lit).
