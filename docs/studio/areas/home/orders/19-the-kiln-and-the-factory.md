# Home 19 The brickworks is a furnace, and a Factory to buy      (core)
Rules: `docs/studio/WAVE-2026-12-22.md`. Port 5427.

## Derek, 2026-12-22
"I don't like the look of the block builder that costs 2 blocks. Should cost gold and look more like a factory rather than
a house leading to a weird thing. It's just not right. I like the furnace, it should just be a 1x2 or something, not long.
Also add factory as a separate buyable."

## 1. The brickworks
- **1×2 squares, one building.** The bottle furnace he likes on one square; joined to it on the other, a low brick firing
  shed under one roof with the fire mouth between them, coal and finished bricks stacked against it. No house, no yard of
  path, no drying rows trailing off. It reads as "a furnace that makes bricks" from the whole-town view.
- It turns (R) before it is placed, like the other pieces. **It costs gold, not Blocks.** Pick the price so it pays for
  itself in Blocks (at the market's price) in about 8 minutes, and a player can afford it soon after the first shop.
- Its levels stay, inside the same 1×2: more smoke and stacked bricks, then a second, taller chimney.
- Today it is a House, a Path and a Tower read by `R-K05` (`src/rules/roles/work-yard.lib.ts`, `src/parts/lights/brick-yard.ts`,
  `src/ui/lights/works/stamp.ts`). **Old brickworks in saved games keep standing, working and paying.**

## 2. The Factory
- A new item on the Build bar, for gold, dear (about 1,200 to 1,800; tune it). About 2×3: a brick hall with a saw-tooth
  glass roof, two tall smoking chimneys, big doors, a loading bay with crates and a cart, lit windows at night, something
  that visibly moves (a flywheel or a belt of bricks). The town's landmark of industry, not a big house.
- **It makes Blocks in bulk:** clearly more than a level 3 brickworks, for the space and for the gold, with two levels of its
  own that you can see. The card says what it makes a minute, like the others. It shows on the bar once she has a working
  brickworks. The third-copy rule applies to it. Keep `works.test.ts`' no-free-gold proof true with it (market included).
- Almanac entry and its line in Missions' style only if one is needed; few words.

Look at the sawpit and quarry beside them: if either also reads as "a house leading to a weird thing", say so with a
picture in your report; do not change them.

## Scenes and tests
`ready=brickworks` (three levels side by side, and one to place), `ready=factory` (affordable, one built at each level).
Update `block-works`. Test price, output, old saves, the proof above, and both on a phone. Picture day, night and the
whole-town view next to Free's own buildings.
