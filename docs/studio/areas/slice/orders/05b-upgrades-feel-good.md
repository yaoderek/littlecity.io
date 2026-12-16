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

### Result (builder, 2026-12-15, branch `studio/slice/05b-upgrades-feel`)

**1. An upgrade is a moment** (`src/life/lights/ships/dress.ts` `MOMENT`, `Dress.set/kick/sail/sailOut`; the card's part in
`src/ui/lights/dock.ts`, `dock.css`). Played on the ship where she lies, the camera never moves; started by the drawing
seeing her level rise, so a buy from either tab (and any future way) plays it.
- 0 s: the counts drop at once (as every spend); the new pip fills with its own bounce (0.6 s, overshoot); level 3
  bounces the row's three pips in a wave.
- 0 to 0.5 s, the build-up: three knocks of warm sawdust (the game's own landing-dust puffs) at the work, each
  flicking out a pale wood shaving; her hull settles a touch under the work.
- 0.5 s, the pop: the part arrives growing in with the game's `pop` overshoot over 0.42 s. A gun runs out from inboard
  to the rail as it grows, and the guns already there shuffle along to their new stations; a band squeezes on like a
  hoop; for sails, her canvas is let fall during the build-up, swells to its new size, holds about a second and is
  furled again. At the same moment a ring of sawdust is thrown out round the part, a few sparkles go up, and her hull
  is kicked: up past rest, rocking fore and aft, still again 1.15 s later.
- 0.45 s: the line floats up over her mast in the unlock's own words style (`.lc-unlock`, same keyframes): "Hope’s guns:
  1 more a side", "Gull’s hull: 4 more hits", "Hope’s sails: 12% faster". It is gone after about 3.6 s.
- Level 3 is bigger: a 0.8 s build-up, a larger kick, larger sawdust, the unlock's burst of stars in place of sparkles,
  and a second line, "Fully upgraded".
- The dock card now stands clear of the whole ship on Upgrades (beside her hull and mast, not only her dock square), so
  the moment is seen. At the usual zoom and closer, nothing covers her.

**2. How the upgrades look on the ship.** Guns are now small proper cannons in the town cannon's style: a dark iron
barrel with its breech ring, knob and muzzle swell, on a red carriage of planks with four little wheels, run out so
42% stands past her side. They are sized to the hull (0.62 of the half beam, capped by her length). On the little first
boat they are never more than two a side, and her third level is a bow gun over the stem instead. Bands: wider on the
small boat, with pale rivet lines, and they now wrap over the rail and down the inside. On a cog they read well. On the
first boat, from the builder's view, they read only as dark clamps on the rail (see Not done). Sails: furled, a larger
sail is now a fatter roll on a longer yard, so it reads at her pier. During its moment the sail is let fall to show it.

**3. At the helm no card stays open** (`src/app/main.ts`: `closeCards()`, also used by Escape's first press). In the
frame, while `atHelm()`, any visible `.lc-lights-card` closes every card (the interface's `closeAll`, the shipyard's,
the dock's). Taking a helm from anywhere closes them, and a card opened at the helm closes on the frame it shows. Seen
in the built game: card open on Fleet, E over a cog, at the helm, then `openFleet()` again leaves `cards: []`.
Consequence: a town's deals are no longer reachable from its card while at the helm. They are still reachable from
the builder's view.

**4. Hover any of her ships to take her helm** (`src/life/lights/fighting/fleet/pier-helm.ts`). Every ship of hers is
offered: the first boat, cogs, any kind, at a pier, lying off or following. Only the one at the helm and the voyage's
own craft are left out; the sea's wheel tag stands over that craft as before, and is folded in as one more hull.
The hull under the pointer wears an outline on the water (the helm ring's pencil, swelling once as it comes to a
ship) and the existing "Take the helm" pill, now showing its E key cap. A click on the pill, or E while she is hovered,
takes that ship's helm, and the others follow. Ships not hers offer nothing. The Fleet tab's buttons are unchanged.

**Scenes.** `?empire=new&ready=dock-card` (the Hope at her pier with 1,500 gold and 120 blocks: buy anything to see the
moment; guns ×3, then hull and sails, are all affordable). `?empire=new&ready=dock-fleet` (three cogs and the Hope:
upgrade the Gull, Escape, hover any ship, press E).

**Pictures** (built game, 1440 × 900, 1x, in `.context/slice-05b/` of this worktree; script `shoot.mjs`; contact
sheets crop the ship from the full frames):
- before and after: `first-before.png`, `first-after-guns1.png`, `first-after-guns2.png`, `first-after-guns3.png`
  (with the bow gun), `first-after-hull1..3.png`, `first-after-sails1.png`, `cog-before.png`, `cog-guns2.png`,
  `cog-after-guns3.png`, `cog-plain.png`;
- frames from the middle of each moment: `first-guns1-*.png`, `first-guns3-*.png` (level 3), `first-hull1-*.png`,
  `first-sails1-*.png`, `cog-guns3-*.png`;
- sheets: `crops-g1.png` (guns level 1, frame by frame), `crops-g3.png` (level 2 pop, level 3 with stars and both
  lines), `crops-hs.png` (hull, sails let fall and swelling), `crops-cog.png`, `crops-z0.png` (the usual zoom, the card
  clear of her), `cmp-hull.png`;
- the hovered cog with her outline and pill: `hover-cog.png` (left of `crops-hover.png`); the helm with no card:
  `helm-no-card.png`.

**Not done / judged.**
- No cheer from the dock: nobody stands on her pier to cheer, and making the town's walkers react belongs to the town
  chains. The floating line and the burst stand in for it.
- Bands on the little first boat still read weakly from the builder's view. Her outer side faces away, and the inside
  strap does not show; what reads is the dark clamp over each rail. On cogs they read well.
- When ships lie side by side, hovering takes the hull whose area is nearest the pointer (the existing `pointedAt`),
  so the pill can pick the neighbour. The outline on the water is a little generous on a cog.
- A ship far from the view (not drawn) plays her moment when she is next drawn close.
- While the first boat follows at sea, her sail is not let fall for a sails moment (only at her pier and as the craft).
- No sound (the Empire has no sound for this).
- `npm run perf:edit` reports every part over budget (town all 305 ms, chains all 262 ms; even the mist and resolve,
  which I did not touch) while another agent and my builds were running. This change touches none of the measured edit
  parts. Per frame it adds one `Dress` per drawn ship, whose idle cost is a level compare, and one
  `elementFromPoint` a frame in the builder's view.

**Tests run.** `src/life/lights/ships/dress.test.ts` (new, 4), `src/life/lights/fighting/fleet/pier-helm.test.ts`
(4, updated: every ship of hers is offered), `src/life/lights/ships/dock.test.ts`, `src/ui/lights/shipyard.test.ts`,
`src/i18n/content.test.ts`. Typecheck and eslint are clean on every changed file. Free digest is still `78d81893…`.

**Traps.**
- `empire.upgrade` reached through the shell's empire does not hand back the rules' `null`. The old card's
  `?? 'ship'` therefore returned early on every successful buy, and the frame's refill hid that. The card now counts a
  buy by the level rising.
- A stale `vite preview` would make `shoot.mjs` resolve on "Port in use". Check that the port is free first.

**Asks.**
1. Director: the town card's deals at the helm are now unreachable, because no card opens at a helm (Derek's note 2).
   If trading alongside at sea matters, it needs a helm act (E) instead of the card.
2. Town chains owner: a "cheer" hook (walkers near a point cheer for a second) would let the upgrade moment have its
   cheer from the dock.
3. Files outside the dock card that this order needed: `src/app/main.ts` (closeCards), `src/life/lights/sea/
   boat.system.ts` and `src/life/lights/ships/fleet.system.ts` (the kick, the sail, the dress always made),
   `src/life/lights/fighting/fleet/pier-helm.ts`.
