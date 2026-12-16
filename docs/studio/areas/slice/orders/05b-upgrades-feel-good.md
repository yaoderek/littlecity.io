# Slice 05b Upgrades feel good; cards close at the helm; any ship's helm on hover      (core)
Branch: `studio/slice/05b-upgrades-feel`   Worktree: `prague/.context/wt-studio-slice05b`   From: lights/main (`1c6275ee` or later)
Model: Opus 5.5. Browser: yes, one, port 5392, only through `tools/turn.sh gpu`. About 120 turns, stop at 150.
Platform 17 (speed) runs beside you in `wt-studio-platform17`; never touch it.

## Derek, 2026-12-15, after playing Slice 05 (`ready=dock-card`, `ready=dock-fleet`), his words
1. "Can you add an animation to upgrading? It's kind of unsatisfying right now … it's not really up to par with
   standard [the game's own moments: a house going up a level, the unlock moment] … the cannons don't look very good,
   but the card is okay."
2. "All the cards should close when I'm in commanding mode" (at the helm).
3. "For fleet control, it's better to not just have Take the helm on one, but whenever you hover over any ship, it
   should offer the option of taking the helm."

## What the player gets
1. **An upgrade is a moment.** Bought on the dock card, on the ship itself (the camera never moves by itself): a short
   build-up and a pop as the new part arrives (a puff of warm sawdust and sparkle, the part growing in with a little
   overshoot, the hull's bob kicked, a cheer from the dock), the coin and the block count dropping, the pip filling
   with its own small bounce, and a short line ("Gull's guns: 2 a side"). On par with the game's best moments: look
   at the Free build's unlock (`src/ui/unlock.ts`) and how a house rises and changes in the town, and match their
   quality and timing, not a new style. Level 3 of a row gets a bigger moment.
2. **The upgrades look good on the ship.** Redraw the guns (they read as dark lumps today): small proper cannons,
   barrel and carriage, warm bronze or dark iron with the game's ink, run out through the rail on both sides, sized to
   the hull (fewer and smaller on the little first boat, so it never looks crowded). Hull bands must read on the small
   boat too; the bigger sail must read at the dock. Check each at 1x from the builder's view and at the helm.
3. **At the helm no card stays open.** Taking the helm (from any card, the wheel pill, or the hover below) closes every
   open card (dock, shipyard, trader, town, any other `lc-lights-card`), and none opens while she is at the helm.
4. **Hover any of her ships to take her helm.** In the builder's view, hovering any ship of hers (the first boat, a
   cog, any kind; at a dock, lying off, following) outlines her and shows the "Take the helm" pill over her (the
   game's existing pill); click it (or E while hovered) to take that ship's helm. The others follow. Ships not hers
   offer nothing. The Fleet tab's buttons stay.

## Read first
`docs/studio/HOW-TO-WORK.md`, `docs/studio/STUDIO.md` §3; the Result of `05-the-dock-card.md` (what exists, files);
`src/ui/lights/dock.ts`, `src/life/lights/ships/dress.ts`, `src/life/lights/ships/dock.ts`, `src/ui/unlock.ts`, how the
existing "Take the helm" pill over the first boat is shown and clicked (`grep -rn "Take the helm" src/ui src/life`),
the hover outline of interactable things (`grep -rn outline src/ui/lights`).

## Hard requirements
1. Free build unchanged: `node tools/digest.mjs | grep -v '^empire\.' | shasum` prints
   `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.
2. Player text through `t()` / `*.lines.ts` in nine languages.
3. Pictures from the built game at 1440 × 900, 1x, in `.context/slice-05b/`: a ship before and after each upgrade,
   frames from the middle of the upgrade moment, a hovered cog with its pill, the helm with no card. Open each.
   A short screen recording (frames) of the moment is welcome.
4. Targeted tests only; typecheck via `tools/turn.sh heavy npm run -s typecheck`.

## Result (write it at the end of this file)
What each moment does and how long, the pictures' paths, the scenes to open, what is not done, tests run, Asks.
