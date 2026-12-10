# Pieces: running note

## Stage 4 (chapter 5, "The town works"), branch `lights/4-pieces`

**Done**
- **The sawpit and the quarry**, recognised in Empire only (`src/rules/roles/work-yard.lib.ts`, `R-K01.quarry`,
  `R-K02.sawpit`). One grammar for both, the **work yard**: a small House (one or two storeys, at most four
  squares on the ground, on the ground) with **two to four squares of Path beside it joined to no other path**
  (a region of path is every path square joined to it, so a yard is a yard, not a way somewhere), all bare, no
  Plaza beside it. By the woods (3 trees within 3 columns of the yard) it is a **sawpit**; at the foot of a rock
  face (a yard square beside land 2 levels or more above it) a **quarry** (it wins when both). Why: a sawyer's
  or quarryman's cottage is a home with its yard; players lay paths as ways between places, so a two-square
  patch that goes nowhere is never laid by accident, and the woods or the rock beside it says which trade.
- **Empire only, provably**: a yard is a work yard only where a **Flag** stands in the world being worked out
  (the 256 map is worked out island by island, `src/resolve/districts.ts`: "an island with your Flag"). A Flag
  is an `empireOnly` kind: Free build cannot place one and its share code cannot hold one. Tests: the same
  blocks without the Flag make no role, no socket, no prop and no producer (`src/rules/roles/work-yard.test.ts`,
  `src/life/lights/pieces/yards.test.ts`, `yards.system.test.ts`). Digest: every Free build line identical
  (`grep -v '^empire\.'` of `node tools/digest.mjs`: 78d81893… before and after); the one line that moved is the
  Empire scenario `empire.flag` (its mesh: the Flag's new bench and board).
- **What the rules read** (`src/empire/lights/gold.ts`, unchanged): the roles `sawpit` and `quarry` on the house
  structure; `at` is the house's main door (the rules' `doorsOf`). The quarry's house is also tagged
  `stone-ground` (stone below, as a cliff house). Sockets for the drawing: `work-yard` (the yard's first square,
  `dir` along it) and, for a quarry, `quarry-face` (the square under the rock, `dir` toward it).
- **Drawn** (fixed things: `K10.work-yards` decoration rule, `src/parts/lights/work-yard.ts` + `.part.ts`):
  the saw shed (a plank-lined pit two squares long, a log on two high trestles, an open six-post shed with a
  shingled roof over the far square, the spare saw on a post, sawdust, an axe in a stump; ridge 1.14, under a
  cottage's); the cut face (three uneven benches cut back into the rock in its own pattern, blocks left on them,
  chips, shear-legs with a block and tackle and a stone hanging); the stone cart (a short rail on sleepers to the
  face, a sledge with a roped block). K10 claims every floor slot of the yard, so no lamp, bench or bike lands
  there and no retaining wall faces the cut.
- **At work** (`src/life/lights/pieces/yards.system.ts`, Empire only by `empireOf`): staffed, the **sawyer pair**
  (top-sawyer up on the log, pit-man under it, the long saw between them, four held drawings a stroke, working
  back along the log as the minute's cut goes) and a **log carrier** (out of the door to the wood, trims a log
  with the axe, shoulders it, lays it under the shed; a log a cut, two waiting at most); at the quarry a
  **quarryman with a pick** at the face and another **kneeling with hammer and wedges** by the stack. Planks
  racked under the shed and squared stones stacked by size: **+1 at each `blocks` event** (why `sawpit` /
  `quarry`, matched by the producer's `at`), **−1 from the fullest each time the player's blocks go down**, 0–6,
  two to start. Given hands while watched, the pair walk out of the house's door (the top-sawyer steps up onto
  the log); shut, they walk back in; shut, the saw leans on a trestle. Caps: crews 6 / 3 / 0 (rough: stock only).
- **The Flag** (`src/gen/flag/draw.ts` `drawFlagGround`): a plank bench on two stone blocks and the town's notice
  board (two posts, a little roof, notices both sides) at its foot; the flag going up draws them too
  (`src/parts/lights/flag.ts`), so nothing appears at the top. Not on a raiders' nest.
- **The Monument**: a new `empireOnly` kind `monument` (last of the kinds: every code and Free hash stays;
  `src/core/kinds.ts`, `save.ts` leaves it out of share codes as it does cannons and flags, mischief: marble,
  never catches), role `monument` (`R-K03`), generator `src/gen/monument`: a stepped marble plinth, a panelled
  die, a fluted column, a robed figure holding up a lamp whose flame burns after dark (`PATTERN.glow`). One
  square; 1.6–2.1 tall (under the Flag). Tray line and icon (`src/ui/pieces.ts`, `src/ui/icons.ts`).
- **Almanac** (`EMPIRE_ENTRIES`): Sawpit, Quarry, Monument, each proved by its recipe (`guide.test.ts`) with
  pictures in `public/guide/`; all lines in nine languages.
- **Prepared scene** `?empire=new&ready=works` (`src/app/ready/pieces.ts`, test `pieces.test.ts`): the
  `ready=town` town, its Flag on the plaza, a sawpit by the wild wood south-west of the fire and a quarry at a
  rock face, both staffed and working, a second of each shut (Hands wanted) beside an empty house far out by the
  mist, 12 blocks. Seed 7's lit land has no rock face two levels high: the scene raises a 3 × 2 knoll two
  levels with the land tools (`land` edits, as a player would), away from streets, its face toward the opening
  view. WRITTEN: gold and blocks (grant), the people (homes full before the second pair; then the most people
  for which the first pair keep hands and the second wait).

**Numbers**: the four new rules in a full resolve of the `ready=works` 256 map: R-K01 0.047 ms, R-K02 0.028,
K10 0.039, R-K03 0.002 (0.12 ms together, the whole map; an edit re-resolves only its own island). A district
resolve per edit with and without them: 42.7 / 43.3 ms medians (within noise).

**Pictures** (five browser runs in all, 1440×900 at 1x): after the trunk was merged `.context/pieces/shots/run5/`
(landing day and night, quarryNear day and night, sawpit, sawpitLate); `run3/` (quarry, shut: the second sawpit
by the pines with the empty house, square: the Flag's bench and board); `run1/square-day.png` (the Monument
beside the Flag); `shots/guide-*.png` (the almanac pictures). The look script: `.context/pieces/look.mjs`.

**Merged** `lights/main` (425a76a5) late: the scene list now has Work's `chains` and this `works`; the scene's
exports of `lights-ready.ts` (Stage, night, town, fresh) are the same lines Work's branch has.

**Asked of the Rules owner** (`src/empire/lights/**`, not touched here)
- `blocks.ts` `SPECIAL_OF`: add `monument: 'monument'`. Until then a placed Monument costs nothing and the
  bought one stays held.
- `happiness.ts`: count the Monument as pride (role `monument` in `PRIDE_ROLES`, or `b.kind === 'monument'`
  like the Flag).
- Nothing else: the roles are on the structures where `findProducers` reads them.

**Asked of the Work owner**: nothing to draw for the sawyers, quarrymen or the stock (here). The Hands wanted
board stands at the house's door as for any producer with a structure.

**Not done**: the felled tree itself (the carrier trims at a standing tree's foot; the woodcutter's felling is
Work's); sawdust does not drift; a quarry on a natural cliff has only been seen in tests (seed 7 has none lit);
the cut face reads as pale stone steps against the bank, but close up its benches can look like a pale frame
where the terrain's rounded bank covers their middles: worth a look in the scene (a sixth browser run was not
taken); the log carrier was not caught on camera (tests only).
