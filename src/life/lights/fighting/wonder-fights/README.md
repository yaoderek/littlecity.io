# Every wonder its own fight

A wonder's fight is a folder here (`colossus/`). One idea a wonder, seen on the water, answered by sailing as much as by shooting.
Three to eight minutes for a cog and two consorts; she may sail off at any time, and what she broke stays broken.
What is only half done is whole again once she has been out of the fight a minute (`Rest` in `fights.ts`).

## Add one

1. `<slot>/<slot>.rules.ts` (`defineRules`, pure). In `install`: `claimFight(ctx, { slot, won, awake, push, targets, crests })`
   (`fights.ts`) and `ctx.claimFoes('fight-<slot>', …)` with ids `fight-<slot>-<part>`. From then on the wonder's light,
   its conquest, its pins and the sea's push ask your fight; its guns of blocks are quiet.
2. Every attack: a phase `x-sign` (1.6 s or more, drawn on the water and heard), then `x`. Ask `waysOut` (`../serpent/dodge.ts`)
   before you begin it, and try a longer sign before you give up: a ship lying still is slow to gather way.
3. Hits: `healthFor` (more guns, more hits). Blows: `strike` (never over a quarter of a sound hull, but the Colossus's `takes`; never sinks a consort).
   A fight may take her ship at the helm out of the water (`holds`: the Colossus's hand): she is where it says, drawn as high
   (`swell.ts` `heldBy`), and the helm's view goes up with her and never turns. `tall` lowers the view for a giant, `room` keeps it out of its body.
4. `<slot>.show.ts` (`defineSystem`): `Signs` (lanes, rounds, chevrons), `Waves`, `plunge`/`spray`, `Chain`, `Cut` and
   `stoneMesh` (a standing part of the wonder lifted out and moved), `addFoeBar`, `bossAt`, `addTodos`.
5. `<slot>.lines.ts`: nine languages, a handful of words, each said once.
6. Scenes `<slot>-fight` and `<slot>-won`; tests by `fightSea` (`fight.sea.ts`): won by a cog and two consorts, each sign
   before its blow, a ship lying still, left and come back, an old save, a broken bag.

A wonder with no guns of blocks (`guarded` unset on the chart) has its light claimed by `claimFight` itself, and is conquered
as its fight is won.
Never change a wonder's recipe for its fight: that would lay every save's sea again. Move its parts with `Cut`.
Water behind walls: `stage.seeInto(box)` leaves undrawn what stands between the eye and it (`cathedral/cathedral-fight.show.ts`); `null` ends it.
The voice of a fight: its caption keys begin with a word that `quiet.show.ts` knows (`OWN`).
