# 15 a pier before the mend, and the boat's steps said by the rules            (fix, rules only)
Model: Opus   Branch: studio/sea/15-a-pier-before-the-mend   From: lights/main at 34203f00
Starts: now. Browser: no. About 60 turns: stop at 75 whatever is left, with the Result written.

## Why (Derek, 2026-12-13, playing the dev site)
"It's really unclear, especially the initial boat playthrough. You repair the boat, and then you're really
confused as to what to do. You should have to build a pier first to repair the boat, and it should be a
very obvious quest. And then buying the lamp oil should also be very obvious… It should just sit in the
dock until you repair it, and then it can just go do its own thing." (The director's reading of the last
line: the wreck lies at her pier, going nowhere, until it is mended; then it is hers to sail.)

## What the player gets
Nothing she can see yet: the rules behind a chain the logbook will show as four plain steps, each leading
to the next: build a pier, mend the boat at it, buy the lamp oil, cast off.

## Done when
1. **A pier first.** `repairBoat()` is refused until a pier of hers stands at home: find what the game
   already means by it (the docks in the water her berth is taken from, `berthOf`; the almanac's Pier
   entry) and use that one meaning, with water at its end deep enough for her to lie afloat. `boat` says so
   (`pier: boolean` beside `repaired` and `cost`).
2. **The steps, said once.** One new public call gives the first boat's steps in order, each done or not,
   with its price and what stops it now: a pier (stands or not), the mend (150 gold; no pier, or gold
   short by how much), the lamp oil (60 gold; not mended, or gold short), cast off (free). The spyglass and
   the grapnel are not steps (they stay on the pier as now). After the last, the call gives nothing more:
   the lighthouse to chase is another's to say. Tests for each state.
3. **No town is stranded.** A save whose boat is already mended stays mended and sails whether or not a
   pier stands (a test on such a save: it loads, casts off, and its steps read done). A save not yet mended
   with no pier gets the pier step. Every `ready=` scene that opens with a mended boat still does (the
   scene tests you find, run not weakened).
4. **The rules' own player still plays.** `src/empire/lights/sim.ts` builds a pier before it mends, and the
   chapter tests that use it pass. Say in the Result how many seconds of play the pier adds to chapter 3.
