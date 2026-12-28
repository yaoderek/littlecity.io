# Look 10: ships of every size

From Derek's playtest: vary the enemy's ships as the Harpooners' are varied; the Iron Fleet should have genuine warships, "maybe
like 1940 battleships"; smaller craft, bigger craft, faster craft. Look draws, Fighting 47 makes them sail and fight.

## Where

- `src/parts/actors/ships/warships/plan.ts`: every number the rules and the drawing share (sizes, guns, hit places, funnels).
- `.../warships/iron.ts` (cruiser, battleship), `small.ts` (dart, gunboat, spray, foam), `red.ts` (the ship of the line): the meshes.
- `src/life/lights/fighting/warships/warship.draw.ts`: `WarshipDrawing`, one ship as seen, fed by whoever has the ship.
- `?empire=new&ready=warships`: all of them before her frigate. In the console `__warships('fast' | 'red' | 'cruiser' | 'battleship' | 'bows' | 'all')`.

## Agreed with Fighting 47

- Names: `dart`, `gunboat`, `cruiser`, `battleship`, `firstrate`; `side` is `iron` or `red`.
- +X is a ship's port side; the origin is the middle of her hull.
- The rules turn the guns (`turns`, `arc`), the drawing shows them exactly there; the drawing lifts the barrels at its own pace.
- Bow, middle and stern can be hit but never go.

## Steps

1. Whole ships, looked at by the Director (day, dusk, night, beside her frigate).
2. Then: hurt states, sinkings, the coarse far version.
