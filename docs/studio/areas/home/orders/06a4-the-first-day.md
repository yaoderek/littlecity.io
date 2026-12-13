# 06a4 the first day and the first night have no dead minutes                      (core, by eye)
Model: Fable   Branch: studio/home/06a4-the-first-day   From: lights/main with 06a2 and 06a3 merged
Starts: now. Browser: yes (port 5317). About 130 turns. Alone in Home's screen files.

## What the player gets
From the wreck to the first Block bought there is always something asked of her, something arriving, or
something she has just been shown how to do. The day does not make her wait for the dusk, and the night
does not make her wait for the dawn.

## Why
06a2 played seed 7 from the storm to the first Block and timed it (its Result's top; read it first).
After the first roof and the first Discovery, at 15 seconds, nothing is said, ringed or arriving until
"Dusk." at 301: the whole first day. Then 68 seconds at the end of the night with every spar on the fire.

## The design (the director's; the means are yours)
- **The first dusk is called by her play, not by the clock.** The storm wrecks her in the afternoon.
  Once the first roof is up and her first Discovery is found, the afternoon runs on: dusk begins about
  45 seconds later, the sun seen to go down over a few seconds, never a jump. If she is slow, the dusk
  falls where it falls today and no sooner. Only the first day does this; every later day keeps its length.
- **The 45 seconds hold one invitation.** The pencilled plot is pointed out once ("The pencil shows
  something this ground could be." or better), ringed, and passed by her own tap on it or by building.
  Nothing else is said in the first day.
- **The first dawn is called by her play too.** When the last spar is on the fire and the lantern's
  note has been read, the night runs on and the dawn begins within 20 seconds. A fire let go out keeps
  the night as long as it is today.
- **No note before its thing.** "A boat! People come to settle when there are empty homes." is not said
  on day one: it waits for the lantern on the water or the boat itself.
- A save made in the first day or night, and every older save, loads and plays on as before.

## Done when
Seen in the built game at 1440 × 900, pictures in `.context/home-06a4/`, each opened and judged by you:
- **Played and timed, fresh, by the notes alone**, on seeds 7 and 12, from the storm to the first Block
  bought (06a2's `play.mjs` in `wt-studio-sale2/.context/home-06a2/` did this on seed 7; say how you
  carry a game between short runs). At the top of the Result: every note with its second, and every
  stretch over 45 seconds with nothing said, ringed or arriving. **None is longer than 60.** The first
  Block is bought before 9 minutes on both seeds; say the second.
- `06a4-afternoon.png` (the invitation, the plot ringed), `06a4-sundown.png` (the day running on, mid
  way: it must look like weather passing, not a fault), `06a4-dawn.png`.
- **Seed 12's Orchard.** The plot is laid only where its six marked trees do make an Orchard (ask the
  rules before pencilling; step further out if the near grass will not do), never touching a house and
  never under the bar. `06a4-plot-1.png`, `06a4-plot-12.png`; seed 12 plays through the Orchard.
- **The puff at the first sale** (`.context/director/sale2-first.png` in `wt-lights`: a pale boulder
  beside the Stall) is a small soft puff or is gone. One picture.
- `ready=dusk`, `ready=night`, `ready=settlers`, `ready=first-sale`, `ready=first-block` open as they do
  today (their tests pass; one picture of `dusk`).
- Lines in nine languages in a `*.lines.ts`; tests for the day and the night running on (the slow
  player's dusk unchanged; a later day unchanged; an old save); targeted tests, typecheck, eslint on
  your files; the Free build line.

## Yours to touch
`src/ui/lights/guide/**`; `src/life/lights/shore/**`; `src/life/lights/home/scenes/**`;
`src/life/lights/gold.system.ts` (the puff only); `src/empire/lights/shared/clock.ts` and the one place
an Empire's hour is advanced, for the first day and night only. Not `src/empire/lights/home/**`: 06a5 is
in there now (a Discovery pays Blocks only until the first sale).

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/home.md` (top). 06a2's Result and the Director's notes
after it. 05b's Result (how the night and the dawn are run) and 05d's (the morning told).

## Not in this order
A chain, a wish, the Flag (06b). The later boats' landing place. New notes beyond the one invitation.
Any price or reward.

## Result   (the builder fills this in, then stops)

### The stopwatch (built game, 1440 × 900, a fresh kept Empire, played by the notes alone)

Seed 7 (the world's seed read back as 7). 1 "Put up a roof by the fire."; 14 "Try a Block beside the house, or on top."; 15 "Your first Discovery. It is kept here."; 19 "The pencil shows something this ground could be."; 60 "Dusk. Once it is dark, the fire will want feeding."; 105 "Night falls…" and "Each spar brings something out of the dark…"; 133 "A lantern on the water. A boat is coming."; 156 the last spar is on the fire; 171 dawn, "Chapter 2: Staying. People must eat."; 181 "The boat is here…"; 190 "They have a roof now…"; 192 "Boats bring people while homes stand empty…" (both again at 219 and 221); 255 "A boat! People come to settle when there are empty homes."; 266 "They have a roof now…"; 327 "People must eat. The almanac has an Orchard."; 342 "Trees are in Nature. Pick the Tree."; 345 "Plant a tree on each marked square."; 356 "Apples for the town. A Stall sells the rest."; 360 "A Stall sells what the town grows: 4 Blocks."; 363 "Now tap the ground near your homes to set the Stall down."; 365 "A building with nobody to work it is shut…"; 371 "The first sale. Your gold is counted here."; 415 "Something is ripe…"; 424 "Gold buys Blocks. Buy one."; **426 the first Block bought (7 min 6 s).** Stretches over 45 s with no note up and nobody arriving: none. The longest: 283 to 326 (43 s), 64 to 105 (41 s, the dusk itself going down to night), 380 to 415 (35 s), 138 to 171 (33 s).

Seed 12 (read back as 12). 1 roof; 14 second Block; 17 Discovery; 21 "The pencil shows…"; 62 "Dusk…"; 107 "Night falls. Tap a spar to feed the fire."; 108 "Each spar…"; 130 lantern; 152 the last spar on; 168 dawn, "Chapter 2…"; 175 "The boat is here…"; 185 and 214 "They have a roof now…"; 186 and 215 "Boats bring people…"; 243 "A boat!…"; 255 "They have a roof now…"; 310 "People must eat. The almanac has an Orchard."; 324 "Trees are in Nature…"; 327 "Plant a tree on each marked square."; 336 "Apples for the town…"; 340 and 344 the Stall; 346 "A building with nobody to work it is shut…"; 365 "Out of Blocks. Tap the hand over a tree…"; 396 "Something is ripe…"; 398 "The first sale…"; 403 "Gold buys Blocks. Buy one."; **406 the first Block bought (6 min 46 s).** Stretches over 45 s: none. The longest: 66 to 107 (41 s, the dusk), 270 to 309 (39 s), 133 to 168 (35 s), 216 to 243 (27 s).

How to read it. The player is a script that does only what the note up asks: it taps the marked square or the ringed button about a second and a half after it shows, taps Next after about three seconds, and feeds one spar every nine seconds. A person reads slower. "Nothing said" is no note on the screen; a note that stands counts as said, so the invitation standing from 19 to 60 (the script only looks at it) is not a silent stretch. The seconds are the wall clock; unit tests ran beside seed 7's first two and a half minutes and its seconds are within two of seed 12's. Before this order, on trunk, the same play had dusk at 301, night at 361, the morning from about 466, and no first sale by 992 (that play was on a chance world, see Traps).

How a game is carried between runs. `?empire=1` in a saved Playwright profile (`.context/home-06a4/profile-<name>`): each run is 225 s under its own `tools/turn.sh gpu`, the game's own save carries the town, and the stopwatch adds up the seconds the page was open (the profile's `elapsed`), so the seconds between runs are not counted. A kept Empire takes its seed from the clock at its first opening, not from the address, so the script sets the page's clock to the one millisecond that gives the seed asked for (`play.mjs --seed`, `unhash.mjs`, `chain.sh`, `stretch.mjs`, all in `.context/home-06a4/`, not in git).

### Done

- The first dusk is called by her play: 45 s after the first roof and the first Discovery (15 → 60 on seed 7, 17 → 62 on seed 12), the sky running on smoothly and easing out a little into the dusk; a slow player (dusk under 45 s off), a town with no roof or no Discovery, and every later day are untouched. `src/life/lights/shore/runon.ts`, `runon.system.ts`, the shell's `followSky` in `src/app/main.ts`. Picture `06a4-sundown.png` (63 s, seed 7): the grass gone olive-gold, the sand orange, the water deep blue; it reads as evening light coming on, not a fault. By day the picture is the same at every hour, so only the last quarter minute of the run is seen at all.
- The one invitation: "The pencil shows something this ground could be." once, the plot's picture ringed, passed by her tap on the plot or its picture or by building, and by dusk if she does neither. Picture `06a4-afternoon.png`: the Park's picture ringed beside the house, the plot pencilled clear of the house and the bar. Nothing else is said on day one (roof, second Block, Discovery, the invitation, dusk).
- The first dawn is called by her play: 15 and 16 s after the last spar went on (156 → 171, 152 → 168), after the lantern's note is read; the rules' night is held while it runs so a fire just fed does not fall to embers; a spar left, embers, or the note unread keep the night as long as it was. Picture `06a4-dawn.png` (184 s, seed 7): rose light on the sand, the boat in, the fire still up.
- "A boat!…" is not said on day one; it is said in the morning with the boat on the water (255, 243).
- The Orchard's plot asks the rules before it is pencilled (`orchardWouldBe`: six squares on one level of grass, none taken, no tree beside), keeps clear of every building, tries the six squares' own 5 × 3 near the house before stepping out to 14, and is laid in sight of the screen and clear of the bar. Seeds 7, 1 and 12 are told the Orchard and eat its apples in `plot.test.ts`; in the browser seed 12 planted and found it at 327 → 336 (timed play) and seed 1 at 97 → 109 (`ready=settlers`). Pictures `06a4-plot-1.png`, `06a4-plot-12.png`: the plot beside the row of houses, a square of grass between, above the note and the bar.
- The puff under a coin is a third of its size, swells and fades as it rises. Picture `06a4-puff.png` (`ready=first-sale`, the frame of the first sale): the coin stands beside the Stall and no pale boulder; I cannot make out a puff at all in the frame, so it is small enough to sit behind the coin.
- `ready=dusk` opens as it did (`06a4-ready-dusk.png`); `ready=first-sale` and `ready=settlers` were opened for the pictures above; `night` and `first-block` by their tests only.
- The line is in nine languages in `src/ui/lights/guide/first-steps.lines.ts`.

### Not done

- A chance world still dead-ended. My first trial of the new build was on a world whose seed I did not choose (see Traps): the house stood on bare stone, the Orchard's plot went on a narrow grass ledge, five trees were planted and the sixth marked square never took its tree; from 383 s nothing was said to the run's end at 451. Picture `.context/home-06a4/s7-run2.png`. I did not find the cause (finds' hand bubbles stand over the plot; a tap may be landing on one) and the seed was not logged. So "none longer than 60" holds on seeds 7 and 12 only.
- No real older save was opened in the browser. Old saves and a save in the first day are covered by tests only (nothing new is kept in the save; a town opened again in its first afternoon is called again from where its sky stands, starting gently).
- The plays reloaded only after the first night; a reload inside the first day or night was not played in the browser.

### Tests run

`npx vitest run --project unit` on 14 named files: 133 passed (runon, steps, plot, pencil, gold, first-sale, second-block, hands, over-the-water, dusk, night, promised, fire, `src/app/lights-ready.test.ts`). `tsc --noEmit`: clean. eslint on the 12 files changed: clean. Free build: `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.

### Traps

- `?empire=1&seed=N` does not give seed N: a kept Empire's seed is `hash(now | 0, 'empire')` (`src/app/lights.ts`). Every earlier "seed 7" play of a kept Empire, the before-play here included, was on a chance world.
- `vite preview` serves `dist/` from disk: a rebuild while a play runs changes the game under it.
- A real `boat` event comes on day one for the second empty home (people land at about 28 s); that is why "A boat!" used to be said at 15 s.
- With the House in hand, a tap on the plot's picture sets a House on the plot (the picture never takes a tap). The ring is marked as a thing to look at (`look`), not a button, for that reason.
- The run keeps nothing in the save and reads only what the rules already tell.

### Asks

- `src/app/lights.ts`: let a dev address name a kept new Empire's seed, so a timed play needs no clock trick.
- A follow-up for the Orchard's last square on hard ground (stone plateau, ledges, finds over the plot), with the world's seed logged.
- The order says the storm wrecks her in the afternoon; a new Empire opens at the dawn's start (`skyStart`, `src/app/lights.ts`). The run does not care, but the words do.
- The Park's picture stays up, greyed, through the night and the dawn; whether it should is the director's.

## Director's notes (after the merge)
- Merged whole at `b6da01ab`. The change to `src/app/main.ts` (`followSky`) is the one place an Empire's
  hour is advanced: accepted. The Free build line held.
- **A player's fresh game is a chance world**, and one such world put the house on bare stone and the
  Orchard's plot on a ledge where the sixth tree never took (`s7-run2.png`). That is order 06a6, with the
  seed named in the address (`src/app/lights.ts`).
- Ruled: the Park's picture stays up through the night (the pencil is a standing invitation). The storm's
  hour: a new Empire opens at the dawn's start and the first day is short by her play; the words that say
  "afternoon" are mine in the order, not the player's. Nothing to change.
- Not seen by anyone: a reload inside the first day or night; a real older save in the browser.
