# 22 the yard            (core, by eye)
Model: Opus   Branch: studio/sea/22-the-yard   From: lights/main at de6aeb98 or later
Worktree: prague/.context/wt-studio-sea22. Browser: yes, port 5382. About 130 turns: stop at 150 at a clean commit.

## Why
Derek, 2026-12-15: "make the building your combat ships experience better or building your exploration ships
better". He likes exploring and the cannon fights. Today the yard is a text list: a name, a price, a line and a Build
button. The player can't see what she is choosing between, and nothing marks the moment a ship is done.

## What the player gets (the design is decided; the details are the builder's)
1. **Two clear choices.** The yard's card has two rows: Explore and Fight.
   - Explore: skiff, then the new **pathfinder**.
   - Fight: longship-class or cog as they are now, galleon, then the new **frigate**.
   - Each ship shows a small drawing of her real hull, her price, and three plain bars: Speed, Guns, Sight (her
     lamp's reach). The difference shows at a glance. Pencilled with what she lacks if the slip can't take her yet,
     as now.
   - Match the existing card sizes (the welcome or trader card); never scale up.
2. **The pathfinder** (world/CARDS.md S-pathfinder): top 2.8, turn 46, lamp 220, 2 guns, 1,800 gold, 45 s, slip 6.
   A long, light hull with a tall single mast and a lantern at the bow, unlike the cog or galleon at a glance. Her
   lamp lights the sea round her wider: exploring further is the point.
3. **The frigate** (world/CARDS.md F-frigate): top 2.4, turn 40, lamp 100, 8 guns, 2,400 gold, 60 s, slip 8. A low,
   dark, broad hull with two gun decks showing. She handles better than the galleon in a fight: turns faster, fires
   sooner. A sim test shows a frigate beats a galleon one on one most of the time.
4. **The build you can watch.** On the slip she goes through keel, ribs, planks and mast. The yard's card shows the
   time left as words ("ribs going up · 20 s"), not a bar. A dust or wood-chip puff shows at each stage, Sky-warm.
5. **The launch.** When she is done, she slides down the slip and splashes. Her name shows on a cream plate (her
   name from a short list per kind through t()), and the coin and cheer sound if one exists. One said-line at the
   bottom gives her name and "Take her helm?", with E or a click to take it. The camera never moves by itself.
6. **Taking her helm.** From a ship's card, or E beside her at the pier, she can take the helm of any idle ship of
   hers. Her old ship goes to its berth or follows in the fleet as now. If this exists for some kinds already (the
   skiff's "Take the helm"), make it work for every kind.
7. **Scenes:** `ready=yard` (the yard's card open, the gold to buy any one), `ready=yard-launch` (a pathfinder 5 s
   from launching), `ready=pathfinder` (at her helm in the open sea) and `ready=frigate-duel` (a frigate against a
   galleon-class foe).

## Done when
- Lines: every new word goes through t() or *.lines.ts in all nine languages, in the same commit: names, bars,
  stages, the said-line and the guide entries for both ships (src/guide/entries.ts, as the others do).
- Save: old saves load with their ships and slips unchanged; new kinds need no migration. Free digest stays
  78d81893f0ac28b8e2fbbaa8dc179c134e945fb1 before and after.
- Pictures at 1440 × 900 in `.context/sea-22/`, each opened and looked at: yard-card.png, launch.png,
  pathfinder-helm.png, frigate-duel.png, and the two hulls side by side with the cog and galleon (hulls.png).
  Overlaps checked at 1x.
- Tests: shipyard.test, src/life/ships, the fighting sim for the frigate, guide.test, eslint and typecheck.
- Speed: no new cost while sailing. Measured with `tools/empire-speed.mjs --scenes open-sea` before and after.

## Yours to touch
`src/ui/lights/shipyard.ts` and `.css`, the ships' rules and tuning (`SHIPS`, `LAMP`, `CRAFT`, the guns'),
`src/life/lights/ships/**`, `src/life/ships/**` and `src/parts/actors/ships/**` (the hulls), `src/style/shipyard.ts`,
`src/guide/entries.ts`, the ships' lines, new scenes. Small changes to `src/app/main.ts` only.

Stay off (parallel work): World 07 owns `src/world/big/places.ts`, `regions/**`, `src/life/lights/places/**` and
`src/empire/lights/places/**`. A Platform order may touch `src/app/lights-ready.ts` and `src/resolve/**`.

## Read
`docs/studio/STUDIO.md` §3, `docs/studio/HOW-TO-WORK.md`, `src/ui/lights/shipyard.ts` and `.css`, `SHIPS` in
`src/empire/lights/tuning.ts`, `src/life/ships/**` (how the yard draws a ship on the slip), `src/style/shipyard.ts`,
the "Asks to other areas" part of `docs/studio/areas/world/CARDS.md` (S-pathfinder, F-frigate).

## Result   (the builder fills this in, then stops)