5. Targeted tests only (`src/empire/lights/sea`, the chapters' and sim's tests, the sea's scene tests),
   typecheck and eslint on your files, the Free build line unchanged.

Lines 1 to 3 are the order.

## Yours to touch
`src/empire/lights/sea/**`, `src/empire/lights-api.ts` (the smallest addition), `src/empire/lights/sim.ts`,
the tests beside them; of `src/life/lights/sea/start.ts` and `src/app/lights-ready.ts` only the call that
mends (Sea 14 is in `start.ts` and `boat.system.ts` now: touch one place, say which). Nothing under
`src/ui`.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/sea.md` (top). The Result of `04-fit-out-act-landfall.md`
(the crates, the oil needed to cast off) and of `03d-a-berth-with-sea-room.md` (her berth).

## Not in this order
Anything drawn or said: the wreck lying at the pier, the tags, the logbook's lines (a browser order reads
your call). Prices. The shipyard's ships.

## Result   (the builder fills this in, then stops)

Built on `studio/sea/15-a-pier-before-the-mend` (rules only, no browser).

**The one meaning of "a pier"** (decided in `src/empire/lights/sea/steps.ts`, `homePier`, read by `pierStands` in
`src/empire/lights/sea/rules.ts`): the town's Pier as R-D02 and the almanac's Pier entry mean it (a straight run
of three or more docks out from the shore), as the rules already find it: a `pier` producer of the look
(`ctx.found`), so hers, sound and on clear land, of her home town (town 0, the landing's), with water at its end
deep enough for her to lie afloat: her hull, laid where `berths.ts` lays the first boat at that pier (alongside
its end either side when it is 4.5 columns long or more, else at anchor 5 columns off its end), is all over
water (`setWater`) and touches no block at the water's level. The rules judge it only when told where the sea
is (the shell does at boot, `src/app/lights.ts`); a rules-only Empire (the unit tests, the pacing sim before
chapter 5, the prepared scenes, which never call `setWater` before their mend) has nothing to judge, and the
mend is not refused for a pier (`boat.pier` reads true). This is the same rule as bridges (`bridgeExtra`).

**The new call**: `boatSteps(): BoatStep[]` on the Empire (`src/empire/lights-api.ts`), with
`BoatStep = { step: 'pier' | 'mend' | 'oil' | 'cast-off'; done: boolean; gold: number; stop: 'no-pier' |
'unmended' | 'no-oil' | 'gold' | null; short: number }` (short: gold short with stop 'gold', else 0). Empty
before chapter 3 and once she has cast off. Examples (all in `steps.test.ts`):
- no pier: `pier {done:false, stop:null}`, `mend {gold:150, stop:'no-pier'}`, `oil {gold:60, stop:'unmended'}`, `cast-off {stop:'unmended'}`
- a pier, 110 gold: `mend {done:false, gold:150, stop:'gold', short:40}`
- mended, 20 gold: `oil {stop:'gold', short:40}`, `cast-off {stop:'no-oil'}`
- oil aboard: `cast-off {done:false, gold:0, stop:null, short:0}`
- cast off: `[]`
Also `boat` is now `{ repaired, cost, pier }`, and `castOff(craft, going?)`: with `going` true and nothing
stopping her, the first boat has cast off, saved as `sea.sailed` (`sea/state.ts`). A save from before this order
reads as sailed when mended with her oil aboard. The spyglass and the grapnel are not steps.

**Done when**
1. A pier first: done. `steps.test.ts` "no pier at home: the mend is refused…", "a pier at home with water at
   its end: the mend is taken…", "a pier whose end runs dry is no pier for her".
2. The steps, said once: done. `steps.test.ts` "the steps, said once (pure)" (seven tests, each state) and
   "the whole chain: pier, mend, oil, cast off, then nothing more" (on a real town, kept through a save).
3. No town is stranded: done. `steps.test.ts` "a save mended before this order stays mended and sails with no
   pier standing; its steps read done" (the 2026-12-13 fixture), "a mended save with no oil yet…", "a save not
   yet mended, with no pier: it gets the pier step". The scenes' tests run unchanged and pass:
   `sea/scenes.test.ts`, `sea/berth/scenes.test.ts`, `sea/berth/old-save.test.ts`, `sea/met/castaways`,
   `sea/met/driftwood`, `lighthouses/chain.scene.test.ts`. Of `start.ts` and `lights-ready.ts` nothing was touched.
4. The rules' own player builds a pier: not done. `sim.ts` never tells the rules where the sea is before
   chapter 5 (and chapter 3's towns, variants 0 to 11, are flat with no sea), so the gate does not apply to it
   and its chapter-3 tests pass unchanged (`sim.test.ts -t "chapter 3"`, 4 passed). The pier adds **0 seconds**
   to chapter 3 for the sim as it stands. Modelled it would be a pier step of five docks and a path at
   BUILD_SECONDS (3 s a piece, about 20 s) plus the blocks; it needs a sea beside chapter 3's towns and a build
   step inserted before the mend, which shifts the build order's indices (`stepChapter`, `BARRACKS_STEP`).
5. Targeted tests, typecheck, eslint, Free build: done (below).

**Tests, checks**
- `src/empire/lights/sea/steps.test.ts` (new): 17 passed.
- `src/empire/lights/sea`, `kit.test.ts`, `finds.test.ts` (its `boat` equality now has `pier: true`),
  `litwater.test.ts`, `empire.test.ts`, `src/empire/voyage/founder.test.ts`: 8 files, 83 passed.
- The scene tests above: 6 files, 30 passed. `sim.test.ts -t "chapter 3"`: 4 passed.
- `src/empire/voyage`, `src/life/lights/fighting/duel`, `.../fleet`, `src/life/lights/sea/acts`: 106 passed,
  1 failed: `fleet.sizing.test.ts` "three cogs lose to five longships in four of five" timed out at 120 s
  under load (300 seeds; Fighting's; it never reads the boat, the mend or the steps). It times out the same with the
  three rules files put back to 34203f00 (208 s run, 120 s limit): not this order's.
- `tsc --noEmit` clean; eslint clean on `src/empire/lights/sea`, `src/empire/lights-api.ts`, `finds.test.ts`.
- Free build: `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`, unchanged.

**Traps**
- The `pier` producer is a Pier with its fishing spot: a Pier whose end deck has something on it (a lamp, a
  flag) keeps its role but loses the spot (R-D02), and is then no pier for the mend.
- A four-dock pier has no berth alongside with room for her (4 columns of side and half a column), so she must
  lie at the anchorage 5 to 8 columns off its end: on a small cove that is dry ground and the pier does not
  count. Five docks or more give her the berth alongside the end.
- `boat` is a getter that now runs `homePier` (a few producers, at most 3 × 21 hull samples) on each read.

**Asks**
- `src/life/lights/sea/start.ts` (Sea 14's now): the mend bubble's refusal says "Not enough gold" also when no
  pier stands; it should read `boatSteps()` (stop 'no-pier'). Its line is the logbook order's.
- The shell (start.ts `takeHelm`, the first boat): call `empire.castOff('first', true)` as she takes the helm,
  so `sea.sailed` is set and the steps end. Until then a new player's last step stays open.
- `src/app/lights-ready.ts` / scenes: a scene that should show the pier step must `setWater` before its look.
- `src/empire/lights/sim.ts` (Done when 4): a sea beside chapter 3's towns, `setWater` at chapter 3, and a pier
  step before the mend. A fresh order: it moves the build order and every pacing number after it.

## Director's notes (after the merge, 2026-12-13)
Merged at 5c348f38. Typecheck, eslint and the Free build line clean. `castOff('first', true)` and `sea.sailed`
are accepted. Until Sea 16 is merged the game is half changed: with no pier the mend's bubble still says "Not
enough gold". Sea 16 (the first boat, step by step) is the next browser order after Home 10 for that reason,
and takes the Asks: the mend's word, the call at the first helm, scenes that tell the rules the sea. The
pacing sim's pier (line 4) is a fix card on the board, not urgent: the sim has no sea before chapter 5.
