# Fighting 14 The kraken      (core)
Branch: `studio/fighting/14-kraken`   Worktree: `prague/.context/wt-studio-fighting14`   From: lights/main (latest)   Port 5398.
Model: Opus 5.5. No hard turn cap: take what a high-quality result needs; commit as you go; if context runs low, write
the Result with what is done and left. Beside you: World 10 (`wt-studio-world10`, the outer sea's land and water colour),
Platform 19b (the dig), Platform 20 (red tests). Never touch their worktrees.

## Derek, 2026-12-16 (his words)
"After you get guns, sometimes there'll be sea monsters: 'Sea monster attack!' It's a little fight you have to do, where
an octopus comes out of the water, or a kraken, and you have to shoot it to kill it, and it'll go away. That would be a
fun little thing to add to the ocean exploration to make it a bit more fun." And for everything in exploration: "the
same progression mechanics we spent so long refining in the early game" (Missions, hints, the hand, unlocks, gold and
blocks), and "you should always be on edge, fighting and exploring … always having fun."

## What the player gets
1. **A kraken attack**, once she has a ship with guns, now and then out at sea away from home (never in the first sail
   out, never twice within a few minutes; your tuning): the water darkens and bubbles round her, a line "Kraken!", and
   four to six great tentacles rise round her ship (and the kraken's eye/head breaks the surface), swaying, one slamming
   down near her or wrapping her rail and shaking the ship (hits, as the guns' hits: her Hull upgrade matters).
2. **The fight is the game's own**: she aims and fires as in every sea fight (the click-aimed crosshair, her fleet fires
   with her). Each tentacle takes a few hits and sinks back with a splash; the last hits drive the head under; the water
   clears. Fleeing far enough also ends it. Beaten (her ship sunk), the rules of 12 apply.
3. **Rewards and progression**: it leaves floating wreckage/treasure to sail through (gold and Blocks, the pickup); the
   first kraken driven off is an unlock moment (your choice of reward that matters for the fleet, e.g. a new upgrade level
   or the pathfinder unlocked, told as "New: …"). A Mission row "Drive off the kraken" with its tuckable hint while it is
   up, the tutorial hand on the nearest tentacle the first time.
4. **Looks like it belongs**: the game's hand-drawn manner (ink outlines, flat warm colours, Sky's warmth), big and
   readable from the helm and the builder's view; animated (rise, sway, slam, sink); splashes and foam with the existing
   water effects. Judge by frames from the built game.

## Read first
`docs/studio/HOW-TO-WORK.md`, `STUDIO.md` §3, `docs/studio/FIRST-PRINCIPLES.md` (one blast, the pickup, plain mechanics),
the Results of Fighting 11 to 13 and Slice 04d; how a sea event comes (`src/life/lights/sea/met/squall/` as a pattern), the
fight and guns (`src/life/lights/fighting/`, `src/empire/lights/fighting/`), the Missions (`src/ui/lights/guide/todo.ts`).

## Hard requirements
Free build unchanged (`78d81893…`), `tools/free-graph.test.ts` passes. Every line in nine languages. Prepared scenes:
`ready=kraken` (her armed ship at sea, the kraken rising) and `ready=kraken-won` (the last tentacle going under, the
wreckage). Pictures from the built game at 1440 × 900 in `.context/fighting-14/`: the rise, mid-fight from the helm and
from above, a tentacle hit, the win; open each. Memory at ×2 no worse (`tools/page-memory.mjs`). Targeted tests; typecheck
via `tools/turn.sh heavy npm run -s typecheck`. Commit after each unit, no attribution. Write the Result: what it does,
tuning, scenes, pictures, what is not done, Asks.

## Result   (the builder fills this in, then stops)

Done on `studio/fighting/14-kraken` (e622fa5a rules, 61993aba drawing, 26442c39 tuning and the head scene, 5e3de8db
finish). Seen in the built game (vite build, preview on 5398, `tools/turn.sh gpu`), 1440 × 900 at 1x, seed 7.

