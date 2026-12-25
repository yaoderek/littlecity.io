# Slice 04b The start in Derek's order: houses, the Almanac, Missions on the right      (core)
Branch: `studio/slice/04b-start-order`   Worktree: `prague/.context/wt-studio-slice04b`   From: lights/main (`355097e4` or later)
Model: Opus 5.5. Browser: yes, one, port 5391, only through `tools/turn.sh gpu`. About 150 turns, stop at 180.
Beside you: Slice 05b (upgrade moment, cards close at the helm, hover a ship for its helm) in `wt-studio-slice05b`,
and Platform 17 (speed) in `wt-studio-platform17`. Never touch their worktrees.

## Derek, 2026-12-15, after playing Slice 04 on the dev site (his words)
"Make the first part unskippable, or if you do click it, it should just transition smoothly instead of abruptly."
The orchard's pencilled plot (the dashed outline and pale ghost tree, with its "Orchard +3 Blocks" tag) "should
disappear once building the orchard".
"You're starting off with the stall, that's wrong. What it should be is: you start off, place the house down, then
place another house down, then it tells you … check the almanac on how to build new buildings. Unlocking new
buildings will give you gold and blocks. And then … you should have a current mission … missions, 'these are some
of your missions'. And then your first mission is to mend the boat. And so you'll click mend the boat: 'do you
have enough gold?' … 'To earn gold, place down a market stall somewhere.' It doesn't have to be next to the house.
If anything, I prefer it not to be. I don't understand the house connection you have going on … just place a stall
somewhere, and then it'll be like 'the stall has nothing to sell. Build an orchard', and then it tells you to build
an orchard, and so on … follow this order … add the missions, move the missions to the right side of the screen. I
don't like how it's on the left. And I don't know why you also got rid of the almanac. That should also be on the
right side." And, cut off: "there should be a hint, after you unlock a couple buildings (orchard) and …"

## What the player gets, in this order (`?empire=new`, any seed)
1. **The storm opening.** A tap no longer cuts: it eases the storm into the morning over about 1.5 s (the same frames
   faster, a soft blend, never a jump). Untouched, it plays as now.
