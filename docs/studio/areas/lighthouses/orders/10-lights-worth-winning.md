# Lighthouses 10 Lights worth winning: the system made simple      (core)
Rules: `docs/studio/WAVE-2026-12-22.md`. Port 5410.

## Derek, 2026-12-22
"The current lighthouse system LOOKS ass and is ass to play, I hate it. Improve this but I'm not really sure how to be
honest, but it's confusing to play and doesn't really make sense progression wise."

## What is wrong (the director, looking at it)
Ten numbered towers plus eleven wonder lights, each with its own price, in no felt order. Lighting is "pay N gold, press E".
Little changes when it is lit. The dead tower is a small see-through purple needle, twice the point of the voyage and
the weakest thing on screen. The Great one waits for every other light, which nobody would finish.

## The design (the director's; build it)
**One sentence the player can say: win a place, light its light, get its power; enough lights wake the Great Lighthouse.**
1. **Lighting is free.** No gold price anywhere. You earn a light by dealing with what holds it. Gold is for ships and town.
2. **Three steps, always clear:**
   - *Near sea:* three small lights that teach. **Firstlight** (just reach it), **the Fallen Tower** (a small rebuild
     you do from the ship), **Wreckers' Rock** (your first sea duel).
   - *The wide sea:* the wonders are the lights, one great light a place, each held its own way (the wonders' fights are
     the next order, Fighting 25; today's guns stand until then).
   - *The Great Lighthouse* wakes at **six wonders lit, any six**. Its rays light one by one, so you see how far you are.
3. **The other lesser lighthouses** (the Dry Lamp, the Mole Light, the Iron Wall, the Anchorage, the Gate, the Sealed
   Light) stop being goals: no mark, mission or count. The Red Fort stays as a fight worth its loot, the Mole Light becomes
   what a joined town lights by itself. Leave no dead code; old saves keep what they lit.
4. **Every light gives a power you feel**, shown as a picture and five words when lit: Firstlight: the chart fills in as you
   sail. Fallen Tower: fast travel between lit lights (click a lit one on the map; not in a fight). Wreckers' Rock: enemies
   show on the chart from far off. Each wonder: a slot `power` in one table with a plain first version for all eleven (for
   example a following wind, mending near lit lights, warmer lamp, richer trade), which Fighting 25 will deepen.
5. **One goal line** in Missions: the nearest unlit light and what holds it. On the map: unlit lights you know as a dark
   lamp, lit ones glowing, a line of light joining them; "3 of 6" by the Great one.

## The look (half of this order)
- **The tower:** proper lighthouses, big (about 1.6× today's), solid, made with the Free game's own Lighthouse
  (its model, stripes, gallery and beam): three or four kinds by place. Dead: weathered, cracked, a dark lantern room,
  ivy and gulls. Never see-through purple.
- **The lighting:** the best five seconds in the game. The lamp catches, the beam swings out and sweeps, the mist rolls back
  from the tower as a wave and colour comes back behind it, windows light, birds rise, the power's picture comes up. The
  view may pull back for it once and then returns; any key skips.
- **Lit:** a warm turning beam seen from very far, by day too, so lit lights are how you find your way.

## Scenes and tests
`ready=light-first`, `light-tower`, `light-duel`, `light-wonder`, `light-map` (four lit), `great-wakes` (the sixth lit). A test
walks a new game to the Great one waking with six wonders, and an old save with all kinds of lit and dead lights loads.
