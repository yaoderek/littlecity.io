# Prepared scenes: running note (branch `lights/x-ready`)

**Done.** `src/app/lights-ready.ts` (scenes, the list, the town plan), `src/app/lights-ready.test.ts` (10 tests,
~20 s), one marked call in `bootLights` (a dynamic import: Free build never loads the file). Look script:
`.context/ready/look.mjs` (not committed); pictures `.context/ready/shots/<scene>.png`.

| Address (after the host) | First ten seconds |
|---|---|
| `/?empire=scenes` | The list, one paper card, a link per scene |
| `/?empire=new&ready=night` | Chapter 1: one house by the fire, the first night falling (2 s in), five spars on the sand, the paper hand on one |
| `/?empire=new&ready=town` | Chapter 2, late dawn of the third town day: 24 people in about ten houses, a plaza with two stalls, a fountain, two shops (both bakeries), windmill + wheat field, orchard (+ hives), a pier; the windmill and two hives shut with Hands wanted, an empty house beside the mill; bubbles heavy (orchard) and plump (wheat); 400 gold, 12 blocks, fire at level 2 (feedable for 360); a settlers' sail at 3 s, she lands at 15 s and opens the mill; the market at 8 s; 2/3 trees and 2/3 fish toward the woodcutter and the rock fisher; the flag held, 2 of 3 done |
| `/?empire=new&ready=flag` | The town above; at 2.5 s the home flag is planted on the plaza (a real edit), the town gathers, the banner runs up; chapter 3 opens |
| `/?empire=new&ready=voyage` | Chapter 3, mid-morning: the boat repaired at her berth, the wheel bubble over her, 1,200 gold, the nearest wreck found (a mark on the map), not salvaged |
| `/?empire=new&ready=beacon` | Chapter 3: the boat lying off the dead beacon, "Relight · 900 gold" offered, 1,200 gold |
| `/?empire=new&ready=away` | The town scene opened two hours after it was left: the return pays (5.2/s × 2 h) and the roofs give up their coins |
| `/?empire=new&ready=trader` | Chapter 4 (Stage 3 join): the beacon relit by the rules' own `relight`, the first survivor town seen and met; her trader due within 9 s (she comes in to the player's pier); 600 gold, 12 blocks; her load is a staffed producer's (seed 7: the orchard's apples), so both deals can be done at once |
| `/?empire=new&ready=raid` | Chapter 4, the town friendly (both deals done at her first call, the load carried aboard, a gift of 250): the Cannon bought and set on the shore nearest the fire (a real edit), one Lightning bought, 300 gold; played on, touched as a player touches, until the raid sets out within 8 s: the town's warning, and sails out of the mist; small (3 raiders, one longship) |

**How a scene is made.** `Stage` (headless): `generateEmpireWorld(seed)`, the scenario builder's `TownBuilder` on
that world (canApply/applyEdit, the light's own build gate on), the same resolve the game runs, an empire from
`createEmpire` that is shown the world with the light field (`see`) and played with `tick` and the sky
(`skyAt`) a quarter second at a time. The town (`TOWN`) is drawn on seed 7's landing (fire at 72,93) and turned
and shifted (8 turns × 25 offsets) to fit other seeds best; a piece that does not fit is left out. Timeline of
the town: the first house at 0; the night; a spar on the fire every 20 s (all five); dawn, chapter 2; the town
built at 200; the orchard's bubble tapped at T−420 and the wheat's at T−140 (sizes: heavy, plump); two fish at
T−50; two trees felled at T−20 (the jobs' own `felled` store too, so the stumps show); at T = 1672 the last house
is built (chosen by a dry run: the first lot whose settlers open a shut producer).

**Written straight into the snapshot (WRITTEN in the code):**
- `gold` and `blocksIn` at chapter 2's dawn (+1,200 gold, +120 blocks: what a player earns and buys meanwhile;
  the specials and the fire are then bought with the rules' own calls), +20 blocks before the boat's repair, and
  at the open: gold set to 400 (town, flag, away) or 1,200 (voyage, beacon), blocks in hand set to 12.
- `now` (the save's clock): the page's clock; two hours earlier for `away`.
- `state.voyage` for `beacon`: where she lies (the voyage's own save), not sailed there; what she would have seen
  on the way (`field.look` along the plan's seaway) and the finds seen are told to the rules with `found`.
- `state.sky`: the phase the rules' play clock is at (`skyAt`), the year late summer (FIRST_YEAR).
- Nothing else: people came by boat, chapters by their goals, bubbles by ripening, the fire by `feedFire`.

**`&at=`** moves the sky only, not the rules' play clock (their town day, the market's hour): with `&at=` the
market may start at night. `&season=`/`&weather=` are the shell's own, and hold.

**Found along the way (not mine to change, reported):** the shell never calls `empire.setFire(fire.x, fire.z)`
(`runLights`; the rules' note asks the shell to), so in a new empire `feedFire()` answers null and the fire can
never be built up. The scenes call it while they are made, so the fire is built up in them (the rules keep the
place in the snapshot), but a fresh `?empire=1` or `?empire=new` is not.

**Stage 3, at the join (what to fill in for `raid` and `trader`):**
- The shell first: `empire.setTowns(boot.plan.towns)` at boot (and `Stage.fresh()` in lights-ready the same),
  `empire.touched(play)` on any input, the trader's and the raid's drawing listening to `trader` / `raid`.
- `trader`: from `chapter3(st)`: relight the beacon (`st.e.relight(id)`, its light pushed onto `st.great`), which
  meets chapter 3's goal (chapter 4); tick until `e.towns()[0].visitDue` is about 10 (TRADE.firstCall is 45 s);
  camera on her landing (`e.producers()` pier head, else the first producer). Promise: chapter 4, a trader due
  within 10 s, gold for one deal.
- `raid`: the trader scene, a deal done (`e.deal(town, i)` on a `sell-blocks` deal) so `raid.nextAt` is set,
  `e.touched(st.play)` every few seconds while ticking until `e.raidDue` is about 15; camera on the shore it
  comes from (the `raid` event's `from`). Promise: `raidDue` ≤ 20 and the shell's `touched` keeping it coming.
- Then remove `stub` from both entries in `SCENES` and add their tests.

**Stage 3 join (done):** the Stage gives its empire `setTowns(plan.towns)` and leaves the survivor towns' own houses
out of its lights (`lightsOf(…, towns)`), as the shell does. WRITTEN in the two new scenes: the beacon's price, and
in `raid` 1,250 gold before she lands (her blocks, the gift, the Cannon), then gold set to 300 + a strike's price.
Tests: `trader` (met, due ≤ 10, both deals go through, the load a producer's) and `raid` (friendly, Cannon placed,
one Lightning, raidDue ≤ 10, the event warned and small, and the landings on the player's own shore).

**Weak / next.** The two shops both read as bakeries. The fountain does not count as fun (fun 0). The town's
people are 24, not 20 (the cottages and the shops all house two). Other seeds: 3 checked (a test and a picture).
