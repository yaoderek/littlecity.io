# Work: running note

## Stage 4 (chapter 5, "The town works"), branch `lights/4-work`

**Done**
- **Every working link carried** (`src/life/lights/work/carry.ts`, `carry.system.ts`): one carrier per link with
  `carried` > 0, the link's good in her arms (grain and flour sacks, a tray of loaves, a basket of apples, the
  catch, a fleece, herbs, honey), door to door along the walking graph and back, off again every 60 ÷ `carried`
  s (a cart's three loads every 180 ÷ `carried`), at once if the trip took longer. On a `cart` link she pushes a
  handcart of three loads out and the empty one back; idle, the cart stands by the source's door. Her link
  stopped (or asleep), she walks home in at the source's door. In Empire the base town's own carrying legs
  (`bread:sack`, `bread:deliver`, `apples:deliver`, `fish:deliver`…) are not offered (`CARRIED_LEGS`, ./shut.ts),
  so a link is never carried twice; work at the source (baking, fishing, picking) stays.
- **Loads waiting**: `Producer.waiting` (0–6) heaped against the wall by a source's door (its own good) or at a
  seller's counter (what reaches it), three, two, one; one load more or less every 0.7 s with a dust puff.
- **Somebody at work** (`workers.system.ts`) at each staffed paddock, herb garden, hives, barn, watermill,
  greenhouse, quay, port and inn (the base town already shows the others), from her own door, two poses in
  turn, home when it shuts. Hands wanted boards stand at every shut producer of any kind (sawpit and quarry
  included, by their structure).
- **The woodcutter**: an axe swung on twos while she chops (on her shoulder walking), her tree lifted and falling
  away from her, lying, taken up as timber with a puff, a stump (the jobs' mesh), then a sapling growing back as
  the rules' `stumps()` count it, and the tree as it was.
- **Per town**: carriers walk only the rules' links (never between towns unless linked); workers come from their
  own producer's worker door (test: two towns' links, nothing crossing).
- **Prepared scene** `?empire=new&ready=chains` (`src/app/ready/work.ts`, registered in `lights-ready.ts`, test
  `src/app/ready/work.test.ts`).
- Bubbles: the trunk's size (77553efb) kept as is.

**Cost** (seed 7, `ready=chains`: 52 people, 12 links, 12 carriers): the work's four systems headless 0.05 ms a
frame, 0.20 ms per edit at worst (the shared walking graph's router made again; one router for all of the
work's walkers, `work/paths.ts`). In the browser (1440×900, M-series GPU) life per frame over 200 frames: 0.66 ms
mean, 1.0 ms p95 with the work on; 0.88 / 1.6 with it off (the difference is noise: the work's share is under
the measurement's). Caps: carriers 16 / 8 / 4, workers 12 / 6 / 2, all asleep past 48 columns from the view.

**Scene, what it shows** (honest about what it does not): chapter 5 by the fire, 52 people; the bread chain
whole (wheat field → windmill → bakery → stall and shops), sacks walking from the mill, handcarts on the
square's short links; crates waiting at the stall (3) beside the empty squares of its plaza with a second
Stall held; an orchard on the far side with its shop down a lane with five gaps (paving them turns its links
to handcarts: tested). Not as asked: the orchard's apples also go to the bakery side (the lit land is too small
on seed 7 for a 26-step lane with no other seller nearer), and there are 52 people, not 40 (the bread side's
producers need their workers).

**Looked at** (three browser runs; pictures in `.context/work/shots4/`, not committed): `a-chains-14s.png`,
`a-chains-close.png` (carriers with baskets, jugs, sacks; carts on the square), `b-stall-close.png`, `b-hives.png`
(the hives' workers), `c-wood-strip.png` (the woodcutter taught by three trees felled: chopping, the tree down,
the timber on her shoulder and the stump; her round set off on time in the real app). No console errors.

**Not done**: a bare counter where nothing arrives (the stall's goods are in its baked mesh); the stall's stack
sits at its counter's foot and can be hidden by houses south of it; no 80-person measurement (the scene has 52);
the axe was not seen in the picture (moved out to her side after; not looked at again); the rules chose an
orchard tree for the woodcutter (theirs to say whether an orchard's trees may be felled).

---

## Round A (branch `lights/a-work`)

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
