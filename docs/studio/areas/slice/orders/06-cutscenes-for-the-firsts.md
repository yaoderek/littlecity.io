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

## Result
Sixteen films, a scene each, in `src/life/lights/films/`. The next one is one file, `<name>/<name>.film.ts`, found by its name.

**The films** (seconds). `film-kraken` (9): an arm slides off her deck, its eye finds her and shuts, her crew cheer. `film-serpent` (it looks at
her crew, and goes). `film-storm` (9, as it gathers, so it is her warning too) and `film-storm-out` (the breath after). The eleven wonders, a gesture each:
`film-colossus` (his eyes open on her), `film-world-tree`, `film-cathedral`, `film-upside-down`, `film-sky-village`, `film-babel`, `film-sea-wall`,
`film-star-fortress`, `film-floating-isles`, `film-iron-city`, `film-great-lighthouse` (it stays dark, one glint: its lighting is the campaign's end).
`film-ironclad` (8.4): the first ships that need no wind, before a gun is fired. `films-seen`: the town with every film in the Almanac.

**Chosen, and not.** The first ironclad has a film. The first lighthouse lit and the first wonder won have none: both already draw the helm's eye
to them (`lighthouses/lighting.show.ts`), and a film would show the same thing twice. The first great raid is Fighting 30's: its place is kept,
`films/raid/raid.film.ts` with id `raid`; `due` is asked in the town as well as at a helm, and nothing else needs changing.

**How they behave.** The world is held while one plays; 3 s of grace after; 40 s of play at least between two; none under fire. Any key or click skips.
The helm or the town's view comes back as it was, the Almanac still open. Less motion: a still that fades. "Seen at sea" in the Almanac plays each again
where it happened, with the kind of ship she had then (her first boat is shown as a skiff). A wonder's film waits until the wonder is built, 24 s at the most.

**Bugs found and mended.** Pieces drawn ahead could stop a chunk of land ever coming in: capped at 160 (`src/render/index.ts`).

**Numbers** (built game, 2560x1440, headless, Mac shared with other agents, load 14 to 20). Median frame 16.7 ms in every film but one:
the **Iron City's film runs at about 19.7 ms (51 frames a second)**. Each shot is drawn for three frames behind the closed paper first, which took
the Colossus from 8 late frames (over 25 ms) to 2. On the last run of each, none late: kraken, serpent, storm, storm-out, ironclad, World Tree, Upside-Down.
1 to 9 late, mostly single ones: Sky Village 1, Cathedral 1, Colossus 2, Isles 2, Sea Wall 4, Babel 4, Star Fortress 7, Great Lighthouse 9; Iron City 15.
I could not tell how many of those are the busy machine's: Sky Village had 39 on one run and 1 on the next. So "no frame dropped" is not proved for them.
Play outside films, before and after, JS a frame: sail 4.8 and 4.8 ms, kraken 5.3 and 5.4, colossus 5.6 and 6.2, iron 7.0 and 7.2. The Colossus at the
helm was already slow before this (59 of 362 frames late; 63 of 370 after).

**Checks.** Types and lint clean. The tests round what changed pass (films, kraken, serpent, sea, duel, Iron Fleet, wonder fights, sound, `src/ui/lights`,
stream, mist, lines in nine languages, free-graph). Free digest `a3a8703f…` unchanged. `tools/starts.mjs`: four starts, no page errors. A save without films
reads as none seen. Not run: the full suite, and `every-scene` with the new scenes (the full gate's). Pictures: `.context/slice-06/pictures/`.

**Shared files changed.** `src/app/{main,lights-main}.ts`; `src/empire/lights/shared/spared.ts` (new); `src/render/{api,index,stream}.ts`, `evening.ts` (new);
`src/ui/lights/{almanac.ts,almanac.css,index.ts}`; in `src/life/lights`: `sound/facts.ts`, `sea/{start,show,boat.system}.ts`, `sea/acts/gun.show.ts`,
`sea/hostile/rough-sea/{rough-sea.show,swell}.ts`, `fighting/duel/duel.rules.ts`, `fighting/kraken/kraken.{rules,body,show}.ts`,
`fighting/serpent/serpent.{rules,show}.ts`, `fighting/foes/iron-fleet/iron-fleet.show.ts`, `fighting/wonder-fights/colossus/colossus.show.ts`,
`fighting/wonder-fights/floating-isles/floating-isles-fight.show.ts`; a new `acting.ts` beside each thing a film moves.

### The three follow-ups (2026-12-24)

**The raid's film** (`film-raid`, and by night at the helm `film-raid-night`), 5.9 s; 6.8 s from the paper closing to her hands. Prows come out of a
mist bank, drums; the shore of her own town, its people turn and look, an alarm bell on a frame is rung; over their heads, what is coming. It shows the
attack's own ships (three brigs, black sloops with red lanterns by night). It plays as they are first seen, in the town or at a helm within 45 columns of
it, only with 5 s or more of their coming left; while she is farther off or in another job it waits, and if they come in first it is the next attack's.
Measured: 11.4 s left before the film and 11.4 s after it, nothing fired, nothing broken. Not seen in play: a siege as the first attack.

**The Iron City at 60.** The 19.7 ms was measured with the picture held at its sharpest (5120x2880 drawn), as scripts hold it. A player's 2560x1440
screen starts a level lower, and there the film ran at 16.7 ms already. But the game climbs to the sharpest on calm water, so a film met then would
have been slow: while a film's set is laid, a big screen is now drawn at the level it starts at, changed and changed back behind the paper.
Entered at the sharpest: median 16.7 ms, 7 of 651 frames over 25 ms (it was 19.6, and 20 of 562). Colossus 1 of 721, raid 0 of 355. The city's film still
has a few late frames.

**Boats and gifts.** A film was begun under way at the helm of all ten boats, the bell, isle and living ships and the galleon with the fist, twice each:
place, heading, speed, helm, gold, ships and everything the rules keep were the same before and after. The submersible, dived, is shown surfaced with her
crew on deck and is as deep after it, her air as it was. No film begins while a wonder gives its gift. Rings of a fight no longer lie on the water in a film.

**Mended on the way.** At the helm by night near the town, orange smudges stood on the screen: the doors' light, laid for the town's view (`firelight.ts`).

**Checks.** Types and lint clean; 371 tests round what changed pass; Free digest unchanged; four starts, no page errors. Not run: the full suite, `every-scene`.
**Shared files.** `src/app/{main,lights-main}.ts`, `src/ui/lights/firelight.ts`, `sea/boatyard/submersible/dive.show.ts`, `fighting/{duel/duel,fleet/fleet}.show.ts`,
`fighting/town-attack/{town-attack.show,fogbank}.ts`, `fighting/town-attack/acting.ts` (new).

### Without the paper (2026-12-24, paused part way)
Derek: "a natural transition from the gameplay into the scene and seamless out as well". The paper is gone from all seventeen. **`film-colossus` and
`film-kraken` fly in and out** (`flows: true`, `films/flight.ts`); the other fifteen pass through warm cloud until they are converted.

**How.** Her helm's eye and the film's are both live and the move is the share between them; the world slows as the view leaves and gathers way as it lands
(`filmPace`). A shot is reached by one travelling move (`into`), so neither film has a cut. What still shows as she lands goes by itself (`leave`, `after`).
Seen again: cloud. Less motion: a cross-fade. Any key now skips at a helm (the helm's own keys used to take it); a sailing key held still sails her.

**Measured.** Both films, whole and skipped: the eye leaves and lands within one frame's sailing of play's (0.04 to 0.09 columns; 0.5 after a skip from the
Colossus's face, before such skips were given up to 0.75 s: not measured since). In 1.4 to 1.5 s, out 1.15 s. Built game, 2560x1440, each move: no frame
over 20 ms. Types, lint, 160 tests near it, Free digest, four starts: clean.

**Left.** (1) The storm's shade lies over the cloud and flickers grey as its shots are tried under it (`films.show.ts` `laid`, `overlay.ts`). (2) The fifteen:
`flows`, `into`, and nothing popping in or out in view; the raid from the town and under 7 s in all (its test went with the paper, write it again). (3) The
test of first and last cameras for every film, at helm and in town. (4) Strips of storm and raid. (5) The report to the director: not sent.