**What it does** (`src/life/lights/fighting/kraken/`)
- **When.** It is a thing met at sea, so the deck deals it (`sea/met/deck`), like the squall. It comes only when all
  of these hold:
  - She sails a ship with a gun: the first boat's fitted long gun, any shipyard ship's guns, or a fitted weapon.
  - She has taken the helm twice or more, so never on her first sail out.
  - She is 45 or more columns from her home berth.
  - The last kraken ended 300 s of play ago or more.
  - She has 15 columns of her lamp's reach left, so she never fights in the heavy sea.
  - There is open water round her.
- **The rise.** "Kraken!" is the helm's caption. The water round her churns with bubbles, rings of foam and puffs of
  ink. Then four arms rise one after another in a ring 3.8 to 5.4 columns round her, tip first. There is one more arm
  for each ship of her fleet, six at most. They rise over her bow and her beams, not astern, where she looks from the
  helm. Its head lurks 7.5 columns off her bow, a big coral dome with frowning gold eyes just over the water, and it
  swims after her at 1.4 columns a second.
- **The fight is the game's own.** Each arm is a foe (`claimFoes`). Her click-aimed circle, her fleet, the fleet's
  red rings and any gun all work on it as on a ship.
  - **Arms.** Each takes 2 hits. A hit makes it flinch with a spray and a puff of ink, and no splinters (`flesh.ts`
    keeps the gun's and the fleet's splinters off flesh). Beaten, an arm curls tight and sinks in ink.
  - **Blows.** Every 7 s the arm nearest her rears over a spot for 1.6 s, with a red ring drawing tight on the water
    there. Then it slams down across the water with splashes. The spot is where she lay as it reared: if her ship's
    middle is within 1.1 of it, she takes a hit as from a ball. That goes through the duel's hull (`hurtShip`), so her
    Hull upgrades count, her sail tears, and at the last she sinks as in order 12.
  - **Warnings.** The first blow, and every other one after it, falls 2.6 short of her toward the arm and hurts
    nobody.
  - **Dodging.** A ship under way is out from under it. From rest, W takes her 1.1 columns in about 0.6 s. A hit on
    the rearing arm makes it drop the blow.
  - **Arms follow her.** An arm more than 11 columns from her dives and rises again round her, two at most at once,
    never more than 13 from the head. She cannot stand off, but she can outsail it: 26 columns from the head, it gives
    up ("The kraken sinks back into the deep") and leaves nothing.
  - **The head.** With every arm beaten its head rears out of the sea ("Its head is up: shoot it!") and is a foe that
    takes 2 hits. Driven under, it shuts its eyes: "The kraken is driven off".
- **Rewards.**
  - **The hoard.** It is wreckage where its head went down, picked up by sailing through it (the pickup): 3 pieces
    of 40 gold and 4 Blocks each, or 4 pieces of 50 gold and 6 Blocks the first time.
  - **The unlock, the first time:** "New: Kraken hide. +1 Hull for every ship that fought". Every ship of hers in
    the fight takes a free level of Hull, up to level 3, in Sea's `s.sea.up`. Slice 05b's upgrade sparkle plays on her.
- **The hand.** The first time, until her first hit, Free build's tutorial glove bounces over the foot of the arm
  nearest her with "Shoot its arms". The glove's drawing is copied from the guide's own glove on the page.
- **The Missions row.** "Drive off the kraken" is given through the logbook's hook (`addTodos`) while the kraken is
  up. See Not done.
- Every line is in nine languages (`kraken.lines.ts`).

**Scenes**
- `?empire=new&ready=kraken`: her first boat with its long gun, about 20 columns past home's lit water, at the helm.
  The kraken rises at once.
- `ready=kraken-head`: its arms are beaten and its head is rearing up.
- `ready=kraken-won`: its last moment. The last arm goes under, the head sinks with its eyes shut, the hoard floats,
  and "The kraken is driven off" is followed by "New: Kraken hide".

