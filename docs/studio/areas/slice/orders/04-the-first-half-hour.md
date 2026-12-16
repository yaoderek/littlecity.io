# Slice 04 The first half hour, guided: from the wreck to a fleet at sea      (core)
Branch: `studio/slice/04-first-half-hour`   Worktree: `prague/.context/wt-studio-slice04`   From: lights/main (`b0815c1a` or later)
Model: Opus 5.5. Browser: yes, one, port 5391, only through `tools/turn.sh gpu`. About 150 turns, stop at 180.
A second order runs beside you: Slice 05, the dock card (`05-the-dock-card.md`). Read its "What the player
gets" so you know what a click on the dock opens; do not build any of it.

## What the player gets (Derek, 2026-12-15, his words in quotes)
The priority is "a really good early gameplay loop that gets you hooked … gets a fleet going on to the open ocean".
The loop is player → ship → exploring → building → combat. Every step is one plain action, and the game says the
next one and shows where: "you should really hold your hand."

From a new game (`?empire=new&seed=7`, and any seed), one step at a time in the logbook and on screen:
1. The storm and the wreck as today; the first house as today (trim anything between that does not lead to the ship).
2. **"Build a stall."** The Stall is in the build bar from the start (today it hides until you tap an orchard's
   apples, `src/empire/lights/home/offer.ts`: Derek never saw it).
3. Once it stands: **"Your stall has nothing to sell. Grow something for it."** Two ways, both shown: a wheat field
   and a bakery (bread) or an orchard (apples). The bar's buttons for them pulse and a pale ghost shows where each
   fits. Built, the stall sells, gold comes per second, the coin rises.
4. **"Mend your boat: 150 gold"** at the wreck (`BOAT_REPAIR`), as today but plain: pay, mended.
5. **"Build a dock for your boat."** The game literally shows how: the dock button pulses, a ghost of the dock's
   squares lies on the water at a spot off the shore that works, and placing it there (or anywhere valid) moors her
   boat at it by herself. **Dock pieces cost gold** (besides their blocks): they are "pretty valuable pieces".
6. **"Click your dock."** The click opens the dock card (Slice 05: her boat's upgrades and a Fleet tab). The step is
   done when she clicks the dock; it is yours to detect, the card is not.
7. **"Build a shipyard to build more ships."** Still the **four parts** (`src/empire/lights/sea/yard.ts`: slip,
   quay, timber shed, sail loft, touching). Guided one part at a time: the step names the part, its button
   pulses, its ghost lies where it fits beside the others. When the four stand, the yard goes up as today.
8. **"Click the shipyard and build a ship."** The yard's card as today (`src/ui/lights/shipyard.ts`).
9. **"Take the helm. Your fleet follows you."** Out to sea; the logbook then points at the nearest thing out there
   worth sailing to (a find or wreckage within sight of home).

Pace to aim for on seed 7 with a player who does each step at once: boat mended by about minute 4, the dock by 5,
the yard by about 12, the second ship launched by about 15, out at sea with two ships by about 18. Tune prices
(the stall's goods, dock gold, the yard, the first ship) to hit that; say the numbers in the Result.

### The start must have room
Today you can build only in the first fire's light: `FIRE_REACH` 10 round the fire, plus `SMALL_REACH` 5 round each
house (`src/empire/light.ts`). A four-part yard (a 2 × 6 slip out from the shore, a 2 × 4 quay along it, two 2 × 2
houses) plus a dock cannot fit. Derek: the home island **stays misty** beyond the start ("I just think you need a
little bit more space"). So: design the landing so the lit start holds the first houses, the stall and its field or
orchard, a dock **and** a whole four-part shipyard, with a straight sandy shore at sea level along open water deep
enough for the slip and its ship to leave. Grow the fire's reach for the new landing and shape the cove into a real
sheltered harbour (`src/world/big/empire-world.ts`, the landing shapes; a new landing number). The mist still covers
the rest of the island and the sea.

### The trees
Keep felling (you click a tree and watch it come down), but **no icon over every tree in her territory** ("super
annoying, literally not necessary"). The timber icon shows only on the tree under the pointer.

## Not your problem
- **Old Empire saves: none to keep** (Derek: "don't worry about old saves at all, no one's playing this"). Opening
  an old one must not throw; it may start fresh.
- Enemies, the campaign, the wonders: untouched.
- The dock card and ship upgrades: Slice 05.

## Read first
`docs/studio/HOW-TO-WORK.md`, `docs/studio/STUDIO.md` §0 and §3, `docs/studio/FIRST-PRINCIPLES.md` (the plain-first
rule). Then: `src/empire/lights/home/offer.ts`, `src/ui/lights/guide/steps.ts` (the logbook's steps today, about 35
of them before the yard), `src/empire/light.ts`, `src/world/big/empire-world.ts` (the landing), `src/empire/lights/sea/yard.ts`,
`src/empire/lights/sea/tuning.ts`, the ghost in `src/render/index.ts` (what pale outline a held piece already draws),
and whatever draws the timber icon (`grep -rn timber src/ui/lights src/life/lights/work`).

## Yours to touch
Everything above, plus `src/app/main.ts`, the home tuning and `src/empire/lights/tuning.ts` where needed (say what in
the Result). Not `src/ui/lights/shipyard.ts` or a new dock card (Slice 05's).

## Hard requirements
1. Free build unchanged: `node tools/digest.mjs | grep -v '^empire\.' | shasum` prints
   `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.
2. Every line the player reads through `t()` / `*.lines.ts` in nine languages, in the same change.
3. **Prepared scenes** that open already set up on each new step, so Derek can jump in: `ready=stall-empty`
   (a stall with nothing to sell), `ready=dock-guide` (boat mended, the dock ghost showing), `ready=yard-guide`
   (dock built, the shipyard's first part guided). And a fresh `?empire=new&seed=7` plays through to step 9.
4. Pictures from the built game of steps 3, 5, 7 and the fleet at sea, in `.context/slice-04/`; open each one before
   saying a step is in.
5. Targeted tests only; typecheck via `tools/turn.sh heavy npm run -s typecheck`. Fix or delete tests the cut steps
   leave meaningless, and say which.

## Result (write it at the end of this file)
What a new player now does minute by minute on seed 7 (the measured pace), the prices, the scenes, the pictures'
paths, what is not done, tests run, Asks.
