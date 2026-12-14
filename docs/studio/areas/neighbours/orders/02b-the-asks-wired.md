# 02b the asks wired            (fix, rules; no browser)
Model: Opus   Branch: studio/neighbours/02b-the-asks-wired   From: lights/main at 1497e546 or later
Starts: now. Browser: no. About 60 turns: stop at 80 with the Result written.

## Why
Neighbours 02's Asks (its Result, "Asks") were left for their owners. They are small and the director gives them
to one fix order: until they are done a gun fired by a town costs nothing, the chain can load over a full hold,
and the old gift is still a way round the towns' rules.

## What the player gets
A gun fired within a town's reach lowers her standing (-10, as 02 says), the lighthouse chain will not load while
the towns' hold is full, and the only ways to a town's favour are the deeds 02 lists.

## Done when
A commit after each line.
1. **Guns.** Every place an Empire gun fires (her own gun, a Cannon, a ship's or the fleet's broadside: find them in
   `src/empire/lights/fighting/**` and the rules that fire for her) calls `neighboursOf(e).gunFired(x, z)` once per
   shot, where the ball is fired from. Foes' guns do not. Tested: a shot near a met town lowers her 10, a shot far
   off nothing, a foe's shot nothing.
2. **The chain's hold.** The lighthouse chain's `load()` (`src/empire/lights/lighthouses/rules.ts`) refuses while
   `neighboursOf(e).hold` is full, with its own reason (as it refuses with cargo aboard). Any new player line through
   the chain's lines file in nine languages. Tested.
3. **The gift goes.** `gift` leaves `lights-api.ts` and the neighbours rules. Its callers change, decided: the
   prepared scenes (`raidFrom` in `src/app/lights-ready.ts`, `befriend` in `src/app/ready/ships.ts`) write the
   town's standing into the snapshot the scene opens from, marked `WRITTEN` with what it stands for (deeds done
   over the days the scene skips), the way those files already write gold; `befriend` keeps both towns clear of
   friendly by `FRIENDLY_CLEAR`. `raids.test.ts` sets standing the same way. A save holding `giftDay` and `given`
   still loads (the fields are dropped on load). Tested.
4. Targeted tests (`src/empire/lights/neighbours`, `src/empire/lights/fighting`, `src/empire/lights/lighthouses`,
   `src/empire/lights/raids.test.ts`, `src/app/ready`, `src/app/lights-ready*.test.ts` if any), typecheck and eslint
   on your files, the Free build line unchanged.

## Yours to touch
`src/empire/lights/neighbours/**`, the fire calls in `src/empire/lights/fighting/**` and wherever a gun of hers
fires in `src/empire/**` (the call only), `load()` in `src/empire/lights/lighthouses/rules.ts` and its lines,
`gift` in `src/empire/lights-api.ts`, `raidFrom` and `befriend` (the standing only), `raids.test.ts`.
Nothing in `src/life/**` or `src/ui/**` but a lines file if line 2 needs one.

## Read
`docs/studio/HOW-TO-WORK.md`. `02-the-towns-rules.md`: its Result, Asks and Director's notes.
