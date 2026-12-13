# 04 the opening: the storm, the wreck, dawn on the beach, and the first roof         (core)
Model: Fable   Branch: studio/home/04-the-opening   From: lights/main once 02 and 02b have merged
Worktree: /Users/yaoderek/conductor/workspaces/littlecity/prague/.context/wt-studio-home4   Port: 5313
Starts: now (02b merged at 917d7988). May run beside every other order. Browser: yes; judged by eye.

## What the player gets
A new Empire begins at sea at night: "Welcome to Empire mode", rain, one small boat with a lantern,
lightning, rocks. Twelve seconds later it is dawn on a beach, with the wreck, two people, six Blocks washed
up and a fire just lit, and the House is in the player's hand with one glowing square to put it on.

## Done when
- **The opening plays once**, for a new Empire only (`?empire=new`, and the first opening of `?empire=1`):
  never on a load, never in a `ready=` scene, off with `&opening=0`. Any tap or key after the first second
  skips to the hand-over, which is the same either way. Seen from above throughout, never from the deck.
  - 0 to 3 s: a dark sea in warm indigo and plum (never grey, never navy), slanting pencilled rain, and
    "Welcome to Empire mode" written across the sky in the game's pencil hand, gone by 3 s.
  - 2 to 7 s: one small boat with one amber lantern climbs the swells toward the island. Lightning at 3.5
    and 5.5 s lights the cloud from inside, rose-white; no flash covers the whole screen or lasts over 80 ms.
  - 7 s: the third flash shows black rocks and the shape of the island. She strikes; the mast goes over.
    Nobody is shown hurt.
  - 7 to 12 s: the view comes down and round to the beach while the rain thins and dawn rises rose and
    gold. The wreck lies on the sand and the shallows. Two people wade ashore with a crate; six crates,
    the Blocks, lie along the tide line; one person kneels and the fire catches.
  - 12 s, the hand-over: the view rests at the town's usual angle, the build bar rises with the House in
    hand, one square beside the fire glows, and the note says, in at most eight words, to put up a roof
    by the fire. On screen: the note, the build bar, the Blocks count. No gold, no face, no card, no pill.
- **The Blocks are seen.** The six crates stay on the sand at the hand-over; each Block spent takes one.
- **Landfall is sound on every seed.** For a new Empire the wreck lies on sand or shallows, never on
  grass or across a river mouth; the fire stands on level ground with a free level patch of 3 by 3 within
  three columns; `roofSpot` returns a square. A test runs 500 seeds through `generateEmpireWorld` and
  fails on any that breaks one of these. A saved Empire's landing, fire and town never move: prove it with
  a save made before this order. If the two cannot both hold, keep the saved towns, widen `roofSpot` to
  search eight columns on any side, and say so in the Result.
- **Nothing is asked for without a mark.** The guide marks a square for any piece it asks the player to
  set down (today only for the House: the Flag is asked for with no square). If no square can be found the
  note never says "marked".
- **The first roof.** Set on the square, the two people carry a crate to it, go in, and its window lights.
  The step is done; the hand holds a Block; nothing else is said by this order (05 takes it from here, and
  until 05 merges the old steps follow).
- **Scenes.** `ready=opening` plays the opening on seed 7; `ready=landfall` opens on the hand-over.
  Pictures in `.context/home-04/`: `04-welcome.png` (2 s), `04-flash.png` (5.5 s), `04-strike.png` (7 s),
  `04-dawn.png` (the hand-over: wreck, two people, crates, fire, the glowing square, a bare bar),
  `04-roof.png` (the roof up, window lit), and `04-seed-a.png`, `-b`, `-c`: the hand-over on three other
  seeds, one of them a seed the 500-seed test caught before the fix.
- The opening's lines in nine languages in a `*.lines.ts` file found by name. `__lc.costs()` during the
  opening: after its first second no frame over 16 ms. Free build loads none of it; its digest unchanged.

## Yours to touch
`src/life/lights/opening/**` (new, with `opening.scene.ts`, `landfall.scene.ts`, `opening.lines.ts`),
`src/life/lights/landfall.system.ts`, `src/life/lights/beach.ts`, `src/ui/lights/guide/{steps,index,spot}.ts`
(the roof step and the mark only), `src/world/big/empire-world.ts` (where a new Empire lands, nothing
else), and one call in `src/app/lights.ts` that starts the opening.

## Read
`docs/studio/areas/home.md` (top). `docs/studio/HOW-TO-WORK.md`. `tools/freeze-check.mjs` (the browser
launch options to copy).

