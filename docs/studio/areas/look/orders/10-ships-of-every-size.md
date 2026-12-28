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

1. Whole ships, looked at by the Director (day, dusk, night, beside her frigate). Live since v184.
2. Hurt states, sinkings, the coarse far version (below).
3. For Flight 01 (Fighting 48): her aircraft carrier, `src/parts/actors/ships/carrier` (`?empire=new&ready=carrier-sheet`).

## Hurts and ends (step 2)

- `.../warships/wreck.ts`: what is left (stumps, holes, the two halves, the coarse ship). `src/life/lights/fighting/warships/death.ts`:
  each kind's list and fires at `hurt` 1, and its end as beats (blasts, what flies off, when she breaks) and curves; change an end there.
- `gone` parts are thrown or fall over the side the moment the rules name them; a stump, fire and smoke stay in their place.
- Everything it may come to is made one mesh a frame while the ship is still coming, the coarse ship first. Past 64 columns only
  the coarse ship and its wake are drawn.
- `smallBlast(..., { brisk: true })`: a blast whose smoke is gone in two seconds, so what it did is seen.
- Look: `__warships('battleship', 0.9)` hurt; `__warships('battleship', 0.9, 3)` beaten after three seconds; also 'gunboat', 'dart', 'far'.

## The aircraft carrier's end

6.5 seconds (`down` in `src/empire/lights/sea/boats/carrier.ts`; it must stay under the duel's 8). Two blasts forward; she heels to port, away from her house; her planes slide down the deck, over its edge and into the sea (a picture only: she loses none), the blimp slips its mast and floats off; her bow fills, her stern comes up with its two brass screws and goes last, in a great splash. When and where: `src/life/lights/fighting/carrier/end.ts`; what bursts: `carrier-end.show.ts`; the planes: `src/life/lights/sky/slides.ts`. See it: `?empire=new&ready=carrier-sinks`.
