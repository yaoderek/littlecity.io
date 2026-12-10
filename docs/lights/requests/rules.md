# Rules (Stage 1): running note

**Done** (branch `lights/1-rules`, all eight units, 71 tests in `src/empire/lights/`):
1. the first cut (`Stage 1: the rules' first cut`): `src/empire/lights-api.ts`, `createEmpire`;
2. every producer of design 7.2 from the town's real plans; chains by walking distance; ripe bonuses; barns;
3. discovery prizes and three suggestions;
4. settlers by boat, the five wants, the happiness multiplier, the lowest want;
5. chapters 1 and 2: goals, progress, the tray, the `chapter` event;
6. away earnings (2 h, a town hall +2, each warehouse +1, to 8);
7. felling and fishing with their taper; blocks and specials bought at rising prices;
8. the simulator (`sim.ts`) on 20 seeds × three players; budgets measured.

**Next** (not started): Stage 2's lost light (Review Focus 2) needs nothing new here (producers and homes on
land that is not clear already drop out); the sawpit and quarry (Stage 4); trade per ship calling.

**Numbers**: `see()` 1.1 ms on a 2,279-block town (budget 3); `tick()` 0.0005 ms (budget 0.05). Every rule
number is in `src/empire/lights/tuning.ts` with a line on why.

## For the other owners

- `import { createEmpire, type Empire } from '@/empire/lights-api'`.
- The shell calls `see(world, shape, dressing, mask)` after **every** edit (and again when the dressing lands),
  before the next `allows`: spending is read from the world, so `allows` has no side effects (a ghost may
  ask it on every pointer move). Undo and redo should be asked through `allows` too.
- `tick(now, play)`: `play` is seconds of play; only its differences count (it may restart at 0 each
  session). The first tick after `createEmpire` only anchors it. A clock jump the play did not cover, of a
  minute or more (a hidden tab, a closed game), is time away: the `away` event comes on the first tick after
  the town has been seen.
- The Town: `links()` are the chains at work (from, to, both cells, the good, the walk's share, its gold
  rate): draw the carts along exactly these. `gather(key, 'tap' | 'job')` returns the stops; report each
  with `carried(id, i)`; the pay comes at the last (or after 90 s of play if never reported). A barn's
  gathering is paid at once (`earned` at the barn), no stops to walk. `night` drives chapter 1's dark.
- The Interface: `goal.line` is English made with `phrase()`; show it through `say()`. `specials()` lists the
  tray's pieces with the next one's price and how many are held.
- Jobs: `jobPaid('fishing' | 'felling', quality 0–1, at)`.

## The interface as settled: changes from the contract's sketch

- `night` added (0 until the first house, rising to 1 through the first night, 1 after).
- `links()` and the `ChainLink` type added (what the town shows carried).
- `ProducerKind` names the producers (the sketch had `kind: string`).
- `specials()` entries carry `held`. A piece not yet for sale this chapter is listed only while one is held
  (the home flag); `buySpecial` refuses it.
- `allows` answers the longest affordable prefix of the edits (a dragged fence stops where the blocks end);
  it refuses only when not even the first costly edit can be paid.
- `setRaided()` added: safety counts from the first raid (for Stage 3).
- `see(…, mask: LightMask | null)`: null means everything is clear (tests, a world without mist).
- Names otherwise as sketched.

## Pacing table (20 seeds each; minutes of play, min / median / max)

| Player | Chapter 2 begins (min) | Flag raised (min) | Sittings | People | Rate at the flag (/s) | An hour away vs 5 min active (gold) |
|---|---|---|---|---|---|---|
| sittings (3 × 10 min a day) | 1.5 / 1.5 / 1.5 | 12.3 / 12.3 / 12.3 | 2 | 12 | 0.72 | 2592 vs 239 |
| daily (30 min a day) | 1.5 / 1.5 / 1.5 | 12.3 / 12.3 / 12.3 | 1 | 12 | 0.72 | 2592 vs 232 |
| always | 1.5 / 1.5 / 1.5 | 12.3 / 12.3 / 12.3 | 1 | 12 | 0.72 | 2592 vs 232 |

