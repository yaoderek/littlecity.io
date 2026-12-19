# Sea 34 The start view closer; the shipyard and buying ships made plain      (core)
Branch: your Conductor workspace's branch, reset to lights/main first.   Port 5420.
Model: Opus 5.5. No turn cap; the highest quality bar. Commit after each unit, no attribution lines.

## Derek, 2026-12-19 (his words)
"The default zoom when you start the game is a little bit too zoomed out. It should be a little bit closer because it's
like unclear where to build the house. It's kind of blocked sometimes." And: "restructure the boat buying menus and like
the clicking on shipyard mechanic to be more intuitive and just better."

## 0. The start view (do this first, small)
`?empire=new&seed=7`, 25 s in, at 1440×900 ×1: the first house's pale square sits low on the screen, small, just above the
"Place a house by the fire." card and the tray, partly hidden behind them (`.context/director/start83.png` in the
director's worktree, `prague/.context/wt-lights`). The camera comes from `homeCamera()` in `src/app/main.ts` (the
landfall branch, `zoom: 2.7`), possibly changed later by the intro (Home 16) or the guide; find where the view really
settles. Make it about 1.4× closer, centred so the fire, the wreck and the pale square all sit in the middle third of the
screen with the square clearly above the hint card and tray. No card may ever cover a pale square the guide points at:
if the hint card would, it moves. Check at 1440×900, 1280×720 and a phone held upright. Keep the move gentle: no snap
(Derek hates snapping).

## 1. First, see what a player sees (pictures, no code)
Play the shipyard path at full size (`ready=harbour-full`, `ready=ship-shop`, and from a yard of four Docks): hover and
click the yard with and without a building piece chosen in the tray; open its card; build a skiff; grow the yard; open a
ship's card (hover, left-click, right-click); buy and fit a piece in the Shop. Picture every step into
`.context/sea-34/before/` and open them. Write in the Result the list of everything confusing, slow or hidden (for
example: a click on the yard that places a block instead of opening it; right-click as the only way to a ship's card;
a long tier ladder; the card closing after Build; what a locked ship needs being unclear).

## 2. The design (the director's; build it, keep Sea 29's ship card and the rule that the shipyard only builds)
**Clicking the shipyard.** In the builder's view, hovering any part of the yard (the slip's Docks, the small house,
the quay, the tall house, the hull on the slip) outlines the whole yard and shows the hand and a small "Shipyard" tag.
One left click opens its card, even while a building piece is chosen in the tray. The exception is a click on a pale
square of the yard's next part, which builds that part. Pieces placed next to the yard still go down as before. The card
stands beside the yard and never covers it. Esc closes it.

**The shipyard's card, top to bottom** (same frame, fonts and sizes as the existing cards in `src/ui/lights`; never
bigger):
- **Title:** "Shipyard · level 2 of 5" and ✕.
- **The slip, always shown first:**
  - idle: "The slip is free";
  - building: the ship's picture, her name, a progress bar and the seconds left (the yard shows keel, ribs, planks, mast
    as now);
  - launched: "Gull is launched", with "Take the helm" and "Her card".
  The card stays open after Build, so the player watches the bar fill.
- **Ships, one grid of picture tiles** (two or three a row): a big hull picture, her name, a two- or three-word role
  ("Fast scout", "Trader", "Warship"), Speed / Guns / Sight as three small bars, and one price button.
  - What the yard can build comes first, in full colour.
  - What it cannot build yet follows: faded, with a lock, the one thing it needs in plain words ("Needs a small house at
    the yard") and "Show me".
  - Short of gold: the price shakes and says how much more ("62 more gold").
- **Grow your shipyard:** one strip at the foot with only the next step, what it opens and "Show me". The five-rung ladder
  goes: what each level opens is already said on the locked tiles.
- **Your fleet (3):** a button at the foot that opens Sea 29's ship card on its Fleet tab.

**Ships.** Right-click must not be the only way to a ship's card: her hover card's "Her card" button works with a left
click, and Fleet rows open it. Keep left-click on a ship = take the helm (Sea 27). The Shop tab stays on the ship's card,
and the shipyard's foot also has "Shop" (her card's Shop tab on the newest ship).

## Hard requirements
- Every new line goes through `t()` with all nine languages in the same change. Saves keep working (never lose towns).
- The Free build is unchanged: `node tools/digest.mjs | grep -v '^empire\.' | shasum` stays `78d81893…`.
- Targeted tests only (the shipyard, dock, guide and half-hour tests, plus new ones for the click rule and the card's
  rows); typecheck through `tools/turn.sh heavy npm run -s typecheck`. Browser only through `tools/turn.sh gpu`.
- Before/after pictures of every step from §1 go into `.context/sea-34/after/`. Open them at full size beside the other
  cards and check overlaps at 1x (Derek: "Match existing UI").
- Scenes: `ready=shipyard` (a yard of four Docks, gold for a skiff, nothing else open) and `ready=shipyard-built` (the
  yard at level 3 with two ships).
- Write the Result: the confusions found, what changed for each, the pictures, the tests run.
