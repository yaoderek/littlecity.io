# 04b the storm in the game's own hand            (core)
Model: Fable   Branch: studio/home/04b-the-storm-in-the-games-own-hand   From: lights/main with Platform 06 and Home 05 merged
Starts: when a browser is free, after Platform 06 (it moves the strand) and Home 05 (it owns the first night). Browser: yes.

## What the player gets
The first twelve seconds look like the game she is about to play, not like a drawing laid over it. Night,
her own boat on the real sea off her own island, rain, three flashes that show the real coast, and she
strikes where the wreck then lies at dawn. One shot from the storm to "Put up a roof by the fire."

## Why
Order 04 shipped the storm as a flat picture on a canvas over the page (`src/life/lights/opening/film.ts`):
triangle rocks, a toy boat, the interface's rounded font across the sky. The director looked at it
(`.context/home-04/04-welcome.png`, `04-flash.png`, `04-strike.png` in `wt-studio-home4`) and it is the
one part of the opening under the bar: it is a second look for things the game already draws well. The
dawn hand-over after it is good and is not to change.

## Done when
Seen in the built game at 1440 × 900, a fresh start on seeds 1, 7 and 12
(`?empire=new&seed=<n>`, held with `&openingAt=<seconds>`), pictures in `.context/home-04b/`:
- **The storm is the game.** No canvas picture of sea, rocks, island or boat: what she sees from 0 to 7 s
  is the world itself at night from above and behind the boat (third person, never from the deck): the
  game's own sea and swell (Sea 03 drew them: `docs/studio/areas/sea/orders/03-the-sea-seen.md`, its
  Result), the game's own first boat with her lantern lit, the island's real shore ahead in the dark.
  `b-sea.png` at 2 s, on each of the three seeds.
- **The night is warm.** Deep indigo and plum with the lantern's amber on the water; never grey, never
  flat navy, never black. If Home 05 has merged, it is that night (read its Result), darker by no more
  than a little.
- **Rain and wind in pencil.** Slanting strokes like the game's pencil lines, drawn over the world (this
  one layer may stay on a canvas or become the engine's: say which and what a frame costs), heavier until
  the strike, thinning to nothing by 9 s. The swell is higher than a calm day's and the boat climbs it.
- **Three flashes show the real coast.** At each flash the real island ahead is lit rose-white for under
  80 ms, the way the game's light already falls on its ground: at the third she sees the rocks and the
  strand she is about to strike. `b-flash.png`. No flash lights the whole screen flat white.
