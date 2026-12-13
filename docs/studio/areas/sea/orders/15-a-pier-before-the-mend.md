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