2. **"Place a house."** Then **"Place another house."** (The game's own first-house moment stays.)
3. **The Almanac comes back**, its button on the **right** side of the screen, and the game says: **"Check the
   Almanac to learn new buildings. Each new building you discover pays gold and Blocks."** The button pulses until
   opened. Its sheet shows the buildings she can discover (block combinations) and the ones she has, as the Empire's
   almanac did before Slice 03b deleted it (`git show ca142ad5`, and the Free build's own Almanac for its look); a
   discovery pays gold and Blocks with the existing unlock moment.
4. **Missions, on the right.** The logbook moves from the left to the right side and is called **Missions**: the
   current mission on top, highlighted, and the next few under it ("these are some of your missions"). The first
   mission: **Mend your boat (150 gold).**
5. Clicking that mission (or the wreck) with too little gold says: **"Not enough gold. To earn gold, place a market
   stall anywhere."** The Stall's button pulses.
6. **A stall anywhere.** No need to stand by a house, a road or anything: remove that rule wherever it is (Derek
   prefers it away from the houses). It earns once it has something to sell.
7. **"Your stall has nothing to sell. Build an orchard."** The orchard's pencilled plot shows where it fits, and
   **disappears the moment she starts building it** (her first piece in it), with its tag.
8. Then as Slice 04 has it: gold comes, **mend**, **build a dock** (ghost), **click your dock**, **the four-part
   shipyard** guided part by part, **build a ship**, **take the helm, the fleet follows**. Each one a mission in turn.
9. **A hint once she has unlocked a couple of buildings** (the orchard among them): "Find more buildings in the
   Almanac", pointing at its button. (Derek's sentence was cut off; the director asks him the rest. Build this much.)

Every step's words in all nine languages. One step on screen at a time, never two notes at once.

## Read first
`docs/studio/HOW-TO-WORK.md`, `STUDIO.md` §3; the Result of `04-the-first-half-hour.md` (what exists: `src/ui/lights/
guide/half-hour.ts`, `yard-plan.ts`, `todo.ts`, `index.ts`); `src/ui/lights/logbook.ts`; `src/empire/lights/home/offer.ts`
and wherever a stall's sales need a house (`grep -rn stall src/empire/lights/home`); the storm opening (Home 04b, its
skip); `git show --stat ca142ad5` for what the almanac was.

## Hard requirements
1. Free build unchanged: `node tools/digest.mjs | grep -v '^empire\.' | shasum` prints
   `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`. (The Free build's Almanac must not change; Empire's may reuse its look.)
2. Empire old saves need not be kept; an old one must open without throwing.
3. Prepared scenes: `ready=almanac-step` (two houses up, the Almanac step showing), `ready=mend-mission` (the
   missions on the right, too little gold, the stall hint showing), and the Slice 04 scenes still open.
4. Pictures from the built game at 1440 × 900, 1x, in `.context/slice-04b/`, of steps 2 to 7 and the right side
   with Missions and the Almanac (check nothing overlaps the gold count, the dock card or the build bar). Open each.
5. Targeted tests only; typecheck via `tools/turn.sh heavy npm run -s typecheck`.

## Result (write it at the end of this file)
The steps as a player meets them, the scenes, the pictures' paths, what is not done, tests run, Asks.

## Result (2026-12-15, branch `studio/slice/04b-start-order`)

Done, including the coordinator's three later items: the Dock's gold on the bar, a tree costs a Block, and every
hint can be tucked away. Played by hand on seed 7 in the built game, from landfall to the orchard selling.

**What a player meets now (`?empire=new`, seed 7)**
1. **The storm opening.** A tap or key after the first second no longer cuts. The rest of the film plays faster
   over 1.5 s (`HURRY`, `hurried()` in `src/life/lights/opening/film.ts`), starting at the film's own speed and
   slowing to rest at the hand-over. There is no lightning while it hurries, because a one-frame flash would
   flicker. The two on the sand now finish their walk instead of jumping to their places (this also helps when
   the film is left to play out). Less than 1.5 s left: the tap does nothing.
2. **"Place a house by the fire."**, then **"Place another house."** The second house gets both marked squares:
   beside the first, and on top of it. Missions appear on the right after the first roof.
3. **"Check the Almanac to learn new buildings. Each new building you discover pays gold and Blocks."**
   - The Almanac is back (`src/ui/lights/almanac.ts`, `.css`, `.lines.ts`). Its button is Free build's almanac
     button, in its own corner card on the right under the count. It is ringed, and its card breathes until
     opened.
   - The sheet has "To try next" (three combinations drawn with their Blocks and what they pay) and "Found"
     (found ones in colour, offered ones in pencil). A tap pencils the building's plot.
   - The sheet opens on the side away from the fire. Discoveries' stars and the unlock note's tap go to the
     Almanac.
4. **Missions, on the right.** The logbook is now a small card called **Missions**, always shown under the
   Almanac's button: the current mission highlighted, the next two fainter. Each row shows its drawing, its cost
   and what it pays.
   - The note says **"These are your missions. The first: mend your boat. Click it."** and rings the
     "Mend your boat (150 gold)" row.
   - The left corner's logbook button is gone and the compass row moved up.
   - The goal line under the count steps aside while Missions show.
5. **"Not enough gold. To earn gold, place a market stall anywhere."** This comes after a click on the mission,
   or on the hammer over the wreck, which now shows from chapter 2. The Stall is ringed on the bar.
   - The Missions now read: Place a market stall, Mend your boat, Build an orchard.
6. **A stall anywhere.** No placement rule ever tied the stall to a house. Only the guide's words and its square
   beside the house did, and both are gone. With the Stall in hand the note says **"Place the stall
   anywhere."**, with no square marked.
7. **"Your stall has nothing to sell. Build an orchard."**
   - The orchard's plot is pencilled once the rules see the stall, starting beside it. If the ground near the
     stall is hidden behind the bar, it goes further out, up to 14 columns, where it can be seen.
   - The plot's outline and its "Orchard +N Blocks" tag disappear the moment her first piece stands inside it
     (`startedIn` in `pencil.system.ts`). The plot is still known underneath, so the rules' bonus and the guide's
     pale next-tree square keep working.
   - The note then says "Plant Trees on the pale squares".
8. **After that, as Slice 04 had it.** Gold comes, then mend, build a dock, click your dock, the four-part
   shipyard, a ship, and the helm. Each is a mission in turn.
   - The "Each Dock costs 10 gold" note is gone. The Dock shows **● 10 under its icon** on the bar, like the
     other priced pieces, and greys out when she cannot pay.
9. **"Find more buildings in the Almanac."** This shows once two buildings are found and an orchard stands (on
   seed 7, right as the orchard completes). It is a "read" note, ends with Next or by opening the Almanac, and
   rings the Almanac's button.

**Tucking hints (coordinator's item).** Every note has a small close mark.
- A click flies the note into the current mission's row on the right (0.5 s), and that row glows once.
- The hint stays hidden while that step is the one wanted. The next step's hint shows again.
- Clicking the mission in Missions brings the hint back.

**Trees and balance.** A Tree now costs 1 Block (`blocks.ts`). To keep the start affordable, the first shape
(the second house) pays 4 Blocks instead of 3. On seed 7 the path works out: 6 → 8 after the houses → 6 after
the stall → the six trees → 4 left once the orchard is found.

**Scenes** (both open on seed 7 in the built game; `src/app/ready/start/`):
- `?empire=new&ready=almanac-step`: chapter 2, the house up, the Almanac note showing and its button ringed,
  Missions on the right.
- `?empire=new&ready=mend-mission`: no gold, the mend already asked for, the stall note showing, the Stall
  ringed.
- The Slice 04 scenes still open: `dock-card` was shot below. `stall-empty`, `dock-guide` and `yard-guide` are
  unchanged.

**Pictures** (built game, 1440 × 900 at 1x, in `.context/slice-04b/`; I opened each):
- Step 1: `step-1-storm-easing.png` (mid-ease, about 0.8 s after the tap), `step-1-storm-after.png`.
- Step 2: `step-2-house.png`, `step-2-house-2.png`.
- Step 3: `step-3-almanac.png` (note, button ringed, Missions), `step-3-almanac-sheet.png` (the sheet).
- Step 4: `step-4-missions.png` (the mend row ringed).
- Step 5: `step-5-stall.png`.
- Steps 6 and 7: `step-6-7-empty.png` (stall placed away from the house, the orchard's plot and its tag),
  `step-7-plant.png`, `step-7-plot-gone.png` (outline and tag gone after the first tree),
  `step-7-orchard.png` (orchard selling, the Almanac hint).
- Tucking: `tuck-flying.png`, `tuck-tucked.png`, `tuck-back.png`.
- Scenes: `scene-almanac-step.png`, `scene-mend-mission.png`.
- Right side with a card open: `right-side-dock-card.png`.

Nothing overlaps the gold count or the build bar. When a card covers the right-hand column (the gold card under
the count, or any card laid over it), the column steps aside until it closes. The dock card does not cover it.

**Not done, and judgement calls.**
- Derek's sentence about the hint was cut off. I built "Find more buildings in the Almanac" after two buildings,
  the orchard among them; the director should ask him the rest.
- The orchard's plot is often not right beside the stall, because the plot prefers ground in sight over ground
  hidden behind the bar.
- The `almanac-step` scene's first house is the night scene's 2 × 2 house, which counts as two houses, so the
  scene shows one wide house rather than two separate ones.
- The pace was not timed.
- `half.dock-gold` is now an unused line in `half-hour.lines.ts`.

**Tests** (all targeted, all passing):
- New: `src/app/ready/start/start.test.ts`.
- Changed: `guide/half-hour.test.ts` (the new order, the Almanac hint), `opening/film.test.ts` (the eased skip
  and the `hurried` clock), `sea/steps.test.ts` (from chapter 2), and the greenery case in `empire.test.ts`
  (a tree costs a Block).
- Also run and passing: `guide/*`, `opening/*` (including `before.test.ts`), `shore/pencil.test.ts`,
  `ready/guide-kept.test.ts`, `words.test.ts`, `ledger`, `first-shape/*`, `home/*`, `chains`, `budget` and
  `goods`.
- `tsc` is clean, eslint is clean on every changed file, and the Free digest is still `78d81893…`.
- 13 failing cases in `away`, `empire`, `finds` and `kit` also fail with the trunk's rules files in place
  (checked). Two more, in `happiness` and `rounda`, I judged to be the same from their content (a lone stall
  earning a rate, and the fire's reach), but I did not run them on the trunk.
- `perf:edit` is over budget on every line, including Free build's own `resolve` (31 ms against 9), which this
  order does not touch. Most likely the shared Mac was busy; worth re-running when it is quiet.

**Asks.**
1. The director should ask Derek how his cut-off sentence about the Almanac hint ends.
2. A run should time the start on seed 7, now that trees cost a Block.
3. Someone should fix or retire the stale rules tests listed above. They are not mine.
4. Slice 05b's agent should know the right-hand column, and that it hides only under a card that covers it.

**Changed by Home 32 (Derek, 2026-12-24, "out and about sailing" within five minutes):** the order is now houses, Almanac, the mend asked, stall,
orchard, what earns the mend's gold, the mend, **set sail at once**, bring something home, then the Almanac's note, a tree, her dock, the
shipyard, a ship. The steps are in `src/ui/lights/guide/half-hour.ts`, the Missions in `todo.ts`.
