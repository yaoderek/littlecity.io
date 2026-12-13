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