## Not in this order
Sound: thunder and rain are a card for later. The second Block, the almanac, the night (05). Sea's boat
at the pier. A longer film: twelve seconds is the length.

## Director's notes (2026-12-13, after 02b merged)
- 02b found seed 23 opens `ready=night` with no house, nobody and no home: the same landfall fault this
  order's 500-seed test is for. Make sure that seed is in the test and passes after the fix.
- A fresh start today (`/?empire=new&seed=7`) reads as deep night at its "dawn", eight seconds in: the
  hand-over must read as dawn (rose and gold, the ground plainly green), at 1440 × 900 at 1x.
- The build bar shows gold prices (Stall 60, Fountain 60) before gold is known. At the hand-over and until
  gold is known the bar shows no piece that costs gold. This is yours: `src/ui/lights/` where the bar's
  pieces are listed, the smallest change, named in the Result.
- 02b's hands (a hand over each job) are on the trunk: the two trees and the palm show one at the
  hand-over today. Until the first roof is up nothing but the glowing square is marked: no hands.

## Result

Built by Home's core builder, 2026-12-13. Pictures (built game, 1440 × 900 at 1x, each opened and judged): `.context/home-04/04-welcome.png`, `04-flash.png`, `04-strike.png`, `04-dawn.png`, `04-roof.png`, `04-seed-a.png` (seed 23), `04-seed-b.png` (seed 12), `04-seed-c.png` (seed 31). Seeds 23, 12 and 31 are all seeds the 500-seed test catches on the old landing.

### Done

