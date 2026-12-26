# World 19: mountains of this game

Derek, 2026-12-25: "the other thing that's kind of weird is like the ridged mountains. It's a little bit weird how, like, they're like completely angular and they're not really square and textured. And so, like, although they look good from the map, I don't know how I feel. Because, like, can you even build on them? Like, it's just kind of a weird setup right now. I'm not, like, sure how I feel about them"

Before (2026-12-23) he asked for "sharp mountain ridges instead of stepped domes". World 17 gave the land its ridges (good: keep the skyline and the map's look); World 17b then drew steep rock as one slanted sheet (`src/gen/terrain/crag.ts`, `src/terrain/steep.ts`). Look at `pictures/17-after-helm-ridges.png` (a cut cake), `17b-after-helm.png`, `17b-after-houses-in-the-rock.png` (houses poking out of
brown paper): neither is it.

## What the player gets

Mountains made of the game's own stuff, as its best cliffs and houses are: **square-cut rock with ledges**.
- **Tall faces, not layers.** Where the land steps up two levels or more, one tall face of rock, broken into upright square columns and buttresses of different widths and heights, a few jutting or missing, with cracks, courses, darker foot and lighter lip, moss and hanging green, ink where the shape turns. Never a line at every level.
- **Every flat place is a ledge that says "build here":** grass, heather or snow on top with a lip, a pine, a boulder, a goat path. If it looks flat she can build on it; if it looks like a face she cannot. A house on a ledge sits as it does on any ground. Pointing at rock with a house in hand shows the ledge it would stand on.
- **A sharp skyline:** the crest in upright teeth and square pinnacles, so far off it is still a jagged range; snow on the tops and ledges, bare faces.
- Colour: warmer and cooler stone by region, as the regions' own; not one brown.
From the map as now. Near and far the same shapes: nothing pops as she sails or flies in.

## Limits

Levels, what can be built, where ships and shots stop, and every save stay as they are: only the drawing changes, so every Empire gets it. (If a new world would be much better with wider ledges in the land itself, say so with a picture; do not do it yet.) Free game unchanged, its digest too. No dearer to draw or to make than 17b's rock: show the numbers.
Placing or digging in it costs no more than on grass.

**First, within the first stretch of work: one range only, pictures at full size from the same three places as 17b's (helm, houses in the rock, town view), and the scene `ridges` working. Send that and go on; I show it to Derek before the rest is polished.**

## Result

**The first range** (2026-12-25, `yaoderek/world-19-mountains`). Drawn everywhere on the Empire's chart, looked at in the Hanging Crags only.

**How.** `src/gen/terrain/crag.ts`: the steep columns are gathered into square blocks, one to four columns a side, each with one top; ledges
lie every third or fourth level, by region; between two blocks stands one face. Pillars jut from tall faces, spires stand on crests, pines on ledges.
The stone, its lip of grass or snow and its moss are the shader's (`surface.ts` `cragLook`).
- **A block may be drawn up to two levels off a column's own**, since the land climbs about a level a column. What she builds or digs sets its
  block's level, and nothing beside it is drawn walling it in.
- **Pointing** meets the rock as it is drawn (`src/ui/pick.ts`), and a house in hand shows whole, on its ledge.

**Numbers** (corners drawn; one Mac, best of three for far, two for near)
| | 17b | 19 |
|---|---|---|
| far, whole chart, new land | 1169k | 1165k |
| far, whole chart, old land | 1317k | 1175k |
| near, the Crags, new land | 2487k | 2097k |
| near, the Crags, old land | 2825k | 2502k |

**Pictures** (`pictures/`): `19-first-helm`, `19-first-town-view`, `19-first-houses-in-the-rock`. Pointing with a house in hand: not yet seen in a picture.
