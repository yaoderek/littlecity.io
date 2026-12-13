# 01 survey                                                                    (lead-survey)
Model: Fable   Branch: studio/lighthouses/01-survey   From: lights/main at the commit holding this order
Worktree: /Users/yaoderek/conductor/workspaces/littlecity/prague/.context/wt-studio-lh   Browser: no

You are the Lighthouses lead for this one run. You write; you do not build. Your output is the brief's top
rewritten and the work orders, good enough that builders can start the minute you stop.

## What the studio gets
The campaign's backbone decided: where the ten or so lesser lighthouses and the Great one stand in the
world, in what order they are chased, what each costs, who guards it and what its trick is, what one
lighthouse is made of as a folder of files, and the orders that build the chain and its first three.

## Do
1. **Read what exists.** No browser. The one dead beacon and how it is found, priced and relit
   (`src/world/big/finds.ts`, `src/empire/lights/sea/rules.ts` and `water.ts`, `src/life/lights/finds/`,
   `src/life/lights/sea/start.ts`); the nations, their forts and the forts' beacons
   (`src/world/big/nations.ts`, `empire-world.ts`, `src/empire/lights/fighting/`, `neighbours/`); the
   chapters (`src/empire/lights/shared/chapters.ts`); the size of the world and how many landmasses a seed
   has, and where (write a small node script against the world generator for seeds 7, 11 and 23 and print
   the landmasses, the towns, the forts and the beacon with their distances from home; keep it and its
   output in `.context/survey/`). Is there a Great Lighthouse in the world or the rules today? Say so.
2. **Rewrite `docs/studio/areas/lighthouses.md` above the Log** (60 lines at most). Keep Direction exactly
   as it is. Replace "The director's calls" with **The chain**: decided, in the player's terms. Settle:
   - how many, and where: the rule the world uses to place them so that each is within reach of one before
     it (70 columns for the first boat, 105 for a ketch or cog), they lead outward through every part of
     the map, the nations' forts hold some, and the Great one is last and farthest. Give the numbers for
     seed 7 from your script. Say what happens to today's single beacon and to a save made before this;
   - the order of chase: what `nextLighthouse()` answers, whether there is ever a choice of two (my lean:
     yes, from the fourth on, a near easy one and a far rich one), and how the player always knows which;
   - the list, one line each: name, place, price, guard, trick, gift. Ten lesser and the Great one. No two
     tricks alike. The first three peaceful (no gun, no squads); from the fourth on they may need what
     Fighting and Neighbours will build (the ship's gun, squads landed from a ship, simple fleet command,
     a town that joins, the bought powers): name the dependency on each line. Use Derek's examples: one
     heavily walled off, one that is simply a great many enemies, one that needs a power from above, some
     held by the Red Sails, the Iron Fleet and the Grey Court. Prices rise so that a lighthouse is an
     evening's wanting, not a tap: say them in gold and in what must be made or carried;
   - the four gifts of relighting, exactly: how far the water is lit, how much ground clears and that it
     can be built on, what comes home, how the next is pointed out;
   - the Great Lighthouse as the boss fight, in outline only (its own order later), and that play goes on
     after it;
   - **the slot**: what one lighthouse's folder holds (`src/life/lights/lighthouses/<name>/` with
     `<name>.rules.ts`, `.show.ts`, `.lines.ts`, `.scene.ts`, `.test.ts`), what the shared chain gives it
     (its place, its state dead/contested/lit, the price being paid, the relight), and what it must make
     true. You do not write the slot's code.
3. **Write the orders** as `docs/studio/areas/lighthouses/orders/02-….md` onward, in the shape given in
   `docs/studio/STUDIO.md` section 7 ("Work orders": read that part only). Three to five orders, each one
   deliverable of at most about 150 turns, rules before life before screen; say which may run side by
   side and which need a browser. The first is the chain itself (the world's placing, the rules, old saves,
   `nextLighthouse()`), with no browser. The last builds **the first three lighthouses through the slot**.
   Each order with something to see names its prepared scene and what the picture must show.
4. **Log**: ten lines at most under the brief's Log.

## Know before you write orders
- Content is found by file name (HOW-TO-WORK.md, "Adding one piece of content"; the template is
  `src/life/lights/sea/met/driftwood/`). The rules are split by area under `src/empire/lights/`.
