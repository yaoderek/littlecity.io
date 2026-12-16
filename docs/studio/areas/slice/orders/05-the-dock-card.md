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