The model player's opening, from a run: the first house at once; a street with trees (free) pays 9 blocks and
36 gold in discoveries; two more houses (felling and a block bought for the last); the stall bought at 4.3
minutes; homes for twelve at 5.9; the flag at 6.0; then the settlers' boats are the clock (two every 170 s,
faster when happy) until the twelfth lands at 12.3. The three players land together because nothing moves
while away (boats included) and the opening fits in a 10-minute sitting plus a little. Never stuck held on
every run (the model stood with no blocks and no gold once per run and a tree paid every time).

## Every number (tuning.ts)

Wreck 8 blocks; happiness starts 50; fences and walls 3 squares a block. Specials (price, ×dearer each, from
chapter): stall 60 ×1.25 ch2; fountain 60 ×1.25 ch2; windmill 90 ×1.3 ch2; lighthouse 600 ×1.8 ch3; cannon
200 ×1.2 ch4; flag 1500 ×1.5 ch5; monument 2500 ×1.4 ch5. Discovery: blocks = recipe pieces ÷ 3, 2 to 12;
gold 4 a block. Blocks bought: 6 gold the first, ×1.03 each. Rates (gold/s): stall 0.5, shop 0.6, inn 0.8,
bakery 0.6, pier 0.3, windmill 0.3, wheat field 0.15, orchard 0.25, paddock 0.25, herb garden 0.2, hives 0.2,
barn 0.1, smithy 0.2, watermill 0.3, greenhouse 0.2, bandstand 0.1, theatre 0.2, quay 0.6, port 1.2. Chains:
grain 1, flour 1.5, loaves 4, fish 2, apples/wool/herbs/honey 1.5, ship goods 3 units; a unit 0.1 gold/s; full
within 12 steps, nothing at 40; a source feeds its 3 nearest. Ripe: every 60 s staffed, worth 45 s of its
rate (at least 5), golden ×1.5, by a job ×1.5; a barn within 12 columns gathers; unreported gatherings paid
after 90 s. Workers: one per 3 people (rounded up). Coins: at least 4 s of a rate, rounded up to 1, 2, 5, 10…
Boats: every 170 s of play ÷ the happiness factor, at most 2; the first 12 whatever the mood, then at 40+.
Wants from 6 / 12 / 20 / 30 people; green within 6 columns of a house, 8 per 20 people; 10 wall squares a
guard. First night 90 s. Fishing 5 × (0.5 + quality) gold; felling 1.5 × (0.5 + quality) blocks, at least 1;
5 full goes a 600-s town day, then ×0.6 each. Away 2 h, town hall +2, warehouse +1 each, max 8; under 60 s is
a pause. A tick counts at most 5 s.

## Design points found contradictory, and how they are settled

- **Chapter 2's flag vs. Flag joining the tray in chapter 5.** The flag of chapter 2 is the home flag: one is
  given when chapter 2 begins. Bought flags (second towns) come in chapter 5.
- **"One worker per three people"** with two people would staff nothing: workers = ceil(people ÷ 3), so the
  first settler staffs the first stall.
- **Lighthouse and Windmill are pieces that stack**: the base piece costs one held special; a storey on its own
  kind costs a block.
- **"Erasing a ruin gives nothing"** against stock read from the world: the cost of a player's piece seen as a
  ruin and then erased is written off. Pieces in the world when the empire first saw it (`seq` below that
  world's `nextSeq`) are free and give nothing; that also keeps Stage 0's free-built towns whole.
- **Food from 6 people with no food yet**: a staffed stall or inn counts as one kind of food by itself (the
  market's own), each good carried to a stall, inn or shop one more. Without that, the first six settlers
  would make every town miserable before a stall could be bought.
- **Happiness "sets how fast people arrive"** and "past twelve only at 40": both kept; the boat interval is
  divided by the same factor that multiplies the producers.
- **"The rate is worked out from the plan by rule" vs. chain rules' own reach** (the bread chain sells within
  22 steps): the gold rule finds its own links by walking up to 40 steps, and gives them to the town through
  `links()` so the carts shown are the links paid.
- **The bakery**: a shop that bakes (by its sign, a baker, or the bread chain's post) is a `bakery` producer at
  a shop's rate; it sells what reaches it like a shop. The almanac's lone Shop is therefore a bakery.
- **Weaver** (design 7.2) has no building yet: wool goes to shops and inns.
- **Sawpit and quarry** are not recognised buildings yet (Stage 4): no producer of blocks yet.
- **Discoveries only of the player's own**: survivor towns and ruins in the world are never the player's
  discoveries (Stage 2 decides "each kind mended counts as discovered").
