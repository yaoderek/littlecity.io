# 07 Wreckers' Rock: number 4, a false light and a ship to beat                (core)
Model: Opus   Branch: studio/lighthouses/07-wreckers-rock   From: lights/main at the 06c merge or later
Starts: now. Browser: yes, port 5353 (Fighting 10d runs beside on 5352: the helm's look and aim; do not touch
`src/life/lights/sea/eye.ts`, the look in `sea/start.ts`, `src/empire/jobs/`). About 110 turns: stop at 130, Result written.

## Why
Derek asked (2026-12-14) whether the campaign is built. It is not past the first hour: of the ten lesser lighthouses
only 1, 2, 3 and 5 have their own way of being won. The campaign is the chain, and each lighthouse must be won its
own way. Number 4 is next and its fight already exists: the duel (Fighting 05a to 05d, `ready=duel`).

## What the player gets
On an islet out past the first three, a dead lighthouse, and beside it on the rocks the wreckers' false light: a
lantern swung on a pole, low and red-orange, that a ship's eye mistakes for a harbour; a wrecked hull or two broken
on the rocks below it tell what it is for, without words. Their ship, a dark sloop with patched sails, lies in the
islet's lee. While their ship floats the lighthouse cannot be bought (its tag says why in a few words). Sail in, and
their ship comes out and fights: the duel as it is, ship against ship, her gun by the mouse. Beat it (sunk, or
struck and taken as a prize, which joins her ships as the duel already does), and the false light goes out, the
wreckers' huts stand empty, and the lighthouse is hers for its gold. Relit, its gift is their hoard: 1,500 gold,
carried down from the huts in chests to her deck, with the coin rising.

## Done when
Seen in the built game at 1440 × 900, every picture opened, in `.context/lighthouses-07/`. A commit after each line.
1. **The folder** `src/life/lights/lighthouses/wreckers-rock/`, by the slot's README (`src/life/lights/lighthouses/
   README.md`; `mole/` is the model for a lighthouse with a guard, `fallen-tower/` for a drawing of its own). Its
   claim: number 4, `CHAIN.gold[3]` (1,200), its guard: the wreckers' ship beaten. Its gift: 1,500 gold, once, by the
   chain (read how `claim.ts` calls a gift; add the number to `tuning.ts` if there is no slot for it).
2. **The guard.** The wreckers' ship is an armed foe through `src/empire/lights/fighting/foes.ts` (how the duel's
   sloop is made in its scene: read `ready=duel`'s scene), with `moves: 'hold'` in the islet's lee until she comes
   within its reach, then `hunt`, its home circle round the islet. Beaten (sunk, or a prize taken) is saved in the
   folder's bag; an old save reads it whole and the lighthouse dead and untouched. It never comes back once beaten.
   While she is crippled it turns away as the duel already does; she mends at her pier and comes back. Never lost.
3. **Drawn.** The false light (lit at night and at dusk most of all; out once the ship is beaten), the broken hulls
   on the rocks, two or three wreckers' huts. Guard and trick read without words from 20 columns. The tag on the
   lighthouse while the ship floats: a few words in nine languages (`wreckers-rock.lines.ts`), and its gift line.
4. **Scenes.** `ready=wreckers-rock`: lying off it at dusk, armed, the ship in the lee and the false light swinging.
   `ready=wreckers-rock-won`: the ship beaten, gold aboard, the price ready to pay. Pictures: `false-light.png`
   (from 20 columns at the helm at dusk), `the-fight.png` (the duel under way by the rock), `beaten.png` (the light
   out, huts empty), `gift.png` (relit, the chests coming down, the gold named). Judge `false-light.png` beside a plain
   dead lighthouse from the same distance: the two must not be confused.
5. Fight it through once in the built game by script (pointer moves and clicks), and say how it felt, honestly.
6. Its line under "The ten" in `docs/studio/areas/lighthouses.md` says it is built. Targeted tests (the folder,
   `src/life/lights/lighthouses`, `src/empire/lights/lighthouses`, `src/life/lights/fighting/duel`), every-scene for
   your scenes by seed, typecheck, eslint on your files, the Free line `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.

## Yours to touch
The folder, `src/empire/lights/lighthouses/tuning.ts` (its gift's number only), its line in the brief. The duel's and
foes' rules are read: a change they need is an Ask, unless it is one added option nothing else uses.

## Not in this order
The helm's look and aim (Fighting 10d). Lighthouses 6 to 10. The Great one.

## Result   (the builder fills this in, then stops)