- **She strikes where the wreck lies.** The boat's course ends at `landing.wreck` (after Platform 06, on
  the strand at the water's level). At the strike the mast goes over in about a second, seen; the view
  does not cut: it comes down and round to the town's usual angle as dawn rises (order 04's hand-over,
  unchanged from 8.9 s on), and the hull she was is the wreck that is there. `b-strike.png`, `b-turn.png`
  (at 8 s), `b-dawn.png` (at 12 s, the same picture as order 04's `04-dawn`).
- **The words.** "Welcome to Empire mode" stays as the line (nine languages, there already) but small,
  in the lower third, in the hand of the paper note the guide writes in, in and out within the first
  three seconds. Nothing written across the sky.
- **It still behaves.** Once, for a new Empire only; off with `&opening=0`; any tap or key after the
  first second goes straight to the hand-over, which is the same either way; `ready=landfall` opens on the
  hand-over. No frame over 16 ms from 1 s on (`__lc.costs()`), and the boat, rain and flashes leave
  nothing behind after 12 s (no layer, no listener, no light).
- **The lit window.** While here: the first roof's window is warm and plainly lit when the two go in
  (order 04's `holdLit` runs but the window reads pale by day). `b-window.png`. If Home 05 already made
  the first roof's window or chimney read, say so and skip it.
- Targeted tests (`src/life/lights/opening`, `src/life/lights/landfall*`, `src/app/lights.test.ts`),
  typecheck and eslint on your files, the Free build line unchanged. A test of the film's behaviour that
  needs no browser: plays once, skips after the first second, `opening=0`.

## Yours to touch
`src/life/lights/opening/**`. The landfall's film hooks in `src/life/lights/landfall.system.ts`
(`landfallFilm`). Reading, not changing, Sea's swell, boat and lantern: if the boat cannot be shown off
the strand without a change of Sea's, make the smallest one and name it. Not `src/app/lights.ts` beyond
the one call that starts the film. Not `src/world/big/**`.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/home.md` above its Log. Order 04's Result
(`04-the-opening.md`). Sea 03's Result (how the sea, the boat and the lamp are drawn). Platform 06's
Result (where the strand and the wreck now lie). `src/life/lights/opening/film.ts` header.

## Not in this order
The landing's shape and the crates (Platform 06). The first night, the almanac (Home 05). Sound. A longer
film: twelve seconds stays twelve. If at turn 110 the boat is not on the real sea in a picture, stop, leave
order 04's film playing as it is, and say what stood in the way.

## Result   (the builder fills this in, then stops)

Built on `studio/home/04b-the-storm-in-the-games-own-hand` (2026-12-13). Pictures are in `.context/home-04b/`
of the worktree, 1440 x 900, from the built game; held ones with `&openingAt=<seconds>`.

**What it is now.** No canvas at all. `src/life/lights/opening/storm.system.ts` (a life system, order 42, inert
unless the film begins it) draws her boat in the world from one clock (`beats.ts`, pure): the wreck's own hull,
whole, with Sea's sail and lantern and the two aboard, on a course found over the real water from open sea to
where `landing.wreck` lies (`course.ts`, pure: cheapest way over water columns, keeping off the land, smoothed,
its last 21 columns). `film.ts` keeps only the clock, the words, the skip and the hand-over.

- **The storm is the game: holds.** 0 to 7 s is the world from above and behind her (pitch 38, never first
  person), the game's sea in its heavy swell (`setSeaLook`), her clearing in the mist (`view.setLamp`), the real
  shore ahead. `b-sea-7.png`, `b-sea-1.png`, `b-sea-12.png`, `b-sea-23.png` (2 s).
- **The night is warm: holds.** It is Home 05b's night itself, no darker: the sky is held at the dawn's first
  instant, which is the night's own grade, cloud and stars (`grade.ts` `dawnStops`), and her lantern is the
  game's warm light, slot 1, reach 7 columns, given back (`null`) when it goes out at 7.85 s and again at the
  end. No extra grade was laid: a plum veil (`#2a1a3e`) covers the first frames until she is afloat, nothing else.
  It is NOT the night's own part of the day on purpose: `src/app/main.ts` tells the rules the sky each frame,
  and a frame of "night" begins chapter 1's first night (my first build ended the film with the first night
  already passed; seen in a picture, mended, and `course.test.ts` holds the clock to it).
- **Rain and wind in pencil: holds.** The rain is the engine's own (`src/render/precip.ts`), told through the
  live weather signal (`rain`, `gust`, `cloud`, `flash`) each frame; no canvas. Heavier until the strike (0.55
  to 1), nothing from 9 s. A frame of the whole storm (life and drawing, `__lc.costs()`), seed 7, real time:
  worst 7.7 ms in 0.5 to 4.5 s, 3.2 ms in 4.5 to 8.5 s, 2.2 ms in 8 to 12 s; none over 16 ms. The film's own
  work per frame is 0.1 ms. She pitches, rolls and heaves on the swell.
- **Three flashes show the real coast: holds.** 3.5, 5.5 and 6.8 s, 70 ms each: the game's own lightning (the
  grade and the cloud, amount 0.7) with a rose soft-light laid over it for the same 70 ms, so ground, sand and
  water keep their form and nothing goes flat white. `b-flash-7.png`, `b-flash-1.png`, `b-flash1-7.png`.
- **She strikes where the wreck lies: holds.** Afloat to the water's edge at 7 s, thrown up the strand to the
  wreck's own pose in half a second, the mast's top with sail and lantern over the side in one second, and at
  8 s her hull is hidden and the landing's wreck shown in the same place (`landfallFilm().wreck`). No cut: the
  view eases from behind her down and round to the home pose by 11.6 s as the dawn rises to order 04's 0.62.
  `b-strike-7.png`, `b-strike-1.png`, `b-strike-23.png`, `b-turn-7.png` (8 s), `b-rise-7.png` (9.5 s),
  `b-dawn-7.png` (12 s; the same picture as `old-dawn.png`, order 04's).
- **The words: holds.** "Welcome to Empire mode" on a small paper card (the `lc-card` look, 14 px) at 79% down,
  in from 0.35 s and gone by 2.9 s; nothing across the sky. Nine languages, as they were, from `opening.lines.ts`.
- **It still behaves: holds.** Once, for a new Empire only (`before.test.ts`); `&opening=0` and `ready=landfall`
  go straight to the hand-over (`b-none-7.png`, `b-ready-7.png`); any tap or key after the first second goes to
  the same hand-over (`b-skip-7.png`; camera exactly the home pose, the weather left as the film's end leaves
  it). After it: no element, no listener, no frame asked for, slot 1 null, lamp and reach given back
  (`film.test.ts`, and read in the browser: `left 0, boat null, hud shown, note "Put up a roof by the fire."`).
  While it plays nothing the player does reaches the game (a tap in the storm used to set the House down under
  it; the film now keeps pointer, wheel and key events at the window, and the tap that skips is not also a tap
  on the town). No page errors on any run.
- **The lit window: NOT done.** Home 05 did not do it either (its Result says so). `holdLit` runs; by day the
  window is a few pale pixels at the town's zoom (`b-window-a.png`, `b-window-b.png`). The mend is in the
  window's own light (`src/life/dusk/window-light.behaviour.ts`, Free build's file) or a warm light at the door,
  and Home 05d is in door and window light now, so I left it rather than lay a second light over theirs.

**How long, and how it is skipped.** Twelve seconds, as before. Any pointerdown or keydown after the first
second ends it at once at the hand-over (no ease on a skip, as order 04).

