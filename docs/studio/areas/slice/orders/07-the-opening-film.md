# Slice 07: the opening film, "The lights went out"
Derek, 2026-12-24: "redo the opening. Right now it's not majestic … not like holy shit this is insane … super cinematic … mind-blowing … a view of the whole map so they get a sense of how massive everything is … the storm should be ridiculously dynamic, insanely fast-paced … almost like a cinematic trailer but animated in the current style … really beautiful … it shouldn't look like just gameplay, it should have literal art, like an animation, Studio Trigger type … really allures." He also names League of Legends' films for the bosses.
**What is wrong with today's** (`src/life/lights/opening/`, 14 s; film it first and look): one eye behind one boat, one size of shot, small round waves, a flat purple sky, no sight of the world, no story. All of it goes but the last hand-over to the beach.
**The film: about 38 seconds. The first act breathes, the second falls, the third is all speed, the fourth is silent.**
| | Seconds | What is seen |
|---|---|---|
| 1. The world, lit | 0-13 | Black. One lamp catches. Pull out: it is the Great Lighthouse, a tower like a mountain, at golden dusk above a sea of cloud. The eye dives off it and flies the whole world in one unbroken rush: under the Colossus's arm, through the Sky Village's arches, round the Tree with birds going up, over the Isles' waterfalls, between the Stacks, fleets like toys below. Every light burns, joined by beams across the sea. It ends on one small boat with a lantern: how big it all is, how small they are |
| 2. The lights go out | 13-18 | A held breath. Far off the Great Light gutters and dies. Then the next. Darkness runs over the sea toward us, light after light, faster than anything; two faces lit by the lantern look up |
| 3. The storm | 18-32 | Cuts of 0.4 to 1.6 s, never the same size or angle twice: the sail cracks full; a hand on a rope; the bow leaves the water; from high above, the boat a speck on a wave like a hillside; lightning draws the whole sky; under the hull, something vast goes by; an eye opens in the wave and the wave's face is the kraken's; a serpent's back breaks between two crests; the mast goes; the great wave stands up, and up, and up, blotting the sky, all of it still for one second: then it falls |
| 4. Morning | 32-38 | White. No sound but water. Dawn paints itself in over the paper in washes; the wreck, two people, gulls; the title, "Little Empire", brushed into the sky; far out, dark, the Great Lighthouse. The eye comes down to the town's view and the game begins, with no cut there |
**Drawn like animation, not filmed like gameplay.** Make a small kit, `src/life/lights/films/ink/`, that boss intros will use next, so build it to be reused: impact frames (two or three frames of two flat colours, bold hand-cut shapes); speed lines and smears; effects drawn on twos (12 a second) over smooth cameras; water with a drawn, clawed edge; lightning as thick, living brush strokes; bold shadow shapes; one strong palette for each act (gold and rose; ink blue with one ember; near black, white and one hot colour; washed dawn). Steep angles, wide lenses near things, huge against tiny. The game's own ink line, palette and models throughout: it must be Little City, at its most beautiful. No live-action realism, no lens flare, no grey.
**Sound**: rising piano over the flight (the game's own pieces and instruments), cut dead as the light dies; the storm in drums, wind and wood, hits on the cuts; silence at the white; one soft note at the title.
**Hard limits**: an earlier opening crashed a friend's laptop. The flight does not load the whole world: its places are light stand-ins built for the film, or drawn, let go after. 60 frames a second at 1440p on an M-series Mac, 30 on a weak laptop with cheaper effects by itself, under 900 MB, first frame no later than today's. Any key or tap goes on smoothly to the morning. No more than three flashes in any second; with reduced motion, a calm short version. Works on a phone held upright. It teaches nothing, and needs no words but the title.
**First delivery, before polishing anything**: the whole film blocked out at its true timing with rough shots, plus four frames finished to the last line: the flight under the Colossus, the darkness coming, the eye in the wave, the wave standing over the boat. Put them beside the best frames you know of the game. If they would not make someone stop scrolling, do them again before you report. Scenes `opening-film`, and `&openingAt=<seconds>` holds any moment.

## Result (first delivery: a rough cut of the whole film, 2026-12-24)
**The direction changed on the way.** Derek: "don't try to like hit all the monuments. It's gonna look contrived … magnificent, grim". So the shot table above is no longer what is built: no flight round the world, no list of wonders, no pivot to a boat. Its kit, limits, bar and hand-over to the beach stand.

Three directions were sketched, six frames each (`.context/film/directions/`):
- **A, the beam goes round (built).** Black water, one lantern, a lighthouse impossibly large. Each pass of its beam shows more of what stands in the water round her. The third finds all of it, falters, and goes out.
- **B, two skies.** Dead calm, a mirror of stars, and the stars in the water go out first. Lovely, but too quiet at a phone's size, and its best picture is over before the storm.
- **C, the keeper of the lamp.** Explains too much, and is about a building.

A was chosen because one thing gives the film its dread and its clock, and it needs nothing explained.

| Seconds | What is seen |
|---|---|
| 0-14.8 | Black, stars, her lantern catches (0.9). The great lamp comes up; its beam finds her at 4.3, 7.9, 11.5; it falters at 12.35 and is out at 13.05. One breath of dark |
| 14.8-28.8 | The storm in twelve cuts: the sail cracks; the bow leaves the water; a speck on a hillside of water; lightning; something under her; the eye in the wave; an arm comes down; the mast goes; the arm’s cups go by; its eye, close; thrown; the great wave stands, holds still for a second, falls |
| 28.8-35.4 | White paper; the morning washes in; "Little Empire" is brushed over the wreck; the eye comes down to the town as before |

**Where.** The kit any film can use: `src/life/lights/films/ink/` (its README says how). The film: `src/life/lights/opening/trailer/` (all its times in `beats.ts`). It draws on its own canvas, builds only the lighthouse, boat, people and arms, and the game does not draw its own view while covered. Without WebGL2 it goes straight to the morning. Scenes `opening-film`, `&openingAt=<seconds>`; pictures by `tools/film-sheet.mjs` (in the game) and `tools/film/shot.mjs` (the film alone).

**Numbers.** On this Mac at 2560×1440, the film alone, card and all: 6.7 to 11.4 ms a frame (4.1 s 11.4; 11.9 s 10.1; 20.6 s 9.4; 27 s 7.0). A slower machine gets a smaller picture by itself.

**Pictures.** `.context/film/report/`: the four frames (4.1, 11.9, 20.6, 27.0), 18.8, `sheet.png` (the whole film, one a second), `phone.png`.

**Not done.** No sound. Not measured on the built game: memory, frame gaps, the first frame against today's; nothing tried on a weak laptop. Reduced motion and a tap through it are built but not filmed. The title and tower are placed for seed 7 only. The weakest cuts are the arm coming down and being thrown.

**Checks.** Eslint clean. The digest, the free-graph test and the rest of the opening's tests were not run on this code (the director's rule of this evening): an earlier run had 7 failures in 3 files; two causes are fixed, the third file was never seen and is probably `chase.test.ts`, because the view of the beach (`BEACH`) is lower now.

