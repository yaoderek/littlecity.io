# Work: running note (Round A, branch `lights/a-work`)

**Latest (after the real rules, 8b03d2e4+, and `lights/a-shore` merged):** coins only for `earned` whose
`why` is not `'rate'` (and the discoveries', the return's); the gathering's coin is the rules' `earned`
(no second coin from ripe.system); bubble sizes 1, 1.12, 1.25, 1.38 (the rim and the seeds tell the size);
a bubble gathered by itself (a barn, the gatherer) pops where it hung; the gatherer walks to a ripening
bubble near home and stands by it until the rules gather it at plump (the rules call `gather(key, 'auto')`,
the town never does); the wedding's party goes home after the bouquet, and the supper packs up after the
toast, once their big day ends. Last look: `.context/work/shots/work-0.png` (open), `work-1.png` (shut),
`work-2.png` (from behind), `work-3.png`/`work-4.png` (a worker opening the shops), `work-5.png` (bubbles),
`work-7.png`–`work-9.png` (the woodcutter's card and log), `work-10.png`/`work-11.png` (the return).

**Done** (tests in `src/life/lights/work/`, `ripe.test.ts`, `gold.test.ts`; 70 in `src/life/lights`):

1. **Shut means shut** (`work/shut.ts`, `work/shut.system.ts`): a producer with `worker === null` (or, for an
   old fake, `!staffed`; never a route, rock fisher or quay) shows its shutters closed (its own windows; mood
   leaves them alone), a stall has a canvas sheet tied over its counter, a windmill's sails run down and stand
   still, and a "Hands wanted" board stands by its door (a field's, orchard's or pier's at its corner).
   Nobody works there: the crowd sends no job worker (`crowd.ts` workGoal) and the board offers no work or
   trade plan at or beside it (`board.ts` host.next). When `worker` turns from null to a door, she walks from
   that door to the board, takes it up (as a plank), the shutters swing open, the sheet rolls back, she goes
   in at its door. A place losing its worker while watched shuts again (board popped up with a puff).
2. **Bubbles in four sizes** (`ripe.system.ts`): `Ripe.size` 0–3 drawn ×1, 1.12, 1.25, 1.38, a gold rim
   from heavy, gold seeds turning slowly round a bursting one; a change swells over a second (never a jump).
   `Gathering.crew` hands (cap 4 / 3 phone / 1 rough); a crew of 3 or 4 carries a wheat or paddock harvest in
   a handcart (`cart-2`, `cart-3`).
3. **Coins**: per Derek (2026-12-09) proposal 14 and the market's double coins are **cancelled**. Steady
   income raises no coin; one-time pay does; every coin is 1/1.4 of its old size (`gold.system.ts`,
   `COIN_SIZE`, `steady()`).
4. **Apprentices** (`work/apprentice.ts`, `work/apprentice.system.ts`): on `taught` (and from
   `apprentices()` at load) the woodcutter sets off in time to be chopping at the nearest standing tree to her
   home when her `blocks`/`woodcutter` comes; the Blocks card flies from the tree, a puff of leaves, she
   carries the timber to a log pile by the landing's fire (grows to six) and goes home. The rock fisher
   fishes beside the landing's own fisher and every 40 s carries her catch to the stall her link feeds (else
   the nearest within 40 steps). The gatherer walks to the nearest plump-or-bigger bubble within 12 columns of
   home as it ripens and stands by it until the rules gather it at plump, then carries the basket home.
5. **Big days** (`work/bigdays.system.ts`, seams in the chains): with Empire's clock set, the market is open
   only while a `market` big day is on, the band plays while a `show` is, and a wedding or harvest supper
   (any season) starts once on its `bigDay` event. Free build keeps every scene's own clock.
6. **The return** (mend 10, `work/coins.ts` `returnShower`): each roof gives up its coins in turn over five
   seconds, biggest first, at the smaller coin size.

**Seams in base files** (all no-ops unless Empire sets them, through `src/life/lights/work/hooks.ts`):
`src/life/town/board.ts` (host.next skips a shut plan), `src/life/people/crowd.ts` (workGoal),
`src/life/wind/sails.behaviour.ts` (a still mill's target speed 0), `src/life/town/chains/market-day.ts`,
`wedding.ts`, `places.ts` (show), `supper.ts`.

**For the join (orchestrator)**
- The interface should write `t('Hands wanted')` over each board from `wantedOn(stage)`
  (`work/shut.system.ts`), close in only. The line is translated in all nine languages.
- (Done with the rules: `earned.why`, the gatherer, `bigDays()`, `apprentices()`, `stumps()` are real.)

**Not done / known**
- No one-time flourish when a market day starts (Derek: allowed, "small"); the traders walking in with crates
  are the start, not handcarts.
- The woodcutter shows the chop with the `hammer` pose (there is no axe load) and does not draw the fall;
  the stump is the Jobs owner's drawing.
- The wedding and the supper wind up when their day ends, but not before the bouquet / the toast.
- Pictures: `.context/work/shots/` (look script `.context/work/look-work.mjs`), not committed.
