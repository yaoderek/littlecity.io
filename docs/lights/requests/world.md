# World (branch `lights/0-world-fix`): the shape of the world at the landing

## Running note

**Done** (art-0 fixes 1 and 8, the Engine owner's side)
- `src/world/big/empire-world.ts`. Margins, in columns from every edge of the 256 map:
  `MARGIN_HOME` 48 for everything of the first two bands (the home landmass, the wilds, their islets and
  finds; land is stamped 50 in so a wreck beside it is 48 in too), `MARGIN_CAPITAL` 40 for the capital,
  `MARGIN_LAND` 12 for any land at all. Open sea runs to every edge.
- The home landmass: an island drawn 62 to 72 columns across (its longer side; 63 to 71 seen on 20
  seeds), drawn smoothly when enlarged (no 2-column steps in the coast; rivers stay rivers), one piece
  only. A cove is cut into its outer shore (toward the near corner, or up to 1 radian either side,
  whichever needs the shallowest cove), 5 wide at the mouth, 3 at its round head, 8 to 24 deep: as deep
  as it takes for the fire at its head to be within 47 of every column of the land. The fire stands on
  grass beside the cove's head; the stream (river water) runs on inland from the head, 6 to 18 long,
  never through to the far shore. Woods: a dense stand at the good timber, a wooded shore, an inland and
  a far clump, four trees at the clearing's edge to cut (about 55 to 62 trees).
- Finds for the first hour, in `plan.landing.finds` and the home landmass's `holds`: `good-timber`
  (16 to 26 columns from the fire, nine trees round it) and `ruined-hut` (24 to 37, at least 14 from
  the timber). Placeholders: a kind and a column.
- The next thing to reach: an island of the wilds just past the home landmass, toward the capital,
  4 to 12 columns of water away (in `plan.near` with the landing), so a house on the far shore
  (light 5) sees it in pencil (land sight 8).
- Bands: a share is now measured from the home landmass's shore (its middle's distance less its own
  radius, `sqrt(area/π)`) to the capital's middle, so the bands keep their proportions of the sea that
  is left; band positions are aimed up to 0.45 rad past square on either side (the margins refuse what
  comes too near an edge).
- Land is kept 4 columns of water from other land column by column (not by boxes).

**Numbers, checked together**
- `FIRE_REACH` 10 (was 16; `src/empire/light.ts`, the constant and its comment only). Lights 249 to 274
  columns of the home landmass (the clearing: room for about ten houses and their gardens), 7 to 13% of
  it; the cove's head is lit.
- `TETHER` 45 + `SMALL_REACH` 5 = 50: every column of the home landmass is within 47 of the fire, so a
  town tethered to the fire alone can grow across the whole landmass; the chapter 3 Lighthouse (22) is
  for the sea beyond. `SHAPED_FOR` in the world repeats 10 / 45 / 5 (the world may not import
  `src/empire`); its test holds them equal to the light's.
- Fire to the nearest edge: 61 to 79 columns. Home landmass box from 50 in.
- The first ten houses (each where it opens the most land, within 45 of the fire), land columns newly
  cleared per house: seed 3: 45 49 48 49 49 49 49 47 47 47 (479); seed 7: 45 49 49 49 48 49 47 49 48 49
  (482); seed 11: 45 45 49 49 48 48 49 49 49 48 (479). Out of 2,400 to 3,500 columns of home land.
- A world: 270 to 900 ms (median about 430) in Node under vitest, 20 seeds; the old generator took
  about 2.3 s (islands made before a cheap check of the spot, and the bridge gaps searched only from
  shore columns, now).

**Tests** (`src/world/big/empire-world.test.ts`, 20 seeds each): the bands' promises; `the landing is
48 in` (fire, first two bands' land and finds 48, capital 40, any land 12); `the fire lights only the
cove` (60 to 80 across, lit land 120 or more and at most 15%, every column within 50 of the fire, finds
misted and within 45, a wilds island near enough to bridge); `the first house beyond the cove reveals
land, not sea` (a house on lit land at the clearing's inland edge clears 12 or more new land columns);
the light numbers it is shaped for; the same seed makes the same world.

**Open / for others**
- Saved empires keep only the seed: one saved before this change reopens on the new land (trees and
  pieces where they were, which may now be sea). Lights is not live, so only preview saves are hit.
- `docs/lights/requests/light.md` and `engine.md` still say `FIRE_REACH = 16`: their owners' notes.
- Fix 1's other half is the Look owner's: draw no edge, never clear mist past the last column.
  Nothing in light stops a dock or bridge being built over sea within 12 of the edge if a light reaches
  it; at these margins no light does before late game (a Lighthouse on the outermost land is 12 + 22).
- The home view (`homeCamera` in `main.ts`) still centres on the fire at zoom 1.8; with the fire now 61 or more
  from every edge it should not see an edge, but nobody has looked yet.
