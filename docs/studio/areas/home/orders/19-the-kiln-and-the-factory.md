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

## Result

Branch `yaoderek/empire-kiln-and-factory`, on `lights/main` at `dab1e124`.

**What changed**
- **The Brickworks** is one building of 1×2: a brick bottle furnace and its low firing shed, the fire's mouth between them, coal and
  bricks at the door, a stoker who shovels. No house, no yard. R turns it, and so does a Turn button (there for phones too).
  It costs **160 gold** and no Blocks. Level 2 brings more bricks and smoke, level 3 a tall second chimney, on the same two
  squares.
- **The Factory** is new on the Build bar, there once she has a working brickworks: 2×3, a brick hall with a saw-tooth roof of
  slate and glass, two tall chimneys, green doors, a loading bay with crates and a wagon. Its flywheels turn and a belt
  carries bricks. Its windows are lit at night. **1,500 gold.** Level 2 (1,500 gold and 40 Blocks) adds a third chimney and a hoist.
- Fire soots both and stops the work; a blast brings down their chimneys, roofs and walls.
- An Almanac entry with its picture for each, and the words in nine languages.
- Old brickworks in saves stand, work and pay as they did. A House, a Path and a Tower put together by hand still make an
  old-style one for Blocks, because that is how the saves hold them.

**Numbers**

| | Costs | Blocks a minute | |
|---|---|---|---|
| Brickworks | 160 gold | 1.5, 3, 6 by level (1 more by water) | pays for itself in 7.6 minutes at the market's 14 gold |
| Factory | 1,500 gold | 12, then 20 | two level 3 brickworks, then more than three; the third Factory makes 65% |

In the middle game's model the first Factory is bought between minutes 60 and 70.

**Sawpit and quarry** (not changed; `block-works-zoom.png`)
- **The sawpit does read as "a house leading to a weird thing":** a purple cottage with window boxes, and an open timber frame with
  a wind wheel run on to its end. It wants the same treatment: one open saw shed with its logs, no cottage.
- The quarry is better, since the rock and the crane say what it is, but it too begins with a cottage that adds nothing.

**Scenes** (`?empire=new&ready=…`): `brickworks`, `factory`, `block-works`. Add `&at=night` for the night.

**Pictures**: `.context/home-19/` on this Mac, not in the commit: each open, close and in the whole-town view; night; the four
ways round; the cards; the phone.

**Tests**: price, output, the levels, old saves, and the proof that nothing makes gold for free (the Factory and the market
in it) in both `works.test.ts`; the guide, pieces, words in nine languages, `free-graph`, the opening's `before.test.ts` and
the big world's `001-010`. Types and lint clean. Free's digest unchanged (`78d81893`). The whole suite was not run (the rule).

**Not done**
- **`perf:edit` fails here, and so does the base commit.** The Mac was busy with other sessions (load over 30). Run side by side at the
  same moment on `town`: 458 ms with this order, 418 without, median of 8 edits; that is within the spread (worst 791 and
  811). The budget is 52, so it needs a run on a quiet Mac or on the gate.
- Nobody has played it. The Factory's price and the minute it comes are from the model.
- The eight languages beside English are my own translations, not read by a native speaker.
- A fourth brickworks says "0.09 Blocks a minute" on the bar: the halving rule for each one after the first, as it was.

# Home 19b: the Sawpit and the Quarry the same way

The director, 2026-12-22, on the Result above: the sawpit's cottage would draw the same complaint, so both the same way. The Sawpit one
open saw shed, the saw and logs in plain view, the wind engine kept; the Quarry only its cutting gear and crane at the rock
face; both for gold, the Sawpit the cheapest; old ones in saves stand, work and pay.

## Result

**What changed**
- **The Sawpit** is one open shed of 1×2: the logs stacked with their round ends to the front, sawn planks beside them, and before
  the shed the pit, the long log on its trestles and the two sawyers at the saw. No cottage. R or the Turn button turns it. Level 2
  adds a loading crane with a log in its sling, level 3 the wind engine on the shed's roof. **100 gold**, no Blocks.
- **The Quarry** is 1×2: the rail and its sledge, the cut face, the shear-legs and the two quarrymen. No cottage. It turns to the rock
  by itself, so it has no Turn button. Its gantry and treadwheel crane come at levels 2 and 3 as before. **120 gold**, no Blocks.
- Where they go is as it was: a Sawpit by three trees, a Quarry at a rock face two levels high. One thing is easier: a Sawpit may
  stand by rock now ("Too close to the rock" is gone, in all nine languages). Once bought, each keeps working even if its trees
  are felled; only the extra Block for deep woods goes.
- The Almanac's two entries say how to buy and place them, with new pictures.
- A cut log's ends are pale wood, as they were meant to be: they were drawn facing inwards, on the old sawpit too.

| | Costs | Blocks a minute | Pays for itself |
|---|---|---|---|
| Sawpit | 100 gold | 1, 2, 4 by level (1 more in deep woods) | 7.1 minutes |
| Quarry | 120 gold | 1, 2, 4 by level (1 more under a high face) | 8.6 minutes |
| Brickworks | 160 gold | 1.5, 3, 6 by level (1 more by water) | 7.6 minutes |

**Scenes** (`?empire=new&ready=…`): `sawpit`, `quarry` (three levels of each, and gold for one more), `block-works`. `&at=night` for night.

**Pictures**: `.context/home-19/` on this Mac, not in the commit: `sawpit-*`, `quarry-*` (three levels, night, the ghost, laid, a phone),
`block-works-b-zoom`, `block-works-town`.

**Tests**: prices and pay-back, the no-free-gold proof, the middle game's model, a cottage sawpit and quarry of an older save (they keep
their level and pay), a Quarry's turning to its rock, both scenes, the guide, the words in nine languages, `free-graph`, the opening's
`before.test.ts`, the big world's `001-010`. Types and lint clean, Free's digest unchanged (`78d81893`). In the page, on a desktop and
on a phone, each was laid for its gold and no Blocks. The whole suite was not run (the rule).

**Not done**
- `perf:edit` was not run for 19b: the Mac was swapping, and it was far over its budget on the base commit too. It wants a quiet Mac.
- Nobody has played it. The eight translations are mine, not read by a native speaker.