**What `src/ui/lights/lights.e2e.test.ts` must know.** On `/?empire=new&seed=7` the film starts when its chunk
loads (about half a second after `window.__lc` exists) and runs 12 s. Until the hand-over: the ui root has
`lc-hud-hidden` and `visibility:hidden`; the guide's note and the chapter card are held (`atHelm()` is true);
every pointer, wheel and key event is stopped at the window in the capture phase, and the first pointerdown or
keydown after 1 s of film is used up as the skip (its pointerup and click are swallowed too). The sky is the
dawn's first instant until 7 s (`signals.time.part === 'dawn'`, light 0), then rises to 0.62 of the dawn. A test
that wants the town at once should open with `&opening=0`, or wait for `window.__lcOpening.over === true`, or
send one key after 1 s and then wait for `over`. `window.__lcOpening` has `t`, `over`, `left()`, `boat()`.
`[data-ui="opening"]` is now the small note (it was the canvas); `opening-veil` and `opening-flash` are the
other two elements, all gone at the hand-over.

**Known and left.**
- The wreck's crates and timbers on the sand are world pieces, so they lie there before she strikes (seen in the
  flashes). Only the wreck's hull and its strewn odds and ends wait for the strike.
- In the half second before the film's chunk loads the town is on the page and live (it was so in order 04:
  the canvas came with the same chunk). Starting the veil from `src/app/lights.ts` would close it.
- On seed 7 her bow touches the sand's tip at the last flash; the hull is otherwise on water on all four seeds.
- `course.ts` has two near-identical small helpers (`spot`, `on`): a tidy-up, not a fault.

**Asks.**
- Platform: `setAtHelm` (`src/life/lights/at-helm/at-helm.ts`) has a second caller now, the film, true from its
  start to the hand-over. Sea only calls it on a change, so the two do not fight; say if it should be a count.
- Home 05d: the first roof's lit window by day (above). And `firepool.system.ts` sets warm-light slot 0
  whenever it is dark, whatever the landing's fire is doing: the storm nulls slot 0 each frame until 8.9 s so no
  glow lies on an unlit ring. If the fire's light followed `landfallOn().lit` the storm would not need to.
- Whoever owns `src/app/main.ts` `followSky`: anything that holds the sky in the night for a film or a scene
  begins the first night. A way to say "not counted" would let a film use the night itself.

**Proof.** Targeted tests: 6 files, 45 tests pass (`src/life/lights/opening`, `src/life/lights/landfall*`,
`src/app/lights.test.ts`); 16 of them are new (`opening/course.test.ts` 10: the course on seeds 1, 7, 12, 23 and
the clock; `opening/film.test.ts` 6: plays once through, skip after the first second by tap or key, `opening=0`,
`ready=landfall`, held). Typecheck clean. eslint clean on `src/life/lights/opening` and `landfall.system.ts`.
Free build line: `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.

## Director's notes (2026-12-13, before the start)
- Home 05b has merged: the night is that night, and there is a real warm light in the picture
  (`useWarmLight(slot, light | null)`, `src/render/warmlight.ts`; slot 0 the fire, slot 1 the settlers'
  lantern). Her boat's lantern in the storm borrows **slot 1** through `useWarmLight` and gives it back
  (`null`) before the hand-over ends. Do not edit `warmlight.ts`, the shader or `grade.ts`: Home 05d is in
  them now. If the storm needs a darker or wetter grade, do it inside `opening/**` and say how.
- Home 05c has merged: one note at a time, and the first roof is never a Discovery (5 Blocks after it).
- Platform 07 has merged: nothing is said over the sea; the guide and the chapter card wait (`atHelm()`).
  The film should hold them the same way until the hand-over.
- `src/ui/lights/lights.e2e.test.ts` (the opening's browser test) is being mended by 05d: do not touch it,
  and say in the Result anything about the film's timing it must know (it opens `/?empire=new&seed=7`).
- Home 05d runs beside you in `src/life/lights/shore/**`, `src/ui/lights/guide/**`, `src/render/**`.

## Director's notes (after the merge)
- Merged as it stands (`a2bbfdc8`). Seen by me on the trunk's preview from a fresh `?empire=new`
  (`.context/director/storm-5.png`, `-9`, `-11`, `-14`, `-19`): her lantern on the real sea in the rain with
  the welcome line, the boat coming into the cove, the wreck on the sand in the last of the rain, daylight
  with the fire, then the bar back and "Put up a roof by the fire." No page errors. A large step up from
  the drawn film.
- Ruled: `setAtHelm` stays a plain switch while its two callers cannot overlap (the film ends before any
  helm can be taken); the first order that adds a third caller makes it a count.
- Routed to one small Home fix order, by eye, after 06a (`05e`, not written yet): the first roof's lit
  window by day; the fire's light following `landfallOn().lit` so the storm need not null slot 0; the
  wreck's crates on the sand before she strikes; her bow on the sand's tip at the last flash on seed 7;
  the veil started from `src/app/lights.ts` so the town is never on the page before the film.
- `followSky`'s "not counted" waits for the first film or scene that needs the night held; nothing does now.
