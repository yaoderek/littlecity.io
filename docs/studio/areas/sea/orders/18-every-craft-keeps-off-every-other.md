# 18 every craft keeps off every other            (fix, rules and motion; no browser)
Model: Opus   Branch: studio/sea/18-every-craft-keeps-off   From: lights/main with Sea 14 merged
Starts: now. Browser: no. About 70 turns: stop at 85 whatever is left, with the Result written.

## Why (Derek, 2026-12-13, playing the dev site)
"Your ship glitches through other ships as well. It just passed through directly." Sea 14 stopped her
helm sailing through another hull. Its Result names what is left: the craft that sail by themselves
still pass through her and through each other, and some craft give no true size.

## What the player gets
No two hulls on her sea ever lie through one another, whoever steers them.

## Done when
1. **Every craft has a true rectangle.** Longships, hulks and prizes say their own length and beam (from
   what is drawn; a prize keeps its hull's), and the trader's cog says its heading. `voyage.hulls()`
   (Sea 14) then reads them as it reads the rest. One overlap test for all: the duel's rules use
   `sailing.ts`'s rectangle and overlap rather than a second copy, with every duel test passing unedited
   and `src/life/lights/fighting/fleet/fleet.sizing.test.ts` passing as it stands.
2. **Craft that sail by themselves give way.** Her ships on their routes and sent to a harbour, and the
   trader's cog, steer round any hull in their way (hers at a helm or lying still, each other's, a foe's,
   a wreck's) and never stop for good: a craft that cannot pass waits clear of the other and goes on
   when the water is free. Test in the rules alone: two of her ships on crossing routes, a ship whose
   route runs through her lying still, the trader's cog coming in to a pier with a hull lying across
   its road; on ten seeds none overlaps another at any tick and every one arrives, at most 20 s late.
3. **A berth is still a berth.** Ships berthed side by side at a pier or a quay are not "in each other's
   way": casting off from her pier with ships berthed beside her works (Sea 14 left this untested: test
   it), and Sea 12's mooring tests pass unedited.
4. Old saves load (nothing new is kept). Targeted tests only (`src/empire/voyage`, the ships' and the
   towns' tests you touch, `src/life/lights/fighting/duel`, `fleet.sizing`), typecheck and eslint on your
   files, the Free build line unchanged.

Lines 1 and 2 are the order.

## Yours to touch
`src/empire/voyage/**`; the files that move her ships on routes and the trader's cog (find them: Sea 14's
Result names the owners); in `src/life/lights/fighting/**` only the foes' and prizes' sizes and the
duel's use of the shared rectangle. Not `src/life/lights/sea/start.ts`, not `acts/**`, not
`src/life/lights/finds/**` (the salvage's rowing boat is Sea 17's), not `battle/fight.ts`.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/sea.md` (top). The Results of `14-hulls-are-solid.md`
(all of it: the list, what is approximate, the Asks) and `13-a-crafts-size.md`.

## Not in this order
The Battle flagship's steering. The castaways' raft and the idle dinghy (not drawn, so not walls). Anything
seen: a later browser order looks at it.

## Result   (the builder fills this in, then stops)
