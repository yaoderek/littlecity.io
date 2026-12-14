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

## Result (the builder fills this in, then stops)

Done (branch `studio/neighbours/02b-the-asks-wired`, commits b1e29244, a4304cca, bc9a55a4 and this one):
1. Guns. A new `src/empire/lights/neighbours/guns.ts` holds the rule: `gunFiredAt(ctx, x, z)` cools every town not
   joined within TOWN_REACH of where a gun was fired from by 10; `neighboursOf(e).gunFired` now calls it, and
   `gunFiredBy(empire, x, z)` is the same for the shell's jobs (a fake empire without it is passed over). It is called
   once a shot (a galleon's six balls at one click are one shot) from: the ship's gun by her hand (`fireAt`) and at a
   foe (`fire`, the act's) in `src/life/lights/sea/acts/gun.rules.ts`; the fleet's ships firing by themselves
   (`shoot` in `src/life/lights/fighting/fleet/fleet.rules.ts`); a Cannon in her hand (`src/empire/jobs/gun.ts`); the
   flagship's broadside at the helm (`src/empire/jobs/flagship.ts`). The duel's foes do not call it. Tested in
   `src/empire/lights/neighbours/guns.test.ts`: her hand's shot near a met town -10 (a shot while loading nothing),
   her shot at a foe -10, the far town nothing each time, a foe's shots in the town's reach nothing, the fleet's
   first shot -10 near and nothing far, the empire's call the same as the rules'. A joined town is skipped by the
   rule but no test joins one.
2. The chain's hold. `load()` loads nothing while `neighboursBag(s).hold` has a load in it. Its refusals are now one
   `loadable()` with a reason each, read by `chainLoading(e).loadWhy(what, craft)` ('hold', 'sunk', 'carrying',
   'craft', 'full', 'owed', 'gold', 'blocks', 'cargo'); its loads are unchanged otherwise. The line
   `chain.hold-full` ("The hold has a town's load in it: land that first") is in `chain.lines.ts` in nine languages.
   Tested in `src/empire/lights/lighthouses/price.test.ts` (the hold full: nothing aboard, no gold spent, 'hold';
   the same save with the hold empty loads; the other reasons).
3. The gift goes. `gift` is out of `lights-api.ts`, the neighbours rules, `giftStanding` and STANDING's
   `giftGold`/`giftDayMax`. `raidFrom` writes her town's standing to 62 (12 over friendly) into the snapshot after
   the deals, WRITTEN with what it stands for, and grants 250 less gold (the gift's); `befriend` writes each town to
   friendly + FRIENDLY_CLEAR in one snapshot, WRITTEN, instead of twelve days of gifts (the route scene no longer
   plays those days). `raids.test.ts` writes Hale's standing (it already made the empire again from a snapshot).
   A save holding `giftDay` and `given` loads with them dropped: tested in `neighbours.test.ts`.
4. Tests run, all passing: `src/empire/lights/neighbours`, `src/empire/lights/fighting`,
   `src/empire/lights/lighthouses`, `src/empire/lights/raids.test.ts`, `war.test.ts`, `towns.test.ts`,
   `src/life/lights/lighthouses`, `src/life/lights/sea/acts/gun.test.ts`, `src/life/lights/fighting/fleet/fleet.test.ts`,
   `src/life/lights/fighting/duel`, `src/empire/jobs/gun.test.ts`, `flagship.test.ts`, `src/i18n`, every test in
   `src/app/ready` and `src/app/lights-ready.test.ts` (the raid scene's town friendly and warning, the route's two
   friendly towns). Typecheck and eslint on every changed file pass. Free digest unchanged (78d81893…).

Not done: no picture (no browser in this order).

Outside "Yours to touch", said plainly:
- `src/empire/lights/shared/state.ts`: two lines. The gift's `giftDay` and `given` were in the towns' type and read
  on load there; dropping them on load (line 3) could be done nowhere else.
- The two rules files under `src/life/**` (gun.rules.ts, fleet.rules.ts) got the one call each: line 1 names them
  ("the rules that fire for her", "the fleet's broadside").

Traps:
- Before this order the raid scene's town stood at about 48 (30, two deals +4 each, the gift +10), not friendly,
  since Neighbours 02 made a deal +4; the written 62 fixes that, and the scene's test now holds for that reason.
- A Cannon in her hand cools a town only if one stands within 12 columns of the Cannon: in the game that is rare.

Asks:
- Sea (`src/life/lights/sea/start.ts`, `loadNow`): when `load` answers 0, ask `chainLoading(empire).loadWhy(what)`
  and say `chain.hold-full` for 'hold' (it says "Not enough gold" today whatever the reason).
- Fighting/Defence: a Cannon firing by itself in a raid (the base battery driven by
  `src/life/lights/raid/defence.system.ts`) and the Stage 5a sea fight's own crews (`src/life/lights/battle/fight.ts`,
  `fire(…, false)` for her side) do not call `gunFired`: neither is in this order's files.
- Director: whether `loadWhy` (like the Neighbours methods) should be named in the `Empire` type; it is read with
  `chainLoading(e)` for now.

## Director's notes (after the merge, 2026-12-14)
Merged (the Free build line, typecheck, eslint clean; neighbours, fighting, lighthouses, raids, scenes and languages
pass). After it, mine: the pier's load refused over a town's load now says `chain.hold-full` (`src/life/lights/sea/start.ts`).
Decided: the Cannons firing by themselves at raiders cost no standing (they defend her home; her hand and her ships'
shots do), and the old sea fight (`battle/fight.ts`) is retired, so it is not wired. The edits to `shared/state.ts`,
`gun.rules.ts` and `fleet.rules.ts` stay.
