# 21 alongside any pier            (fix, by eye)
Model: Opus   Branch: studio/sea/21-alongside-any-pier   From: lights/main at 0a64036d or later
Starts: after Neighbours 05's browser is free, or beside it when Derek is not playing. Browser: yes. About 80
turns: stop at 100 with the Result written.

## Why
Three acts bring the boat alongside a pier, each its own way: the salvage's davit (Sea 17b), the take-on at Home's
pier and the give at a town's (Neighbours 03b). They write her place over the voyage's read-only boat. At the give on
seed 7 she stops about 20 degrees off the pier, short of it (`.context/neighbours-03b/give.png` in wt-studio-hailbyeye).

## What the player gets
Wherever an act asks her alongside, she comes round any corner of the pier on open water, lies side to it a hand's
width off, and only then do crates or people cross.

## Done when
Seen in the built game at 1440 x 900, each picture opened, in `.context/sea-21/`. A commit after each line.
1. **Look first.** `ready=hail` (the give, seeds 7 and 12), the take-on at Home's pier, `ready=boat-mend` and the
   salvage: a picture and a line each.
2. **One way alongside.** The voyage owns it (`src/empire/voyage/`): asked for a pier (its cells), it finds the side
   with open water, a course to it round the pier's corners by water (the sea's own path search), and steers her in
   at a walking pace; it answers when she lies alongside or that she cannot. The salvage, the take-on and the give
   call it and stop writing her place. Tested on a pier with a corner to round.
3. **Seen.** `give-7.png`, `give-12.png`, `take-on.png`, `salvage.png`: alongside, crates over the pier.
4. **The gangway.** No ship of hers lays a gangway across the boat's berth (the cog at Home's pier in
   `take-on.png`): `gangway.png`.
5. **The ring on water.** An act's ring at a town's berth is drawn on the water by the pier, never on land:
   `ring.png`.
6. **The logbook's town stop.** With three or more story stops open, the town's stop seen in the logbook's first
   fold (`.context/neighbours-03b/logbook.mjs` in wt-studio-hailbyeye): `logbook.png`. Only to see.
7. Targeted tests (`src/empire/voyage`, `src/life/lights/sea`, `src/life/lights/towns`), typecheck and eslint on your
   files, the Free build line unchanged. Old saves load. Any new player line in nine languages.

## Yours to touch
`src/empire/voyage/**` (the new way in), the alongside parts of the salvage (`src/life/lights/sea/**`) and of
`src/life/lights/towns/hail.show.ts` and `hail.ts`, the ships' gangway (`src/life/lights/ships/**`, its berth check
only), the act ring's place. Not the joining (Neighbours 05 runs in the towns' files beside you).

