# 06b2 the Flag's moment, right            (fix, by eye)
Model: Fable   Branch: studio/home/06b2-the-flags-moment   From: lights/main with 06b merged
Starts: now. Beside no other Home order with a browser (06d runs beside it in the rules only). Browser: yes,
port 5321. About 90 turns: stop at 100 whatever is left, with the Result written.

## What the player gets
When her town is ready, the Flag is planted in the middle of her own town with one tap. Her people walk up
and stand round the pole while the banner rises and the town's name is written under it. Afterwards nothing
is left on the screen that should not be there. And a wish over a door never looks like something ripe to
pick.

## Done when
Seen in the built game at 1440 × 900, each picture opened, in `.context/home-06b2/`. Do them in this order
and commit after each; the first four are the order, the rest only if turns are left.

1. **The square is in her town.** The Flag's marked square is on the fire's own ground: reachable on foot
   from the fire without crossing water or a cliff, the open square nearest the fire and at least two
   columns from it, clear of roofs, plots, paths and the wreck. A unit test holds it on seeds 7, 1, 12 and
   23. `flag-square-7.png`, `flag-square-1.png` (the mark, before the tap).
2. **The hand lets go.** After the tap that plants it nothing is in the hand: no red box, no ghost.
   `flag-planted.png`, taken with the pointer resting on the planted Flag.
3. **The gathering, seen.** While the banner rises at least six people have walked to the pole and stand
   round it facing it, and afterwards they go back to what they were doing. `flag-gathering.png` at the
   moment's own view, and `flag-after.png` thirty seconds later. If they do not come, find out why (the
   walk too long for the moment's length, the square unreachable, the gathering never asked) and mend it
   inside your files; say which it was.
4. **The name.** Written a letter at a time under the banner, clear of the cloth and the pole, holds six
   seconds and goes. From then on it is the heading of the almanac's sheet; before the Flag the heading is
   as it is now. On the map by home too, if that is one line in a file of yours; otherwise an Ask. The name
   still comes from the seed: nothing new in a save. `flag-name.png`, `almanac-name.png`.
5. **A wish is a thought.** Its picture sits in a cloud-edged shape with two or three small dots trailing
   down to the door, warm cream with a rose edge, plainly not the ripe bubble's disc with a tail at the
   town's own zoom. The heart it turns into keeps the same shape. `wish-look.png` in `ready=wish` (a ripe
   bubble and a wish in one picture) and `wish-look-chains.png` in `ready=chains`.
6. **`ready=town` is past chapter 2's first notes**: its card reads the true next thing from the first
   second, and on seed 12 its orchard and wheat field stand so the Flag is offered there (`town.test.ts`
   says so). `ready=flag` opens on the moment itself and is looked at: say what it shows.
7. **One next thing from the first minute.** In `ready=first-sale` before the sale the card reads "7 more
   people, and raise the flag" (`.context/director/after-flag-bar.png` in the trunk's folder): it names
   the one next thing there too. The count card takes the guide's line as an option in place of the CSS
   overlay, if `count.ts` makes that a small change.
8. Lines through `t()` in nine languages. Targeted tests (`src/ui/lights/guide`, `almanac.test.ts`,
   `src/life/lights/home/scenes/town.test.ts`, `wish.test.ts`), `src/ui/lights/lights.e2e.test.ts` once
   at the end, typecheck and eslint on your files, the Free build line unchanged.

## Yours to touch
`src/ui/lights/guide/**`, `src/ui/lights/{wanted,flag-moment,almanac,index,tray,count}.ts` and their css,
`src/life/lights/{flag,mood}.system.ts`, `src/life/lights/shore/flagview.ts`,
`src/life/lights/home/scenes/**` (not `landing.sweep.test.ts`), and in `src/app/lights-ready.ts` only the
`town` and `flag` scenes. The place the hand is chosen: if it is a file Free build shares, lay an
Empire-only line and keep the Free build line. Nothing under `src/empire` (06d is there).

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/home.md` (top). The Result and the Director's notes of
`06b-a-chain-a-wish-the-flag.md`. The pictures `06b-flag.png`, `06b-flag-raise.png`, `06b-flag-boat.png`,
`06b-wish.png` in `../wt-studio-flag/.context/home-06b/` (what is wrong now).

## Not in this order
The chain's steps played and timed (06b3). The rules' own word for the Flag's offer and for what answers a
wish (06d). Goods at a glance (06c). Any change to when the Flag is offered.

## Result   (the builder fills this in, then stops)