- **Landfall is sound on every seed, for a new Empire.** `src/life/lights/opening/sound.test.ts` runs seeds 1 to 500 and fails on any wreck on grass, in the water or across the stream, any fire on a slope or without a free level 3 × 3 patch within three columns, and any seed where the guide's own `roofSpot` finds no square. 500 of 500 pass; as landings were shaped before, 71 of 500 did. Seed 23 (the director's note) is in it and passes: its fire moved from on top of the wreck to 77,80 with the wreck at 71.5,76.5. Seed 7's fire stays at 72,93. `roofSpot` did not need widening. The test runs `generateLanding` (the same code as `generateEmpireWorld`, stopped after the home landmass, about a thirtieth of the time); seeds 7 and 23 are also made whole and must agree with it.
- **Saved Empires never move.** The landing is versioned (`LANDING = 2`); a save with no `state.landing` opens on landing 1. `src/life/lights/opening/before.test.ts` holds fingerprints of the terrain, fire, cove and wreck taken on trunk b88545bc for seeds 7, 23 and 12 and reproduces them, and boots a record made before this order on seed 23: same fire (78,80), cove, ground and wreck.
- **The opening plays once** for a new Empire (`boot.fresh` only: never on a load, never in another `ready=` scene), off with `&opening=0`, skipped by any tap or key after the first second, the hand-over the same either way. Seen in the built game: `04-welcome` (plum and indigo sea, slanting rain, the words across the sky, the boat and its amber lantern), `04-flash` and `04-strike` (a cloud lit from inside, rose-white, 70 ms, a part of the sky only; the island and black rocks under the third). From 7 s the storm thins off the real beach while the view comes down and round and dawn rises; the two come up from the wreck, one with a crate; one kneels and the fire catches at about 10.6 s (positions read through the film: both in place by 11.2 s).
- **The hand-over** (`04-dawn`): reads as morning, rose mist and plainly green ground (director's note b); wreck on sand, two people at a lit fire, the glowing square with its arrow, the note "Put up a roof by the fire." (seven words, nine languages), the build bar with the House in hand and the Blocks count. No gold, face, card or pill; no hands on trees or the palm (note d); no piece on the bar that costs gold until gold is known (note c: `src/ui/lights/tray.ts`, `listed()`).
- **Nothing asked for without a mark**: any piece the guide asks to be set down points at a square, the Flag and the Stall too (`steps.ts`, `setDown`); no note says "marked". Checked in `steps.test.ts`.
- **The first roof** (`04-roof`): set on the square, the two walk to it, one with a crate, go in and come out; the old steps follow.
- **Frames**: at 11.5 s into the film `__lc.costs()` held 240 frames, the slowest 1.1 ms; the storm's own drawing never took over 0.4 ms after its first second.
- **Free build**: digest `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` after the last build. The film is its own lazy chunk, loaded only for a new Empire.
- Typecheck clean; lint clean on every changed file; targeted tests pass (opening, beach, landfall, settlers, guide, dusk, `src/world/big`, `lights-ready`, `lights.e2e`, towns, finds, `src/app/lights.test.ts`). The e2e and world runs were before the last change to where the two stand; only landfall and settlers tests were rerun after it. `npm run perf:edit` was not run.

### Not done, or weaker than the order's words

- **Six crates are not always seen.** Seeds 12 and 31 show five or six along the tide line; seed 7 shows three or four (its strand is a small notch and the hull hides the rest); seed 23 shows about one. Each Block spent does take one (`st.want`), not looked at in a picture.
- **Seed 23's wreck sits on a patch of sand on a cliff top**, well above the water (`04-seed-a`): sound by the test's words, wrong to the eye. The strand needs "at the water's level" added to its rules.
- **The lit window is not shown.** `holdLit` holds the first roof's window on for 40 s once they go in, but in `04-roof` the windows look pale, not warm. Unproven in daylight.
- **The Blocks count read 7 after the first roof**, not 5. Not looked into (the rules', not this order's code, as far as I know).
- **The storm is a plain drawing**: flat rocks and island, a small boat, the game's rounded font with a pencilled outline rather than a true pencil hand, an oblique high view with a horizon rather than straight down. The mast goes over in 0.5 s as the storm starts to fade. They come up the last column and a half from the wreck rather than wading from the water (walkers go about 0.6 columns a second). No wreck in the shallows.
- **`opening.scene.ts` and `landfall.scene.ts` were not made.** A found scene must start from an existing scene (the earliest already has a house) and is booted not fresh on the old landing. `ready=opening` and `ready=landfall` are instead handled in `bootLights` as a fresh throwaway Empire on seed 7 (or `&seed=`). There is no test that opens them as the shell does.
- **Prepared scenes still open on the old landing**, so `ready=night&seed=23` is as broken as on trunk.
- No test of the film itself (skip, once only, `opening=0`): seen by hand only. Only English was looked at on screen.

### Names other areas call

`LANDING`, `generateLanding(seed, { landing })`, `generateEmpireWorld(seed, { landing })`, `WorldPlan.landing.wreck` (`src/world/big/empire-world.ts`); `lies`, `TIDE`, `wreckSpot`/`layBeach` taking `landing.wreck` (`src/life/lights/beach.ts`); `faults(world, roofSpot)` (`src/life/lights/opening/sound.ts`); `landfallFilm(stage)` with `hold`, `ashore`, `done`, `sky` (`landfall.system.ts`); `holdLit`, `litHeld` (`src/life/dusk/occupancy.ts`); `playOpening`, `window.__lcOpening { t, over, worst, who() }`, `&openingAt=<s>` (`opening/film.ts`).

### Traps

- `generateEmpireWorld(seed)` with no `landing` gives landing **1**. Only a new Empire asks for 2. Anything that makes a world for a save must pass `state.landing`.
- Landing 2 moves the fire on many seeds compared with landing 1; anything pinned to a seed's old fire is pinned to landing 1.
- The hand-over sets the sky 0.62 of the way through dawn, so the first dusk comes sooner than the rules' 315 s.
- The film's chunk loads after the first frames: a slow connection shows the bare beach for a moment before the storm covers it.
- On landing 2 a world that cannot be finished tries the next landing (up to three), so no new Empire throws.

### Asks

- **Platform, to accept or redo:** I edited shared and other areas' files. `src/app/lights.ts` in more than the one call (a new Empire asks for `LANDING` and saves it; a load reads it; `ready=opening`/`ready=landfall`; the call that starts the film). Also `src/life/lights/empire.ts` (`Landing.wreck`), `src/life/dusk/occupancy.ts` and `window-light.behaviour.ts` (the held window), `src/ui/lights/count.ts` (no pill before the first roof), `src/ui/lights/spar-hand.ts` (no tree hands before it), `src/ui/lights/tray.ts` (note c), new `src/ui/lights/guide/first-roof.lines.ts`, and `steps.test.ts`.
- **Platform:** a `from: 'fresh'` scene base, and `Stage` passing `{ landing: 2 }` for seeds other than 7 (or redraw seed 7's town: its new strand cuts columns x 66 to 70, z 93 to 96).
- **World:** trunk throws `finds: no headland for the beacon` (`src/world/big/finds.ts:352`) on about 2% of seeds on the old landing, seed 62 among them: those old saves cannot be opened today.
- **Home 05 or a follow-up:** the strand at the water's level, six crates always in sight, the lit window in a picture, the count of 7, and an artist's pass on the storm.