## Read
`docs/studio/HOW-TO-WORK.md`. `17b-the-boat-clear-of-the-rocks.md` and `neighbours/orders/03b-the-hail-by-eye.md`
(Results and every Director's note).

## Director's notes (before the start, 2026-12-14)
From lights/main at the commit after a7104372 or later. Since this order was written: survivor towns are grown as
before Neighbours 03 again (03's `noPorts` moved saved worlds and was reverted), so the container ports, their piers and
the berths near them are back; re-find the give on seed 7 there, it may stop somewhere new. Neighbours 05 merged: a
joined town's berth and the Mole town's (`ready=join`, `ready=mole`) also bring her alongside; check both with your way
in. Do not touch `src/life/lights/towns/grow.ts`, the town maker or anything the world is made from. Browser port 5343.

## Result   (the builder fills this in, then stops)

Done, seen in the built game at 1440 x 900 (preview on 5343). Commits fb33160e (the one way in), 7974a21e (gangway
and ring) and the one carrying this Result.

- One way alongside (line 2). `src/empire/voyage/alongside.ts` is pure: `wayAlongside(cells, her, hull, solid, mask,
  size, others)` finds every place a hand's width (`HAND` 0.06) off a pier column's open side, along it, clear of
  land, docks and other hulls, ranks them by how much pier lies along her and how far she must turn, and plots the
  way there with `seaPath` round the pier's corners (other hulls kept out of the search). `stepAlongside` steers her
  along it at a walking pace (`PACE` 1.3) and slides her in sideways the last bit; it answers 'done' or 'cannot'
  (held over 1.5 s). The voyage owns it: `comeAlongside(cells)`, `pierAt(x, z)` (the dock columns joined to one),
  `coming`, and the `alongside { ok }` event. `hail.ts` lost its own `alongsideOf`/`stepBringing`: the take-on, the
  give and the join ask the voyage and only wait on `coming`; nothing outside the voyage writes her place now.
  Tests: `src/empire/voyage/alongside.test.ts` (round a pier's head to its open side, never in land or dock, a hand
  off, along it, never faster than PACE; clear of a cog lying there; never between another ship and the shore her
  gangway goes to; null when walled off or no room). The old `towns/alongside.test.ts` went with the code it tested.
- Seen (line 3). Seed 7: the take-on rounds Home's three-dock pier to its north side (about 11 s), `take-on.png`;
  the give at Haverstock lies along the jetty by the container port, a carrier with the apple barrel on the pier,
  `give-7.png`. Seed 12: the give at Saltash lies along her small pier, `give-12.png`. `ready=join` (seed 7) comes
  alongside Haverstock's pier the same way, people cheering on the pier, `join.png`.
- Gangway (line 4). Done in the voyage, not in the ships: no place is taken that the line from another hull to her
  nearest shore crosses, so a cog's plank never comes ashore over her. `gangway.png`: the cog's plank lands on Home's
  pier, she lies on its other side.
- Ring (line 5). `ringOf(tw)` in `hail.ts`: the nearest middle to the berth whose whole ring (and 0.3 past its line)
  is water, r 2 down to 1.2, else the berth as before. Used by the hail, the give and the join (`join.ts`, one line).
  `ring.png`: the give's ring on open water off Saltash's piers.
- Logbook (line 6). `logbook.png` (after Leave): "Hail Haverstock" is in the first fold, but only two stops were open
  in `ready=hail`, not three.
- Look first (line 1): `look-give-7.png`, `look-take-on.png`, `look-boat-mend.png`, `look-salvage.png`.

Still wrong or not done:
- The salvage needs no change: its davit brings the rowing boat alongside her, and she is never moved (only her speed
  is stilled). No pier there; `salvage.png` shows the rowing boat coming back to her.
- Seed 12 has no pier within three columns of Home's berth (`headNear` is null): the take-on there does not move her,
  and the cog's plank lands on the sand. Not touched (Home's pier is the world's).
- `ready=mole` opens on the Mole Light's relight with too little gold, so the Mole town's join was not seen.
- Seen at the helm the give on seed 7 is half hidden behind rock pillars; the look-round shows it.

Tests: `src/empire/voyage`, `src/life/lights/sea`, `src/life/lights/towns` (43 files, 342 tests), and
`src/world/big/no-throw/001-010.test.ts`, `src/life/lights/opening/before.test.ts`: all pass. tsc clean, eslint clean
on the changed files. Free build line 78d81893f0ac28b8e2fbbaa8dc179c134e945fb1 unchanged. No new player line; no save
field changed. Outside the order's list: one line in `src/life/lights/towns/join.ts` (its ring through `ringOf`).

## After the merge (director, 2026-12-14)

Merged at `f11ca557`. Typecheck and eslint clean, the Free line unchanged, the voyage, sea and towns tests pass.
`ready=mole` was the one scene not seen: it was unplayable, but not because of the gold. The relight act gave the
guarded Mole Light its word, so E at Shingle's pier picked the light ("takes 1,500 gold") over the give. Fixed on the
trunk at `2bc2fa02`: the relight act leaves out a light whose `relightBlock` is anything but null or `'gold'`, and
`join.scene.test.ts` checks it (no word while guarded, one after the give). Probe: give, then relight, 2,064 to 726
gold, the light lit, the town joined; `.context/director/d-mole-done.png` shows the beam.
Left open (fix cards): seed 12's Home has no pier head near her berth (the take-on does not move her, the cog's plank
on sand); "Sail there" does not reach Home or Saltash on seed 12; the seed 7 give half hidden by rock pillars from
the helm.