- Sea owns lit water, the lamp, the shapes above the mist and the answering beam (Sea orders 02, merged,
  and 03, building now: read `docs/studio/areas/sea.md` top and both orders). Do not redo them; say what
  you need from them.
- Fighting and Neighbours have no core yet. Orders here must not wait on them: guarded lighthouses are
  listed with their dependency and built later as cards.
- There is no robot player. Derek plays. An order is done when its builder has seen it in the built game.
- Empire is unreleased: the world for a seed may change. A save of today's Empire must still load.

## Yours to touch
`docs/studio/areas/lighthouses.md`, `docs/studio/areas/lighthouses/orders/**`. Scripts and output under
`.context/survey/` (untracked). No source file.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/lighthouses.md`. `docs/studio/STUDIO.md` section 7 from
"What a slot must be" to the end of "Work orders", and section 9. `docs/studio/areas/sea.md` (top),
`fighting.md` and `neighbours.md` (Direction only).

## Not in this order
Building anything. The Great Lighthouse's fight in detail. Fighting's or Neighbours' cores.

## Result   (fill this in, then stop)

**Is there a Great Lighthouse today?** No. The world's plan names the capital and puts a `great-lighthouse` mark at
its middle, the map hints at the capital, and `greatLighthouseReach` (0.6 of the map, 154 columns) sits unused in
`src/empire/light.ts`. No rule relights it, nothing draws it, no chapter ends on it. There is one dead beacon in the
world (900 gold, growing by half), and a beaten Red Sails fort relights its own. Only the Red Sails are settled;
the Iron Fleet and the Grey Court are `fort` marks on two or three landmasses each.

**What I decided** (the brief's top, 59 lines, "The chain"):
- Ten lesser lighthouses and the Great one, placed on every seed by one rule. Today's beacon stays where it is as
  number 1; the Red Sails' fort is number 6; a town's harbour mole is number 5; two stand on Iron Fleet ground and
  two on Grey Court ground (plain dead lighthouses until those nations are settled); the Great one stands on the
  capital's far shore, last and farthest. The new ones are finds of kind `beacon`, so sighting, relighting, lit
  water, Sea's shapes and beam and the map all work for them with no new code. An old save loads with what was lit
  still lit.
- Nothing is locked. `nextLighthouse()` answers the lowest number still dead; from the fourth on a second is
  pointed out (`farLighthouse()`: the next number within 105 columns of a light), with a thinner mark. The Great
  one waits for all ten.
- The list, one line each, no two tricks alike: Firstlight, The Dry Lamp, The Fallen Tower (peaceful: reach it;
  carry out 4 casks of oil; carry out 40 blocks and rebuild it), then Wreckers' Rock, The Mole Light, The Red Fort,
  The Iron Wall, The Anchorage, The Sealed Light, The Gate, each with what it waits for. Gold: 900, 1,400, 2,000,
  2,600, 3,400, none (a war), 5,600, 7,000, 9,000, 12,000; the Great one 20,000 until its fight is built. 43,900
  gold for the ten: hours of a town's income, on top of what is made, carried and fought for.
- The four gifts exactly: sea within 30 columns lit for good; land within 16 clear and buildable at once, spreading
  to 45 as she builds (a fort clears 60, the Great one 154 and all the sea); one named gift, once; the next pointed
  out. The chain gives them, never a lighthouse's own code.
- The slot: one folder of five files; what the chain gives it and what it must make true. A number no folder claims
  is a plain lighthouse at its price, so the campaign can be finished end to end from order 02 on.

**Seed 7** (home's fire at (72, 93); the trial rule, `.context/survey/chain.txt`):

| n | where | column | from home | reached from | hop |
|---|---|---|---|---|---|
| 1 | today's beacon, wild headland | (117, 131) | 59 | home | 59 |
| 2 | a rock (islet) | (124, 67) | 58 | home | 58 |
| 3 | headland of a ruined island | (79, 187) | 94 | 1 | 68 |
| 4 | the wreckers' islet | (167, 80) | 96 | 2 | 45 |
| 5 | the mole of Shingle | (145, 113) | 76 | 1 | 33 |
| 6 | the Red Sails' fort | (186, 112) | 116 | 4 | 37 |
| 7 | Iron Fleet island | (225, 73) | 154 | 6 | 55 |
| 8 | Iron Fleet island | (37, 206) | 118 | 3 | 46 |
| 9 | Grey Court island | (125, 225) | 142 | 3 | 60 |
| 10 | Grey Court island by the capital | (226, 150) | 164 | 6 | 55 |
| Great | the capital's far shore | (211, 206) | 179 | 10 | 58 |

No two nearer than 33. With all ten lit, 36% of the sea is lit water and 93% of all land lies within 45 columns
of a lighthouse; the farthest land from any is 67. Seeds 11 and 23 come out alike (Great one 187 and 176 from
home). On seeds 1 to 40 the trial placed ten on 39 (seed 36: nine) and kept every hop within reach; order 02 must
make it all 40. The world itself, seed 7: 31 landmasses, land 16.9%, capital 164 from home, towns at 55, 75 and 80.

**Orders written** (`docs/studio/areas/lighthouses/orders/`):
- 02 the chain: the world's placing, the rules, old saves, `nextLighthouse()` and the far one. No browser. First.
- 03 the price and the slot's rules: a folder's claim, carried things, contested, the gifts. No browser. After 02.
- 04 the chain seen: names, each one's own price, the far mark, the map, the Great one's height. Scene
  `ready=chain`. Browser. After 02 and after Sea 03 and Sea 04. **Runs beside 03.**
- 05 the price seen: load at the pier, carry up, the contested look, the gift shown, the slot's screen half and
  README. Scene `ready=price`. Browser. After 03 and 04.
- 06 the first three through the slot: `firstlight`, `dry-lamp`, `fallen-tower`, scenes of the same names. Browser.
  After 05. It is the heaviest; it may be dealt as three cards side by side, the browser taken in turn.
Lighthouses 4 to 10 and the Great one's fight are not ordered: each is a card once the thing it waits for exists.

**What I need.**
- Sea: `nextLighthouse()` stays the beam's only source (its shape is unchanged). Order 02 rewrites three of Sea's
  rule bodies (`nextLighthouse`, `beaconPrice`, `relight`), drops `BEACON.growth` and changes two price lines in
  `voyage.ts`: Sea should know. 04 and 05 change the relight pill, the map's marks and the beacon's drawing, so
  they wait for Sea 03 and 04. Carried things want the hold a sunk craft already has; prize ships (the gifts of 4,
  6 and 8) want Sea 06's berths.
- Fighting: the ship's gun and a duel at sea (4); squads landed from a ship (6, 7) and a way round a wall by a
  bridge (7); fleet command and galleons in number (8); a bought power aimed at a place (9); the Great one's fight.
  A fight begun should call the chain's `begin()` so the lighthouse shows contested; a lost fight costs ships or
  gold, never the lighthouse.
- Neighbours: a town's want met by deliveries and its joining (5); the Iron Fleet and the Grey Court settled with
  their forts on the columns order 02 gives numbers 7 to 10; tribute or standing with a nation (10).

**Open questions for the director.**
1. Reach only gates the first three. Once three are lit, nearly every later one is within a cog's 105 of a light,
   and the whole map's diagonal sails in about two and a half minutes. The evening comes from the price and the
   guard, not the distance. If the galleon's reach should matter, the map must grow or 9 and 10 be set farther out.
2. Until their guards are built, 4, 5 and 7 to 10 can be had for gold alone. Fine while unreleased; say if not.
3. Does the Great one wait for all ten (my call: yes), and does number 6 cost no gold beyond the war (yes)?
4. The Fallen Tower gives a Flag before chapter 5. The rules seem to allow a held Flag to found a town; 06 checks.
5. A relit lighthouse clears 16 columns of land, a placed Lighthouse piece 22. Should the old ones clear more? And
   the piece shares the word "lighthouse" with the chain; the glossary may want two words.
6. 02 changes the world for a seed (nine finds appended, nothing earlier moved). Saves keep loading; scenes that
   count beacons need a look, which 02 does.

**Where things are.** Brief: `docs/studio/areas/lighthouses.md`. Scripts and output, untracked, in this worktree:
`.context/survey/run.mjs`, `world.main.ts` → `world.txt`, `chain.main.ts` → `chain.txt` and `chain-40.txt`
(`tools/turn.sh heavy node .context/survey/run.mjs chain.main.ts 7 11 23`). No source file was changed, no test
suite run, no browser opened.