**Traps.** `src/app/main.ts` skips the game's drawing while `isCovered()`: a film that covers the page must uncover it. `opening.lines.ts` is deleted (the film has no words but its title).

## Result (second delivery: the start, the sound, the weak cuts, 2026-12-24)
**The start.** Version 141 showed about 13 s of empty purple: it waited for the lighthouse behind a veil laid over the loading drawing. Now the drawing stays until the film's first picture is ready, then fades into black water. The lighthouse (in a worker), the shaders and one rehearsal of each shot are made behind her lantern. If they are late the clock holds at 2.1 s with the water still moving, 7 s at most, then goes to the morning. Any failure (graphics lost, worker error, exception) goes to the morning too; a third one hands over at once.

| Built game, headless, seconds from the page's start | Full speed | Processor slowed 4× |
|---|---|---|
| Film asked for (the game's own loading till then) | 4.2 | 12.0 |
| Loading drawing gone | 4.5 | 12.4 |
| Lantern lit | 5.3 | 13.1 |
| Great lamp lit | 7.7 | 16.8 |
| Median frame, worst in the storm | 16.7 ms, 21 ms | 16.7 ms, 21 ms |
| Longest frames | 175 ms at 0.2 s, 116 ms at 31.3 s | 373 ms at 0.4 s, 132 ms at 30.3 s |
| Script memory at the end | 561 MB | 307 MB |

**The rest.** The arm coming down and the thrown cut are redrawn; the dark line across the wave was a seam and is gone; the black dot under the boat was a hole in the sea and is closed. Sound is the game's own engine and piano (`trailer/score.ts`, `films/sound.ts`): quiet, a silence, the storm, a silence under the wave, piano at dawn. Title and tower looked at on seeds 1, 2, 3, 11, 42 and 1234.

**Not done.** The sound was judged by its loudness only; nobody has listened to it. Only the processor was slowed, not the graphics card: no real weak laptop yet. Total memory (graphics included) is not measured. The long frames above are still there.

**Traps.** Browsers keep a page silent until its first click or key, and either one skips the film: a player who comes straight to it sees it without sound. Play the film through (`tools/film/play.mjs --dist <dir>`) before a delivery: held pictures did not show that the first delivery cut off its own title.

**After it (d3bddb287).** Found in pictures of the second delivery and put right: the kraken's eye lay on the first shot's water (the rehearsal of the storm's shots left it on the sea's shader: in the kit, what a drawing does not say is now 0); a straight tear in the storm's sky; a wonder's ghost beside the title (its chunks are left out while the opening films: `src/render/index.ts` veil); the morning's tower out of the picture when the eye came late to the beach. Looked at: an upright phone, reduced motion, a tap in the storm. A press in the film's first second is let pass on purpose. Built game, full speed: lantern 0.7 s after the drawing goes, the storm's worst frame 18 ms, one of 175 to 332 ms in the dark before the lantern, 82 ms at the change to the beach. Checks on GitHub all pass.
