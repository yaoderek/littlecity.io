# Slice 06 Cutscenes for the great firsts      (core)

## Derek, 2026-12-23
"also add cutscenes on defeat of first kraken, sea serpent, first storm, first encounter with the monuments, etc."

## What the player gets
A short film, told by the game's own world, ink and piano, the first time something great happens:
- **the first kraken beaten**: its grip goes slack, the arms slide off her hull, the great eye looks at her once and it sinks; the sea closes; her crew cheers
- **the first sea serpent beaten**: its own ending, as different from the kraken's as the beasts are
- **the first storm**: the light goes, the wind turns, the first sheet comes over the water at her and the lightning shows what is coming; and a short breath
  when she first comes out of one
- **the first meeting with each wonder**: today the eye goes once round it with its name (`src/life/lights/sea/first-sight/`). Make each its own: the Colossus
  opens its eyes, the Tree breathes, the Cathedral's bell sounds under the water, the Isles turn over her. One gesture each that nobody forgets.
- **and the other firsts that earn one**: the first wonder won, the first ironclad met, the first lighthouse lit, the first great raid on home. Choose, and say why.

## How they behave
4 to 9 seconds (a wonder up to 12). Two or three well-chosen shots, slow and sure, never a spin. Thin paper bars come in, the hud goes, no words but a name. **Any
key or a click skips at once**; a small "skip" says so. Nothing can hurt her or her town while one plays, and she gets the helm back exactly as she left it, with a
moment's grace. Once in a save, never two in a row, never in the middle of a fight that is still on. Seen again from the Almanac whenever she likes. People who
ask their system for less motion get a still or a fade.
Smooth: whatever a film shows for the first time is made ready before it begins, so no frame is dropped in it.

## Yours
A new folder `src/life/lights/films/`: one small kit (shots, bars, skip, grace, once, replay) and one file a film, so the next is easy to add. The opening's film
(`src/life/lights/opening/film.ts`) shows how the game has done it. The helm's camera otherwise never moves by itself: these are the only times.
A scene for each: `film-kraken`, `film-serpent`, `film-storm`, `film-<wonder>` and so on, each beginning just before it.

## Rules
Follow `docs/studio/WAVE-2026-12-22.md` (model Opus 5.6; the queue; pictures at full size; nine languages; the Free digest stays
`a3a8703fb59950ff03cc9336e7dadfab8110c48a`; `tools/free-graph.test.ts` passes; old saves load). Before you report, start the
Free game and the Empire through the dev server (`node tools/starts.mjs <a free port>`): no page errors. Several agents work side by side:
stay in your own files as far as you can, and name in your Result every shared file you changed.
The helm's view is new since 2026-12-23 (`src/empire/jobs/helm.ts`): the eye about 52 degrees up, down to the horizon as the mouse goes up.
Judge everything at sea from that view. W sails, S backs, A/D steer; the mouse only looks and aims. Do not change that.
Speed was hard won: 60 frames a second at 2560x1440. No allocation every frame, far things sleep; measure your scene before and after.