**Pictures** in `.context/fighting-14/`. I opened each one.
- `rise.png`: "Kraken!", an arm breaking the water tip first, and its eyes over the churn.
- `mid.png`: mid-fight from the helm. Four arms curl with rows of suckers, the head frowns behind them, and the hand
  says "Shoot its arms".
- `rear.png`: an arm about to strike, the red ring tight round her.
- `slam.png`: a warning blow across the water beside her.
- `above.png`: the fight from above, zoomed out with the wheel at the helm.
- `hit.png`: her ball striking an arm, with its spray.
- `head.png`: the head reared up on its body, "Its head is up: shoot it!".
- `won.png`: driven off, the head sinking with its eyes shut, the hoard and the last arm curling under.
- `won-hide.png`: the hoard before her bow and "New: Kraken hide. +1 Hull for every ship that fought".
- The scripts are `.context/fighting-14/shoot.mjs` with `fight3.mjs`, `pics.mjs`, `end.mjs` and `aim.mjs`. They aim
  by the mouse and fire with a click, as Derek plays.

**Checks**
- vitest 182 passed across 15 files: the kraken (11), the deck and the squall and the rest of `sea/met`,
  `app/ready/scene.test.ts`, `src/i18n`, wreckage, duel and `gun.test.ts`.
- `tools/free-graph.test.ts` passes.
- Typecheck and eslint on every touched file are clean.
- The Free digest is unchanged at `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.
- Memory at ×2 (`page-memory.mjs`, 40 s, same spot): `kraken` with it up and `kraken-won` with it gone both peak at a
  JS heap of 354 MB and 576 MB of graphics, with a live heap of 179 MB. Its cost is nothing measurable.
- I did not run `perf:edit`: nothing here runs on an edit.

**Files outside the folder** (all Fighting's)
- `duel.rules.ts`: `hurtShip(ctx, craft, n)`, the duel's own `hurt`.
- `wreckage.rules.ts`: `kraken` is in `NOT`, so beaten arms leave no plank wreckage; it leaves its hoard instead.
- `gun.show.ts` and `fleet.show.ts`: no splinters where `fleshAt` says so.

**Not done, and judgement calls**
- **The Missions row is not seen during the fight.** At the helm the Missions card and the guide's notes are put
  away (Platform 07, Slice 05b), and leaving the helm ends the kraken. The row is registered but not seen. The hint is
  the hand's own words, and it cannot be tucked away because there is no note at the helm. Show stops also list after
  every open story stop (`todo.ts` `storyOf`), so the row might not make the first three anyway.
- **Wrapping her rail and shaking the ship is not built.** Her hull has no shake hook. A blow's hit throws her
  splinters and tears her sail instead.
- **The unlock is a free Hull level, not the pathfinder.** The pathfinder is gated by Sea's yard tiers, and the Hull
  level was the reward I could give without editing Sea.
- **A lone first boat needs 10 hits at its 7 s hand reload,** so the fight lasts 70 to 90 s. With her fleet, or a
  galleon firing six balls a click, it is much shorter. Derek may want arms to take 1 hit for a lone first boat, or
  fewer arms.
- **The view.** Out past lit water the sea round her is the game's dusky dark-water look, so every picture has the
  purple ring. A lying arm's hump bends sharply and reads a little like a stick. Seen end-on, an arm looks straight;
  standing arms now curl to one side of her, which fixes most of it.
- **No sound.**

**Asks**
1. **Slice/Home (`todo.ts`):** let a show's row (`showStops`) lead the Missions while it holds, or show the Missions at
   the helm during a fight. Otherwise "Drive off the kraken" is never seen.
2. **Sea (`boat.system.ts`):** a hull jolt hook, so a blow (or a ball) can rock her ship, as Derek's "shaking the
   ship" asks.
3. **Sea:** the kraken writes a free Hull level into `s.sea.up`, the same shape as a dock purchase. Say if the reward
   should be the pathfinder unlocked instead; that needs Sea's yard gate.
4. **Director, for Derek:** is the lone first boat's 70 to 90 s fight the right length, and is every other blow a
   warning the right mercy?
