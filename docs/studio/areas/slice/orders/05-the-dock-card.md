# Slice 05 The dock card: her ships' upgrades and her fleet      (core)
Branch: `studio/slice/05-dock-card`   Worktree: `prague/.context/wt-studio-slice05`   From: lights/main (`b0815c1a` or later)
Model: Opus 5.5. Browser: yes, one, port 5392, only through `tools/turn.sh gpu`. About 150 turns, stop at 180.
A second order runs beside you: Slice 04, the guided first half hour (`04-the-first-half-hour.md`). It leads the
player to "Click your dock" and detects that click itself; what the click opens is yours.

## What the player gets (Derek, 2026-12-15, his words in quotes)
"You click on the dock … to do your boat upgrades and then you can click it and you'll see like okay I can upgrade
my hull … and you can have like a tab for fleet: okay, here's the ships in your fleet." Currency stays **gold and
blocks**: "gold and blocks are used to pay for upgrades, and it'll require both." No other materials.

**A click on a dock where her ship lies** (her boat's pier, any dock she has built that a ship of hers is moored
at, or the shipyard's quay) opens the **dock card**, in the existing cards' manner and sizes (the shipyard's card,
`src/ui/lights/shipyard.ts`, is the model: same frame, fonts, buttons, never bigger). Two tabs:

- **Upgrades** (for the ship at this dock, or the one picked in Fleet). Her hull drawn and her name, then three
  rows, each with three levels shown as pips and one button with its price in gold **and** blocks:
  - **Hull**: more hits before she sinks.
  - **Guns**: one more gun a side per level (she fires more balls a broadside).
  - **Sails**: faster at the helm and following.
  Short of either: the price shakes (as the yard's does). Bought: the coin and the block count drop with their
  animation, the pip fills, and **the change shows on the ship**: guns appear on her deck, her sails grow, iron
  bands on her hull. Plain numbers you choose; aim: her first upgrade affordable a minute or two after the dock is
  built on Slice 04's pace (mend ~4 min, dock ~5), level 3 of everything a goal of the first hour. Say them.
- **Fleet**: every ship of hers, one row each: hull drawn, name, kind, the three upgrades as pips, where she is
  ("At the dock", "Following you", "On a route", "Sunk"), and two buttons: **Take the helm** and **Upgrade** (opens
  the Upgrades tab on her). A sunk ship is gone from the list (sunk is gone for good, as decided 2026-12-14).

**Take the helm of any ship, and the others follow.** Whichever she takes, every other ship of hers that is not on
a trade route sails after her in a loose line and fires at what she fires at (the board's decision of 2026-12-14:
no fleet orders; the fleet follows her helm and fires by itself). Check what exists today (`src/life/lights/ships/
fleet.system.ts`, `src/life/lights/fighting/fleet/`) and make it so for every kind, the mended first boat included.

The shipyard's card stays where ships are built; give it a small "Your fleet" link that opens the dock card's Fleet
tab.

## Rules
Upgrades are the rules' (`src/empire/lights/sea/`, pure, saved with each ship by id; a missing field reads as level
0). Hits, guns a side and speed read the levels where the fight and the helm read them today. Sunk, her upgrades go
with her. **Old Empire saves: none to keep** (Derek); an old one must open without throwing.

## Read first
`docs/studio/HOW-TO-WORK.md`, `docs/studio/STUDIO.md` §0 and §3, `docs/studio/FIRST-PRINCIPLES.md`. Then
`src/ui/lights/shipyard.ts` and its css, `src/empire/lights/sea/tuning.ts` (`SHIPS`, `CRAFT`), the ship state in
`src/empire/lights/sea/state.ts`, `src/life/lights/ships/` (show, director, fleet.system), the fight's guns and hits
(`src/life/lights/fighting/`, `src/empire/lights/fighting/`), how a click on a structure opens a card today
(`src/ui/lights/`, the yard's card).

## Yours to touch
The above, a new `src/ui/lights/dock.ts` (+ css, lines), `src/app/main.ts` to hand the card its source, the sea
tuning. Not `src/ui/lights/guide/steps.ts` or the landing (Slice 04's).

## Hard requirements
1. Free build unchanged: `node tools/digest.mjs | grep -v '^empire\.' | shasum` prints
   `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.
2. Every line through `t()` / `*.lines.ts` in nine languages in the same change.
3. **Prepared scenes**: `ready=dock-card` (her mended boat at a dock, gold and blocks enough for a few upgrades, the
   card open on Upgrades) and `ready=fleet` (three ships of hers, one upgraded, at the dock; the card on Fleet).
4. Pictures from the built game at 1440 × 900, 1x: both tabs, a ship before and after each upgrade, the fleet
   following her at the helm; in `.context/slice-05/`. Open each one; check nothing overlaps at 1x.
5. Targeted tests only (the upgrade rules, the card's lines); typecheck via `tools/turn.sh heavy npm run -s typecheck`.

## Result (write it at the end of this file)
What the card does, the prices and effects, the scenes, the pictures' paths, what is not done, tests run, Asks.

### Result (builder, 2026-12-15, branch `studio/slice/05-dock-card`)

**What the card does.** A click on a dock square within 3.2 columns of a ship of hers lying at a dock (her boat's
pier, a pier she built, the yard's quay) opens the dock card on that ship, standing beside the dock. Same frame,
fonts and buttons as the shipyard's card (`src/ui/lights/dock.ts`, `dock.css`, `dock.lines.ts`). Two tabs in its
title:
- **Upgrades**: her hull drawn, her name (the first boat is the *Hope*; a yard ship a sea bird by her id: Gull,
  Tern, Heron…), her kind; three rows Hull / Guns / Sails, each three pips, a short line of what a level does, and
  one button with the next price as coin + number and blocks + number. Short of gold: the gold part shakes, the gold
  count shakes, "Not enough gold". Short of blocks: the blocks part shakes, the Blocks count shakes, "Not enough
  blocks". At level 3: "Full". Bought: pip fills, counts drop at once (the counts' own manner for a spend).
- **Fleet**: one line "Take any ship's helm: the others follow you and fire with you.", then a row a ship: hull,
  name, where she is (At the helm / Following you / On a route / At the dock / Waiting at sea), kind, three pip rows,
  **Take the helm** and **Upgrade** (Upgrades tab on her). Sunk ships are gone from the list.
- The shipyard's card has a small "Your fleet" link at its foot that opens the dock card on Fleet.

**Prices and effects** (`src/empire/lights/sea/upgrades.ts`, same for every ship): level 1 = 100 gold + 6 blocks,
level 2 = 250 + 15, level 3 = 600 + 30; one row to 3 is 950 gold + 51 blocks, all nine 2,850 gold + 153 blocks.
Level 1 is about 1.5 min of 1.3–1.7 g/s after the dock, level 3 of everything a first-hour goal.
- Hull: +2 hits before she sinks per level (the duel's hull, `ofHull`).
- Guns: +1 gun a side per level, at the helm (`gun.rules.ts` `longOf`) and in the fleet (`fleet.rules.ts` `gunsOf`);
  a skiff with guns gets the long gun.
- Sails: +12% pace per level, at the helm and following (the duel's `craftPace`, which both read).
Saved per ship in `s.sea.up` (`'first'` or the ship id); missing reads as 0; junk is clamped; sunk (duel `sink`,
`loseShips`) drops them. Empire API: `upgrades(ship)`, `upgrade(ship, what)` (optional on the interface).

**On the ship** (`src/life/lights/ships/dress.ts`): an iron band around the hull per hull level, a small dark gun
over each rail per guns level, and the sail and its yard larger (+11% a level). Drawn on yard ships
(`fleet.system.ts`) and on the first boat (`sea/boat.system.ts`).

**The fleet follows any helm.** Already true in the rules for every kind; but while she sailed another ship, the
first boat was hidden in the drawing. Now `boat.system.ts` draws her where the fleet has her (following, sail set
with her way, lantern, pennant, upgrades). Seen in `following-1.png` / `following-2.png`: at the helm of the Gull,
the Hope and two cogs following.

**Scenes.** `?empire=new&ready=dock-card` (chapter 3, mended boat at her pier of three Docks, 1,500 gold, 120
blocks, card open on Upgrades for the Hope). `?empire=new&ready=dock-fleet` (the order's `ready=fleet`: that name
belongs to the battle scene in `lights-ready.ts`; chapter 6, first boat + three cogs at the quay, the Gull at level
1 in all three, card open on Fleet). Both are tested as the shell opens them (`src/life/lights/ships/dock.test.ts`).

**Pictures** (built game, 1440 × 900, 1x, in `.context/slice-05/` of this worktree): `upgrades-tab.png`,
`upgrades-bought.png`, `click-opens-card.png` (a real click on her pier), `fleet-tab.png`,
`yard-card-fleet-link.png`, `boat-before.png`, `boat-after-hull.png`, `boat-after-guns.png`,
`boat-after-sails.png`, `cog-upgraded-beside-plain.png`, `following-1.png`, `following-2.png`. Nothing overlaps at
1x; the card stands clear of the "Take the helm" tag. The script is `.context/slice-05/shoot.mjs`.

**Not done / judged.** The bands read well on a cog and only modestly on the small first boat. Sails show best under
way; furled at the dock only the yard is longer. Three guns a side look heavy on the little boat (on purpose
plain). The card's ship picture does not show her upgrades. No coin or sound on a buy (a spend shows at once, as
everywhere).

**Tests run.** `src/empire/lights/sea/upgrades.test.ts` (10), `src/life/lights/ships/dock.test.ts` (4, both
scenes), duel, fleet, gun, `src/app/ready/scene.test.ts`, `src/i18n/content.test.ts`,
`src/ui/lights/shipyard.test.ts`. Typecheck and lint clean on every changed file. Free digest `78d81893…`
unchanged.

**Traps.** The dock card carries `lc-yard-card` for its styles, so the shipyard card's "one card at a time" check
does not close it; main.ts closes the shipyard card when the dock card opens. `firstHelm` asks the helm job for
the first boat with `askHelm(v, true as unknown as number)` (the job's `takeHerHelm` takes `true`).

**Asks.**
1. Slice 04 / director: the dock click is `ShipsHost.openDock` → `dockUi.openShip`; it tracks
   `empire_dock_card` and the card is `[data-ui=dock-card]` (open: `__lc.ships.dock.open`). Slice 04's "Click your
   dock" step can listen for that.
2. `ready=fleet` is taken by the battle scene; to rename, `lights-ready.ts` / `ready/battle.ts` (not mine).
3. `src/empire/jobs/helm.ts` `askHelm` could take `number | true` so the first boat can be asked for without the cast.
4. Files outside the listed ones that the order needed: `src/life/lights/sea/boat.system.ts` (the first boat's
   upgrades and following), `src/empire/lights-api.ts` (the two optional methods),
   `src/empire/lights/fighting/rules.ts` (`loseShips` drops upgrades).
