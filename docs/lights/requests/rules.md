# Rules: running note

## Round A (on `lights/3-rules`)

- **The first night is the sky's** (for Shore): call `sky(part, progress)` every tick, before `tick`. `night` is
  the first real night's progress (0 before it falls, 0 → 1 through it, 1 from its dawn). Chapter 1 ends when a
  house stands and the first dawn has come, in either order. `glow` falls 1 → 0.6 → 0.2 by thirds of the
  night since the fire was last made bright; `spars`, `feedSpar()` (only in the night), `feedBlock()`;
  `fireHeld` at its dawn if it never fell to embers. A town day is now one loop of the sky, 480 s of play
  (`TOWN_DAY`). A save from before (past chapter 1, or inside the old timed night) opens with the night passed.
  The loop the simulator and tests report is in `src/empire/lights/sky.ts` (30 s before dusk, dusk 60, night
  105, dawn 45, day 270). Pacing with this and mends 1, 3 and 5 alone (no spars fed, before the retune): chapter 2
  at its dawn, 3.3 min; the stall at 3.5; the flag at 5.0–5.5 (retuned at the end of Round A).

- **`earned.why`** (for Work, Derek's note: coins only for one-time things): `'rate'` is a producer's steady
  income (still sent in round sums as it accrues; draw nothing for it); one-time pay is `'gather'` (a bubble, a
  barn), `'job'` (a mini-game), `'salvage'`, `'deal'` (a trader's load or a hand-caught load), `'spar'` (the
  first night's barrel). Time away and discoveries keep their own events (`away`, `discovered`).

## Stage 3 (chapter 4, "Not alone"), branch `lights/3-rules`

**Done** (122 tests in `src/empire/lights/`): `Stage 3: the rules' first cut` (the interface, stubs); then the
rules (`towns.ts`, `raids.ts`, in `empire.ts`), tests named `an idle game is never attacked` and `an assault
under way plays out` (`raids.test.ts`), and the simulator through chapter 4.

**What the other owners call**
- Shell: after `createEmpire`, `setTowns(plan.towns)` (not saved; standing, met and the trader's clock are,
  by id). On any input, `touched(play)`: raids set out only in a game touched in the last 120 s of play.
- Towns: `meet(id)` when the boat or the light first reaches a town; `towns()` for banners (`stance`) and the
  trader's `visitDue`; events `trader { town, deals }` (she lands: moor her) and `traderLeft`. Her trader is the
  first town of `setTowns`'s list. For a load, `deal` answers a `Gathering` (crates from the producer to the
  shore): report `carried(id, i)`; the gold and `traded` come at the last crate (or 90 s on, if never reported).
- Interface: `traderHere()` (her deals and seconds until she leaves), `deal(town, index)` from her card
  (`{ ok: false, why: 'gold' | 'done' | 'gone' | 'nothing' }`; `fish: true` means the load is the next fishing
  job's catch, paid when the player fishes while she is here); `gift(id, gold)` (answers standing gained);
  `powers()`, `buyPower`, `usePower`; `mendPrice(squares)`, `payMend(squares, 'blocks' | 'gold')`; `raidDue`,
  `raiding`; the Cannon is on the tray from chapter 4; chapter 4's goal, then chapter 5's line.
- Defence: event `raid { id, ships, raiders, from, warned, landsIn }` when the sails leave the mist;
  `raidOver(id, { repelled, burnt, stolen })` once when it ends (`stolen`: whether raiders reached the
  treasury; the rules take the gold). Burn with `setRuin` edits and let the shell call `see()`: a burnt house
  houses nobody (its people wait, not leave), a ruined producer earns nothing, the player's ruins weigh on
  safety; mended (`payMend`, then the repairs, then `see()`), they come back whole. A raid not reported within
  5 minutes of play is closed with nothing lost (a raid left by a closed page). The first raid's loss: 40 gold
  at most.

**Calls I took (the contract left them, or I found it wrong)**
- **A deal adds +4 standing, not +8**: at +8 a town turned friendly after two calls; +4 makes it three, as asked.
- **The first raid comes 10 minutes of play after the first deal, not 90 s**: at 90 s chapter 4 ended 4.6
  minutes after chapter 3, before a second call or a friend to warn. At 10 minutes three calls come first, the
  town turns friendly (the route pays, the raid is warned: sails 60 s out) and the cannon is affordable.
- **Her blocks are priced at half the first bought block's price** (27 gold a block), not 60% of the player's
  `blockPrice`: that price climbs with every block bought, and a lot of 20 cost 1,890 gold at chapter 4.
- `raidOver`'s `stolen` is whether raiders reached the treasury (the rules own the sum); it answers the loss
  `{ stolen, burnt, seenOff }`, and null for a second report.
- Added: `traderHere()`, `raiding`, the raid event's `landsIn`. `deal` answers `{ ok, gathering, fish }`.
- A route's coin rises at the player's pier, else the first producer, else the first house.
- Safety counts only the player's own ruins (a find's old ruin is not the town's).

**Pacing, chapter 4** (20 seeds each; minutes of play, min / median / max; the model has no cannon, so its
first raid burns its first house and it mends)

| Player | Chapter 4 begins | Trader first lands | First deal | First raid | Chapter 4 done | Done after chapter 3 |
|---|---|---|---|---|---|---|
| sittings | 13.9 / 13.9 / 13.9 | 14.7 / 14.7 / 14.7 | 14.7 / 14.7 / 14.7 | 24.7 / 24.7 / 24.7 | 27.3 / 27.3 / 27.3 | 13.3 / 13.3 / 13.3 |
| daily | 20.5 / 20.5 / 23.6 | 21.3 / 21.3 / 24.4 | 21.6 / 21.6 / 24.7 | 31.6 / 31.6 / 34.7 | 34.1 / 34.1 / 37.3 | 13.6 / 13.7 / 13.7 |
| always | 20.5 / 20.5 / 23.6 | 21.3 / 21.3 / 24.4 | 21.6 / 21.6 / 24.7 | 31.6 / 31.6 / 34.7 | 34.4 / 34.4 / 37.5 | 13.9 / 13.9 / 13.9 |

Never stuck on every run. A run (seed 3): the trader lands 45 s after the beacon and her load (apples) is
sold at once; her blocks are bought on the second and third calls; the town turns friendly at the third
(route: rate 1.30 → 2.05 /s); the raid (2 raiders, warned) burns a house and takes 7 gold; mended for 2
blocks; chapter 4 done. When the first raid sets safety counting, happiness falls (no walls or cannon): the
rate drops by about a fifth, which is the cannon's argument.

**Numbers** (tuning.ts): standing from 30, neutral 25, friendly 50, met +5, a deal +4, gifts 1 per 25 gold up to
10 a town day. Trader: first call 45 s, waits 120 s, every 240 s; blocks 10–20 at 27 gold each; a load 180 s of
the producer's gold (×1.25 for what they want), at least 30; a hand-caught load 40. Route 0.5 gold/s.
Raids: first 600 s after the first deal, then 720 s after each; touched within 120 s; 60 s warning (25
unwarned); a raider per 8 people (2–12), a longship per 4 (1–3), the first 3 raiders in one; 10% of the
treasury, 150 at most, the first 40 at most; closed unreported after 300 s. Mend: a block per 3 squares, or
80% of those blocks' price. Cannon 250 gold, ×1.25 each. Powers: lightning 60, bomb 400, the Big One 5,000,
×1.15 each bought.

---

# Stage 2 running note (kept)

## Stage 2 (chapter 3, "Into the mist"), branch `lights/2-rules`

**Done** (97 tests in `src/empire/lights/`):
1. `Stage 2: the rules' first cut`: the boat, the finds, the Lighthouse, chapter 3's goal and the chapter into 4.
2. A lost light (Review Focus 2, `lostlight.test.ts`): a burnt Lighthouse's land sleeps; its homes, people and
   producers leave the counts (no gold, no boats to a dark shore) and come back whole when it is mended, through
   a save too. People leave only when their homes are gone, never because of mist.
3. The simulator plays on through chapter 3; tuned.
4. A mended ruin's buildings become the player's and pay their discovery prize.

**For the other owners**
- After `createEmpire`, the shell calls `setFinds(plan.finds)` (the finds are not saved: the world gives them
  back) and adds `empire.lights()` (relit beacons, saved) to its great lights; on the `relit` event it adds the
  light it carries. A Lighthouse built is the Light owner's `lightsOf` as before.
- Voyage: `found(id)` when a find is first seen; `relight(id)` when the boat lands at a seen dead beacon (needs
  the boat repaired and `beaconPrice` gold; null otherwise, nothing spent); `boat.repaired` gates the helm.
- Finds: `salvage(id)` from a wreck's, the timber's or a fragment's card (seen first; pays once: `blocks` and
  `earned` events at the find's column, y 0); `mend(id)` on a ruin whose column is clear, then apply the
  `repair` edits to its blocks; the next `see` pays the discovery of each kind not yet found (within
  `MEND_NEAR` 6 columns of the find).

**Interface additions** (in `lights-api.ts`): `Find`, `FindKind`; `boat: { repaired, cost }`, `beaconPrice`,
`lights()`, `finds()`; `repairBoat()`, `setFinds()`, `found()`, `salvage()`, `relight()`, `mend()`; events
`found { id, kind, x, z }` and `relit { id, light }`. Chapter 3's goal "Repair the boat and relight a dead
beacon" (2 parts); chapter 4's line "Trade with a survivor town, and see off a raid or mend after it" (0 of 2,
nothing of chapter 4 behind it).

**Pacing, chapter 3** (20 seeds each, minutes of play, min / median / max; flag at 7.6 / 7.6 / 8.6)

| Player | Boat repaired | Wreck salvaged | Beacon relit | A Lighthouse affordable |
|---|---|---|---|---|
| sittings (3 × 10 min a day) | 10.0 / 10.0 / 10.0 | 12.1 / 12.1 / 12.1 | 13.9 / 13.9 / 13.9 | 13.9 / 13.9 / 13.9 |
| daily (30 min a day) | 12.5 / 12.5 / 14.6 | 14.5 / 14.5 / 16.6 | 20.5 / 20.5 / 23.6 | 24.1 / 24.3 / 27.2 |
| always | 12.5 / 12.5 / 14.6 | 14.5 / 14.5 / 16.6 | 20.5 / 20.5 / 23.6 | 24.1 / 24.3 / 27.2 |

The sittings player's first break comes at 10 minutes, and its away gold (2 hours of a flagged town) pays for
the beacon and the Lighthouse at once: coming back is rewarded, as the design wants. Never stuck on every run.
The model sails 60 s to the wreck, dives 40 s, sails 90 s to the beacon and lands 20 s (a skiff at about 2 s
a column, finds 30 to 60 columns out); it waits at home fishing until the gold will be there on arrival
(about three minutes, the one slack stretch). It does not grow the town after the flag: a player who does
earns faster and gets there sooner.

**Numbers** (tuning.ts): boat repair 20 blocks; a beacon 900 gold, ×1.5 for each after; the Lighthouse 450,
×1.8 each; salvage: a wreck 10 blocks and 80 gold, the good timber 12 blocks, a chart fragment 40 gold; a
mended ruin counts within 6 columns.

---

# Stage 1 running note (kept)

**Done** (branch `lights/1-rules`, all eight units and the orchestrator's two changes, 83 tests in
`src/empire/lights/`):
1. the first cut (`Stage 1: the rules' first cut`): `src/empire/lights-api.ts`, `createEmpire`;
2. every producer of design 7.2 from the town's real plans; chains by walking distance; ripe bonuses; barns;
3. discovery prizes and three suggestions;
4. settlers by boat, the five wants, the happiness multiplier, the lowest want;
5. chapters 1 and 2: goals, progress, the tray, the `chapter` event;
6. away earnings (2 h, a town hall +2, each warehouse +1, to 8);
7. felling and fishing with their taper; blocks and specials bought at rising prices;
8. the simulator (`sim.ts`) on 20 seeds × three players; budgets measured.
9. (orchestrator, 2026-12-09) no waiting for settlers: the first boat 15 s after homes stand empty, then one
   every 50 s with as many as there is room for, up to 4; retuned to a flag at 7.6 to 8.6 minutes with no
   stretch of waiting; merged `lights/main` (the cove world) and checked there is room to build there.

**Next** (not started): the sawpit and quarry (Stage 4); trade per ship calling.

**Numbers**: `see()` 0.94 ms (median) on a 2,279-block town (budget 3); `tick()` 0.0005 ms (budget 0.05).

**Room at the landing** (`room.test.ts`, 10 seeds of the merged world): the fire lights 250 to 274 columns of
land; the model's town (10 by 12 columns, built in the order the model builds it, each house lighting 5 more)
fits there, but only 2 to 23 ways out of 1,764 placements tried: a squared-off town has little slack inside a
reach-10 cove. A player who lays out a long straight street at once will find its end in the mist until the
houses along it are up. FIRE_REACH 10 does not starve the first ten minutes: the opening needs about 60
columns and ten houses' worth (250+) is lit; it only rewards building outward house by house.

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
- `boatDue` added: seconds of play until the next settlers' boat lands, or null (the town may show its sail).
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

| Player | Chapter 2 begins | Flag raised | Longest wait (s) | People | Rate at the flag (/s) | An hour away vs 5 min active (gold) |
|---|---|---|---|---|---|---|
| sittings (3 × 10 min a day) | 1.5 / 1.5 / 1.5 | 7.6 / 7.6 / 8.6 | 0 | 12 | 1.30 | 4697 vs 578 |
| daily (30 min a day) | 1.5 / 1.5 / 1.5 | 7.6 / 7.6 / 8.6 | 0 | 12 | 1.30 | 4697 vs 578 |
| always | 1.5 / 1.5 / 1.5 | 7.6 / 7.6 / 8.6 | 0 | 12 | 1.30 | 4697 vs 578 |

"Longest wait": seconds in a row with only time to pass (everything affordable built, the next piece not on
the tray) and no boat on its way (asserted ≤ 30). The town asks always had a suggestion makeable with the
blocks held (asserted). The model now builds the first step it can afford, at 3 s a piece (1.5 was a
machine's pace), and buys what blocks it can while felling for the rest. A run (seed 3): house at once;
the street; the orchard and a small house by 1.3 min; the night ends at 1.5 and the flag goes up; the stall at
2.6; then felling and buying a block at a time, the 8-block houses at 5.3 and 7.9; the last boat at 8.6. The
three players still land together: the opening fits in the first sitting.

## Every number (tuning.ts)

Wreck 6 blocks (design 8; see below); happiness starts 50; fences and walls 3 squares a block. Specials (price,
×dearer each, from chapter): stall 50 ×1.25 ch2; fountain 60 ×1.25 ch2; windmill 90 ×1.3 ch2; lighthouse 600
×1.8 ch3; cannon 200 ×1.2 ch4; flag 1500 ×1.5 ch5; monument 2500 ×1.4 ch5. Discovery: blocks = half the blocks
the recipe takes, 2 to 12; gold 4 a block. Blocks bought: 55 gold the first, ×1.1 each. Rates (gold/s): stall
0.3, shop 0.36, inn 0.48, bakery 0.36, pier 0.18, windmill 0.18, wheat field 0.09, orchard 0.15, paddock
0.15, herb garden 0.12, hives 0.12, barn 0.06, smithy 0.12, watermill 0.18, greenhouse 0.12, bandstand 0.06,
theatre 0.12, quay 0.36, port 0.72. Chains: grain 1, flour 1.5, loaves 4, fish 2, apples/wool/herbs/honey 1.5,
ship goods 3 units; a unit 0.06 gold/s; full within 12 steps, nothing at 40; a source feeds its 3 nearest.
Ripe: every 60 s staffed, worth 30 s of its rate (at least 5), golden ×1.5, by a job ×1.5; a barn within 12
columns gathers; unreported gatherings paid after 90 s. Workers: one per 3 people (rounded up). Coins: at
least 4 s of a rate, rounded up to 1, 2, 5, 10… Boats: the first 15 s after homes stand empty, then every
50 s ÷ the happiness factor, as many as there is room for up to 4; the first 12 whatever the mood, then at
40+. Wants from 6 / 12 / 20 / 30 people; green within 6 columns of a house, 8 per 20 people; 10 wall squares
a guard. First night 90 s. Fishing 5 × (0.5 + quality) gold; felling 1 × (0.5 + quality) blocks rounded, at
least 1; 5 full goes a 600-s town day, then ×0.6 each. Away 2 h, town hall +2, warehouse +1 each, max 8;
under 60 s is a pause. A tick counts at most 5 s.

## Design points found contradictory, and how they are settled

- **The wreck's 8 blocks** (design 7.1) against a 7-to-10-minute opening: 6 (the orchestrator allowed it).
- **Discovery "by its size"**: size is the blocks the recipe takes, not its pieces: counting trees and paths
  made a street of trees a mint of blocks.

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
