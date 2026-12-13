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
