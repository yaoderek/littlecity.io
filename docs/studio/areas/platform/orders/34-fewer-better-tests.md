# Platform 34: fewer, better tests
Derek, 2026-12-24: "make sure the browser tests aren't too heavy or on GitHub because it's slowing down our velocity, and having a lot of slop tests is just not useful. If it's something gameplay-wise, like that's fun, or ensuring an old behavior is gone, that's the type of test that could be cut."
Today: 822 test files; GitHub's gate takes 7 min 40 s (unit parts 3:50 to 7:40, browser 3:40). 657 timed files take 3,500 s; the slowest 100 take 2,960 of them.
**Keep** a test only if it guards one of: saves load (old ones too); gold and Blocks are never lost, doubled or stuck; no crash, no NaN; the player cannot get stuck; the Free game is unchanged; the build's own rules (translations complete, module borders, the free graph). **Cut** the rest: tuning numbers, feel, looks, balance, "X is gone / no longer", "the scene opens" one file each, wording, DOM details, several play-throughs of one path.
1. Go through the slowest 100 first, then every `scenes.test.ts` and `*.scene.test.ts` (one test over all scenes that builds each world without throwing, sampled, replaces them), `fighting/**/balance` and `sizing`, then the rest by folder. Delete helpers and test-only code left over.
2. Browser tests: three only. The Free game boots, builds a house, saves and loads. Empire boots to its first house, saves and loads. The helm sails. Under a minute and a half together.
3. Aim: the gate under 3 minutes, whole; local `vitest` of any one folder under 20 s. Shards even.
4. The gate never blocks a publish to the dev site; it does run before the live site. Say so in `gate.yml` and `docs/studio/HOW-TO-WORK.md`.
Deleting whole files is wanted here; list every file cut with its reason in one line in the Result, so any can be brought back. Do not touch game code except what only tests used. Do not time things on this Mac: the numbers are in GitHub's log (`gh run view 51731983275 --log -R yaoderek/littlecity.io`); to measure, ask the director to push your branch. Builders beside you change tests of their own features: leave files changed on `lights/main` in the last two days except to cut them whole.

## Result
### 1. The slowest 100
Cut whole (bring one back with `git checkout c444df2b1~1 -- <file>`):
- `src/ui/lights/works/works.test.ts`: where a works and the market post may be laid, an arrow; the money is in empire/lights/home/works.test
- `src/life/lights/sea/boatyard/scenes/boatyard-scenes.test.ts`: scenes open: one sampled test does it
- `src/life/lights/sea/treasure/scenes.test.ts`: scenes open: one sampled test does it
- `src/life/lights/sea/moor/moor37.scene.test.ts`: scenes played through the helm; mooring and saving are held by voyage.test and sail-in.test
- `src/life/lights/towns/boatyard-berth.test.ts`: where a visiting ship lies
- `src/life/lights/ships/scenes/ironclad.test.ts`: scenes open: one sampled test does it
- `src/life/lights/lighthouses/lights.scene.test.ts`: scenes open: one sampled test does it
- `src/townmaker/townmaker.test.ts`: a survey of what grown towns look like; legal edits, no throw and determinism stay in terrain2.test, kinds.test and tests/terrain2-town
- `src/life/lights/sea/moor/sea35.scene.test.ts`: scenes played through the helm; mooring and saving are held by voyage.test and sail-in.test
- `src/life/lights/sea/chart/map-scenes.test.ts`: scenes open: one sampled test does it
- `src/life/lights/raid/raid-scenes.test.ts`: scenes open: one sampled test does it
- `src/life/lights/ships/scenes/shipyard-scenes.test.ts`: scenes open: one sampled test does it
- `src/world/big/nations.test.ts`: the shape of the Red Sails’ fort
- `src/life/lights/ships/dock.test.ts`: scenes open: one sampled test does it
- `src/life/lights/sea/shop/belt/shop-new.test.ts`: scenes open: one sampled test does it
- `src/life/lights/fighting/wonder-gifts/balance/beside.test.ts`: balance
- `src/life/lights/fighting/wonder-gifts/balance/alone.test.ts`: balance
- `src/life/lights/fighting/wonder-gifts/balance/fist.test.ts`: balance
- `src/ui/lights/guide/earner-plan.test.ts`: what the guide suggests
- `src/app/ready/guide-kept.test.ts`: scenes open: one sampled test does it
- `src/life/lights/sea/raid-traffic.scene.test.ts`: scenes played through the helm; mooring and saving are held by voyage.test and sail-in.test
- `src/life/lights/fighting/blast/tower-falls.test.ts`: scenes open: one sampled test does it
- `src/world/big/finds.test.ts`: where finds lie; that they can be reached stays in reach.test
- `src/render/testing/coplanar.test.ts`: looks (flicker of faces in one plane)
- `src/life/lights/fighting/sizing/fair.test.ts`: balance
- `src/life/lights/home/scenes/middle2.test.ts`: scenes open: one sampled test does it
- `src/life/mischief/ufo.test.ts`: feel of the UFO
- `src/life/lights/beach.test.ts`: looks of the beach; that every landing plays stays in opening/sound.test
- `src/world/big/regions/places.test.ts`: spacing of places
- `src/life/lights/sound/sound-room.test.ts`: scenes open: one sampled test does it
- `src/life/lights/shore/rock.test.ts`: where the fishing rocks lie
- `src/life/mischief/blown.test.ts`: feel of people blown about
- `src/life/town/beach.test.ts`: a town scene: the beach day
- `src/world/big/round-home.test.ts`: how much there is to find each way
- `src/life/lights/lighthouses/red-fort/red-fort.hulls.test.ts`: looks: longships apart at their jetty
- `src/life/town/wedding.test.ts`: a town scene: the wedding
- `src/life/lights/places/reef/reef.test.ts`: shape of the reef; her hull against rock stays in voyage.test
- `src/life/town/town.test.ts`: a town scene: bread, water, market chains
- `src/life/ships/traffic.test.ts`: how harbour ships pass each other
- `src/life/field/field.test.ts`: a town scene: ball games
- `src/life/lights/towns/no-crane.test.ts`: a crane is gone
- `src/rules/decoration/D11.doorstep.test.ts`: looks of a doormat
- `src/life/lights/sea/life/fewer.test.ts`: balance
- `src/life/ships/ships.test.ts`: how ships visit
- `src/life/people/solid.test.ts`: how walkers pass each other
- `src/app/ready/every-scene/*` (24 files and their check): never ran in the gate; `src/app/ready/scenes.test.ts` replaces them (8 scenes over the whole list, all of them with LC_FULL=1)

Trimmed to what guards saves, gold, crashes and being stuck: `app/lights`, `life/raid/raid`, `home/block-kinds`, `home/bread`, `home/first-shape`, `lights/raid/defence`, `world/big/towns`, `world/big/empire-world`, `empire/lights/sim`, `opening/sound`, `sea/fishing`, `lighthouses/firstlight`, `life/under-fire`.
New: `sea/boatyard/pays-once.test.ts`, the one gold rule kept out of the Boatyard's scenes test.
