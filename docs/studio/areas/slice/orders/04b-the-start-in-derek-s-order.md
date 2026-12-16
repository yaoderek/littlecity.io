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
