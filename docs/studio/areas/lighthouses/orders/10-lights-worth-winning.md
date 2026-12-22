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


## Result

**The rule.** Win a place, light its light, get its power; six wonders lit wake the Great Lighthouse. Lighting is free
everywhere. The area's page, `docs/studio/areas/lighthouses.md`, now says it in one screen.

| step | lights | how the place is won |
| --- | --- | --- |
| the near sea | Firstlight; the Fallen Tower; Wreckers' Rock | reach it; raise its four pieces from her ship (E each); beat the wreckers' sloop |
| the wide sea | the ten wonders | their guns, as today, till Fighting 25 |
| the end | the Great Lighthouse | awake at any six wonders, then lit from its foot |

The Dry Lamp, the Iron Wall, the Anchorage, the Gate and the Sealed Light are gone with their code (one an old save lit
still burns). The Red Fort is a fight for its loot. The Mole Light is lit by its town as it joins.

**For the two orders that build on this**
- *Is this place won?* `empire.placeWon('colossus')`, or a light's id. A place answers with `won` in its claim
  (`src/empire/lights/lighthouses/claim.ts`).
- *Its power.* One table, `POWERS` in `src/empire/lights/lighthouses/powers.ts`; a rule asks `powerOf(state, 'mend')`: its number,
  or null while the light is dark. Each of the ten wonders has a plain first version that works: `mend`, `calm`, `lamp`, `wind`,
  `range`, `walls`, `shot`, `guard`, `scout`, `iron` (the eleventh is the Great Lighthouse's own, `dawn`).
- How to add either: `src/life/lights/lighthouses/README.md`.

**What she sees.** Proper towers from the Free game's own Lighthouse, 1.6 times the old, dead (weathered, ivy, gulls) and lit
(a warm turning beam, by day too). The lighting: spark, lamp, beam, the mist rolling back, birds, the power's picture; one
pull back and return, any key skips. The sixth wonder's goes on to the Great Lighthouse. On the map: dark lamps, glowing
ones, the line of light, "2 of 6"; a click on a lit one offers "Travel here". One goal line in Missions, with what holds it.

**With the music and sound (merged in).** A lighting sets off its notes and its horn exactly once, tested
(`src/life/lights/sound/relit.test.ts`): a near light, a wonder, the sixth wonder with the waking after it, and the Great one.
Two things were wrong and are fixed: my own chord doubled the notes (removed), and a light lit within a few seconds of the
win lost its notes, because the win's were still sounding (it now waits its turn, up to 6 s; `sound/relit.ts`). In a fight
that goes on longer than that, only the horn sounds.

**Also changed, outside the lights**
- A far place about to be shown is made ready first (`view.expectAt`, `DressFocus.soon`): the Great Lighthouse came up to
  two seconds after its own rays when the sixth wonder was lit soon after loading.
- The helm no longer keeps the map's zoom after a voyage begun from the map (Missions and pins were hidden).
- Fighting's "Big One breaks a stone seal" is removed: only the Sealed Light used it.

**Scenes:** `?empire=new&ready=light-first`, `light-tower`, `light-duel`, `light-duel-won`, `light-wonder`, `light-map`, `great-wakes`.

**Pictures** (1440 × 900, 1x, opened), in `.context/lighthouses-10/`: `first-dark`, `first-lit`, `tower-down`, `tower-flying`,
`tower-whole`, `tower-lit`, `duel`, `wonder-dark`, `wonder-lit`, `map`, `great-wakes`, `phone` (the thumb's "Raise" and "Light").

**Tests.** `chain.test.ts` walks a new game to the Great one waking with six wonders and loads old saves with all kinds of lit
and dead lights. Typecheck and lint are clean; the Free digest is `78d81893…` as before and `tools/free-graph.test.ts` passes.
After the last merge of `lights/main` (music, phone, serpent): 847 tests pass over fighting, the sea, the lights, sound, tags and the
interface. Just before it, 799 of 800 over the Empire's rules, the app and the renderer; the one, `debug-save`, ran out of
time on the loaded Mac and passes alone.

**Not done, or worth knowing**
- The wonders are still won by today's guns, and their powers are the plain first versions (Fighting 25).
- With lighting free, the first light comes 10 to 24 minutes into the simulated games. Gold has lost its biggest sink: the
  middle game's economy order should know.
- The whole suite and the frame-rate bench were not run (the wave's rules: targeted tests only).
- Not heard by ear: the sound was checked by its events and tests.
