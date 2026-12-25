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
- `src/app/ready/every-scene/*` (24 files and their check): never ran in the gate; `src/app/ready/scenes.test.ts` replaces them (first 8 scenes; since section 3 the full run only, all of them with LC_FULL=1)

Trimmed to what guards saves, gold, crashes and being stuck: `app/lights`, `life/raid/raid`, `home/block-kinds`, `home/bread`, `home/first-shape`, `lights/raid/defence`, `world/big/towns`, `world/big/empire-world`, `empire/lights/sim`, `opening/sound`, `sea/fishing`, `lighthouses/firstlight`, `life/under-fire`.
New then, gone with the Boatyard (one shipyard): `sea/boatyard/pays-once.test.ts`.

### 2. Scenes, balance, then the rest by folder
Bring one back with `git checkout 2dd412481 -- <file>`.

**A scene opens, or is played through** (one sampled test does it) **or a sizing table:**
- `src/app/lights-ready.test.ts`: scene
- `src/app/ready/first-dawn.test.ts`: scene
- `src/app/ready/half-hour/start-fixed.test.ts`: scene
- `src/app/ready/nations.test.ts`: scene
- `src/app/ready/ships.test.ts`: scene
- `src/app/ready/start/start.test.ts`: scene
- `src/app/ready/town.test.ts`: scene
- `src/app/ready/work.test.ts`: scene
- `src/empire/lights/home/first-block.test.ts`: scene
- `src/empire/lights/room.test.ts`: scene
- `src/life/lights/fighting/bar/scenes.test.ts`: scene
- `src/life/lights/fighting/defences/buckets/buckets.scene.test.ts`: scene
- `src/life/lights/fighting/defences/buckets/buckets.sizing.test.ts`: a sizing or balance table
- `src/life/lights/fighting/defences/watch/watch.scene.test.ts`: scene
- `src/life/lights/fighting/defences/watch/watch.sizing.test.ts`: a sizing or balance table
- `src/life/lights/fighting/fleet/fleet.scene.test.ts`: scene
- `src/life/lights/fighting/fleet/fleet.sizing.test.ts`: a sizing or balance table
- `src/life/lights/fighting/fleet/fort-hulls.test.ts`: scene
- `src/life/lights/fighting/fleet/fort-play.test.ts`: scene
- `src/life/lights/fighting/foes-same.test.ts`: scene
- `src/life/lights/fighting/foes/grey-navy/grey-navy.sizing.test.ts`: a sizing or balance table
- `src/life/lights/fighting/guns/scenes.test.ts`: scene
- `src/life/lights/fighting/harpooners/scenes.test.ts`: scene
- `src/life/lights/fighting/kraken/fair.scenes.test.ts`: scene
- `src/life/lights/fighting/raiders/gold-thieves/gold-thieves.scene.test.ts`: scene
- `src/life/lights/fighting/raiders/red-sails/red-sails.scene.test.ts`: scene
- `src/life/lights/fighting/serpent/scenes.test.ts`: scene
- `src/life/lights/fighting/sizing/court.table.test.ts`: a sizing or balance table
- `src/life/lights/fighting/sizing/early.table.test.ts`: a sizing or balance table
- `src/life/lights/fighting/sizing/iron.table.test.ts`: a sizing or balance table
- `src/life/lights/fighting/sizing/pair.table.test.ts`: a sizing or balance table
- `src/life/lights/fighting/town-attack/town-attack.table.test.ts`: a sizing or balance table
- `src/life/lights/fighting/wonder-fights/cathedral/scenes.test.ts`: scene
- `src/life/lights/fighting/wonder-fights/colossus/scenes.test.ts`: scene
- `src/life/lights/fighting/wonder-fights/floating-isles/scenes.test.ts`: scene
- `src/life/lights/home/bread/bread-chain.test.ts`: scene
- `src/life/lights/home/first-shape/first-roof.test.ts`: scene
- `src/life/lights/home/scenes/first-sale.test.ts`: scene
- `src/life/lights/home/scenes/over-the-water.test.ts`: scene
- `src/life/lights/home/scenes/plot.test.ts`: scene
- `src/life/lights/home/scenes/ripe.test.ts`: scene
- `src/life/lights/home/scenes/second-block.test.ts`: scene
- `src/life/lights/home/scenes/town.test.ts`: scene
- `src/life/lights/home/scenes/waits.test.ts`: scene
- `src/life/lights/lands/harbour-full.test.ts`: scene
- `src/life/lights/lands/lands.test.ts`: scene
- `src/life/lights/lighthouses/red-fort/red-fort.scene.test.ts`: scene
- `src/life/lights/look/lineup/lineup.test.ts`: scene
- `src/life/lights/places/regions/stilt-shallows.test.ts`: scene
- `src/life/lights/places/scenes.test.ts`: scene
- `src/life/lights/places/stack/stack-scenes.test.ts`: scene
- `src/life/lights/sea/berth/scenes.test.ts`: scene
- `src/life/lights/sea/first-sight/scenes.test.ts`: scene
- `src/life/lights/sea/helm-entry.test.ts`: scene
- `src/life/lights/sea/her-pier.test.ts`: scene
- `src/life/lights/sea/moor/moor.test.ts`: scene
- `src/life/lights/sea/moor/scenes.test.ts`: scene
- `src/life/lights/sea/race/balance.test.ts`: a sizing or balance table
- `src/life/lights/sea/scenes.test.ts`: scene
- `src/life/lights/sea/shop/scenes.test.ts`: scene
- `src/life/lights/sea/stops.test.ts`: scene
- `src/life/lights/ships/scenes/orders.test.ts`: scene
- `src/life/lights/ships/scenes/tiers.test.ts`: scene
- `src/life/lights/shore/dusk.test.ts`: scene
- `src/life/lights/towns/hail-light/hail-lights.scene.test.ts`: scene
- `src/life/lights/towns/hail.test.ts`: scene
- `src/life/lights/towns/join.scene.test.ts`: scene
- `src/life/lights/towns/hail-join-chain.test.ts`: one play-through of hail and join; the join and its gold are in own.test and neighbours.test

**The rest, by folder:**
- `scenarios/look/look.test.ts`: looks
- `src/gen/damage/coplanar.test.ts`: looks
- `src/app/mend-crew.test.ts`: looks
- `src/app/mend-water.test.ts`: looks
- `src/life/lights/fighting/iron-city/iron-works.test.ts`: looks
- `src/life/lights/fighting/serpent/serpent.meshes.test.ts`: looks
- `src/life/lights/doorlight.test.ts`: looks
- `src/life/lights/firstwindow.test.ts`: looks
- `src/life/lights/places/stack/stack.test.ts`: looks
- `src/life/lights/wonders/wonders.test.ts`: looks
- `src/life/lights/wonders/iron-city.test.ts`: looks
- `src/life/lights/wonders/in-place.test.ts`: looks
- `src/life/lights/ships/dress.test.ts`: looks
- `src/life/lights/sea/canvas.test.ts`: looks
- `src/life/lights/sea/horizon.test.ts`: looks
- `src/life/lights/sea/hostile/rough-sea/bolt.test.ts`: looks
- `src/life/lights/shore/night.test.ts`: looks
- `src/parts/people/dog.test.ts`: looks
- `src/parts/people/hands.test.ts`: looks
- `src/parts/people/talk-art.test.ts`: looks
- `src/parts/openings/depth.test.ts`: looks
- `src/parts/props/spring-festival.test.ts`: looks
- `src/parts/actors/doors/door-leaf.test.ts`: looks
- `src/parts/lights/work-yard.test.ts`: looks
- `src/parts/raid/longship.test.ts`: looks
- `src/render/cloud.test.ts`: looks
- `src/render/evening.test.ts`: looks
- `src/render/gloom.test.ts`: looks
- `src/render/grade.test.ts`: looks
- `src/render/season.test.ts`: looks
- `src/render/warmlight.test.ts`: looks
- `src/render/worldmap.test.ts`: looks
- `src/render/item-kind.test.ts`: looks
- `src/render/ground-motion.test.ts`: looks
- `src/ui/lights/firelight.test.ts`: looks
- `src/life/mischief/embers.test.ts`: looks
- `src/life/mischief/sampler.test.ts`: looks
- `src/life/people/footing.test.ts`: looks
- `src/life/people/garrison.test.ts`: looks
- `src/life/seasons/festival.test.ts`: looks
- `src/life/seasons/firecrackers.test.ts`: looks
- `src/life/dusk/dusk.test.ts`: looks
- `src/life/dusk/silhouette.test.ts`: looks
- `src/life/doors/door-leaf.test.ts`: looks
- `src/life/sky/sky.test.ts`: looks
- `src/life/small/small.test.ts`: looks
- `src/life/wind/wind.test.ts`: looks
- `src/life/tiny.test.ts`: looks
- `src/life/feedback/feedback.test.ts`: looks
- `src/life/mechanisms/mechanisms.test.ts`: looks
- `src/life/season.test.ts`: looks
- `src/world/big/harbour.test.ts`: looks
- `src/life/lights/fighting/fleet/hulls.test.ts`: looks
- `src/empire/jobs/glide.test.ts`: feel of the helm, the camera or flying
- `src/empire/jobs/gun.test.ts`: feel of the helm, the camera or flying
- `src/empire/jobs/helm.test.ts`: feel of the helm, the camera or flying
- `src/empire/voyage/momentum.test.ts`: feel of the helm, the camera or flying
- `src/empire/voyage/sailing.test.ts`: feel of the helm, the camera or flying
- `src/empire/lights/litwater.test.ts`: feel of the helm, the camera or flying
- `src/fly/lens.test.ts`: feel of the helm, the camera or flying
- `src/fly/look.test.ts`: feel of the helm, the camera or flying
- `src/fly/thumbs.test.ts`: feel of the helm, the camera or flying
- `src/fly/wide.test.ts`: feel of the helm, the camera or flying
- `src/life/lights/sea/eye.test.ts`: feel of the helm, the camera or flying
- `src/life/lights/sea/fight-view.test.ts`: feel of the helm, the camera or flying
- `src/life/lights/sea/touch/aim-help.test.ts`: feel of the helm, the camera or flying
- `src/life/lights/fighting/landing/landing.test.ts`: feel of the helm, the camera or flying
- `src/render/eyecam.test.ts`: feel of the helm, the camera or flying
- `src/render/sea/plan.test.ts`: feel of the helm, the camera or flying
- `src/app/pace.test.ts`: feel of the helm, the camera or flying
- `src/life/lights/work/fell.test.ts`: feel of the helm, the camera or flying
- `src/life/lights/opening/aboard.test.ts`: the opening film’s timing and looks
- `src/life/lights/opening/chase.test.ts`: the opening film’s timing and looks
- `src/life/lights/opening/course.test.ts`: the opening film’s timing and looks
- `src/life/lights/opening/slow.test.ts`: the opening film’s timing and looks
- `src/life/lights/opening/voyage.test.ts`: the opening film’s timing and looks
- `src/life/lights/films/ink/ink.test.ts`: the opening film’s timing and looks
- `src/life/lights/films/wonders/clear-way.test.ts`: the opening film’s timing and looks
- `src/life/lights/shore/runon.test.ts`: the opening film’s timing and looks
- `src/app/music.test.ts`: what sounds when
- `src/life/sound/sound.test.ts`: what sounds when
- `src/life/sound/volume.test.ts`: what sounds when
- `src/life/lights/sound/facts.test.ts`: what sounds when
- `src/life/lights/sound/relit.test.ts`: what sounds when
- `src/life/lights/sound/sound.test.ts`: what sounds when
- `src/life/lights/sound/which.test.ts`: what sounds when
- `src/life/lights/fighting/serpent/serpent.sounds.test.ts`: what sounds when
- `src/life/town/carols.test.ts`: small life in a town (looks, manners)
- `src/life/town/harvest.test.ts`: small life in a town (looks, manners)
- `src/life/town/picnic.test.ts`: small life in a town (looks, manners)
- `src/life/town/places.test.ts`: small life in a town (looks, manners)
- `src/life/town/snow-day.test.ts`: small life in a town (looks, manners)
- `src/life/town/supper.test.ts`: small life in a town (looks, manners)
- `src/life/town/talk.test.ts`: small life in a town (looks, manners)
- `src/life/town/welcome.test.ts`: small life in a town (looks, manners)
- `src/life/town/shipyard.test.ts`: small life in a town (looks, manners)
- `src/life/field/games.test.ts`: small life in a town (looks, manners)
- `src/life/birds/birds.test.ts`: small life in a town (looks, manners)
- `src/life/birds/characters.test.ts`: small life in a town (looks, manners)
- `src/life/birds/scare.test.ts`: small life in a town (looks, manners)
- `src/life/boats/boats.test.ts`: small life in a town (looks, manners)
- `src/life/boats/fishing.test.ts`: small life in a town (looks, manners)
- `src/life/people/bikes.test.ts`: small life in a town (looks, manners)
- `src/life/people/doors.test.ts`: small life in a town (looks, manners)
- `src/life/people/scuffle.test.ts`: small life in a town (looks, manners)
- `src/life/people/troop.test.ts`: small life in a town (looks, manners)
- `src/life/people/rider.test.ts`: small life in a town (looks, manners)
- `src/life/people/households.test.ts`: small life in a town (looks, manners)
- `src/life/port/harm.test.ts`: small life in a town (looks, manners)
- `src/life/port/port.test.ts`: small life in a town (looks, manners)
- `src/life/port/yard.test.ts`: small life in a town (looks, manners)
- `src/life/raid/sally.test.ts`: small life in a town (looks, manners)
- `src/life/raid/site.test.ts`: small life in a town (looks, manners)
- `src/life/ships/afloat.test.ts`: small life in a town (looks, manners)
- `src/life/ships/barge-far.test.ts`: small life in a town (looks, manners)
- `src/life/ships/bridges.test.ts`: small life in a town (looks, manners)
- `src/life/ships/harbour-window.test.ts`: small life in a town (looks, manners)
- `src/life/ships/wreck.test.ts`: small life in a town (looks, manners)
- `src/life/ships/land-boats.test.ts`: small life in a town (looks, manners)
- `src/life/mischief/shipwreck.test.ts`: small life in a town (looks, manners)
- `src/life/mischief/response.test.ts`: small life in a town (looks, manners)
- `src/life/mischief/engine.test.ts`: small life in a town (looks, manners)
- `src/life/lights/discovery.test.ts`: how the show draws or places a thing
- `src/life/lights/gold.test.ts`: how the show draws or places a thing
- `src/life/lights/landfall.test.ts`: how the show draws or places a thing
- `src/life/lights/settlers.test.ts`: how the show draws or places a thing
- `src/life/lights/ripe.test.ts`: how the show draws or places a thing
- `src/life/lights/lighthouses/slot.test.ts`: how the show draws or places a thing
- `src/life/lights/nations/plan.test.ts`: how the show draws or places a thing
- `src/life/lights/pieces/yards.test.ts`: how the show draws or places a thing
- `src/life/lights/pieces/yards.system.test.ts`: how the show draws or places a thing
- `src/life/lights/ships/director.test.ts`: how the show draws or places a thing
- `src/life/lights/ships/harbour.test.ts`: how the show draws or places a thing
- `src/life/lights/ships/ply.test.ts`: how the show draws or places a thing
- `src/life/lights/ships/keepoff.test.ts`: how the show draws or places a thing
- `src/life/lights/ships/yard-hover.test.ts`: how the show draws or places a thing
- `src/life/lights/ships/boats/mooring.test.ts`: how the show draws or places a thing
- `src/life/lights/work/coins.test.ts`: how the show draws or places a thing
- `src/life/lights/towns/trader.test.ts`: how the show draws or places a thing
- `src/life/lights/towns/trader-berth.test.ts`: how the show draws or places a thing
- `src/life/lights/towns/standing-seen.test.ts`: how the show draws or places a thing
- `src/life/lights/raid/lanes.test.ts`: how the show draws or places a thing
- `src/life/lights/fighting/duel/duel.show.test.ts`: how the show draws or places a thing
- `src/life/lights/fighting/fleet/pier-helm.test.ts`: how the show draws or places a thing
- `src/life/lights/fighting/under-fire/guns-near.test.ts`: how the show draws or places a thing
- `src/life/lights/fighting/bar/bar.test.ts`: how the show draws or places a thing
- `src/life/lights/fighting/blast/blast.test.ts`: how the show draws or places a thing
- `src/empire/lights/home/middle.test.ts`: numbers and balance
- `src/empire/lights/home/almanac-grows.test.ts`: numbers and balance
- `src/empire/lights/budget.test.ts`: numbers and balance
- `src/empire/lights/fighting/defence.test.ts`: numbers and balance
- `src/life/lights/fighting/duel/hand.test.ts`: numbers and balance
- `src/life/lights/fighting/kraken/kraken-fight.test.ts`: numbers and balance
- `src/life/lights/fighting/foes/warship/warship.test.ts`: numbers and balance
- `src/life/lights/fighting/guns/bow-chaser/bow-chaser.test.ts`: numbers and balance
- `src/life/lights/fighting/guns/long-gun/long-gun.test.ts`: numbers and balance
- `src/life/lights/fighting/guns/swivel/swivel.test.ts`: numbers and balance
- `src/life/lights/fighting/powers/wave/wave.test.ts`: numbers and balance
- `src/life/lights/fighting/raiders/gold-thieves/gold-thieves.test.ts`: numbers and balance
- `src/life/lights/fighting/raiders/red-sails/red-sails.test.ts`: numbers and balance
- `src/life/lights/fighting/raiders/torchmen/torchmen.test.ts`: numbers and balance
- `src/life/lights/fighting/defences/buckets/buckets.test.ts`: numbers and balance
- `src/life/lights/fighting/defences/cannon/cannon.test.ts`: numbers and balance
- `src/life/lights/fighting/defences/troop/troop.test.ts`: numbers and balance
- `src/life/lights/fighting/defences/watch/watch.test.ts`: numbers and balance
- `src/life/lights/fighting/target/target.test.ts`: numbers and balance
- `src/life/lights/fighting/town-ships/town-ships.test.ts`: numbers and balance
- `src/life/lights/fighting/wonder-guns/wonder-guns.test.ts`: numbers and balance
- `src/life/lights/fighting/wonder-fights/quiet.test.ts`: numbers and balance
- `src/life/lights/lighthouses/powers.test.ts`: numbers and balance
- `src/life/lights/sea/met/pace.test.ts`: numbers and balance
- `src/life/lights/sea/race/courses.test.ts`: numbers and balance
- `src/life/lights/sea/hostile/rough-sea/sheets.test.ts`: numbers and balance
- `src/empire/voyage/hull-gap-same.test.ts`: an old rewrite proved the same as before; done
- `src/life/lights/fighting/fleet/fleet-way.test.ts`: an old rewrite proved the same as before; done
- `src/life/lights/fighting/hulls-round.test.ts`: an old rewrite proved the same as before; done
- `src/life/lights/fighting/duel/rectangle.test.ts`: an old rewrite proved the same as before; done
- `src/world/big/sea-ways.test.ts`: an old rewrite proved the same as before; done
- `src/render/worldmap-near.test.ts`: an old rewrite proved the same as before; done
- `src/render/mist-fast.test.ts`: an old rewrite proved the same as before; done
- `src/rules/roles/cannon-aim.test.ts`: an old rewrite proved the same as before; done
- `src/life/lights/towns/cargo/a-load/a-load.test.ts`: an old rewrite proved the same as before; done
- `src/life/lights/towns/cargo/blocks/blocks.test.ts`: an old rewrite proved the same as before; done
- `src/empire/lights/home/tells.test.ts`: wording, cards, map marks
- `src/life/lights/tag/finger.test.ts`: wording, cards, map marks
- `src/life/lights/tag/tag.test.ts`: wording, cards, map marks
- `src/life/lights/towns/kinds/harbour/harbour.test.ts`: wording, cards, map marks
- `src/life/lights/sea/turnback.test.ts`: wording, cards, map marks
- `src/life/lights/sea/landfall.test.ts`: wording, cards, map marks
- `src/life/lights/sea/fishing/fishing-row.test.ts`: wording, cards, map marks
- `src/life/lights/sea/chart/chart.test.ts`: wording, cards, map marks
- `src/life/lights/sea/chart/world-map.test.ts`: wording, cards, map marks
- `src/life/lights/sea/tag-spots.test.ts`: wording, cards, map marks
- `src/life/lights/shore/fire.test.ts`: wording, cards, map marks
- `src/life/lights/shore/ground.test.ts`: wording, cards, map marks
- `src/life/lights/shore/pencil.test.ts`: wording, cards, map marks
- `src/render/maplabels.test.ts`: wording, cards, map marks
- `src/render/mapmarks.test.ts`: wording, cards, map marks
- `src/ui/dots-state.test.ts`: wording, cards, map marks
- `src/ui/guide-clips.test.ts`: wording, cards, map marks
- `src/ui/tutorial-state.test.ts`: wording, cards, map marks
- `src/ui/stats/watch.test.ts`: wording, cards, map marks
- `src/ui/lights/away-tag.test.ts`: wording, cards, map marks
- `src/ui/lights/blocks-shown.test.ts`: wording, cards, map marks
- `src/ui/lights/boatyard/becomes.test.ts`: wording, cards, map marks
- `src/ui/lights/bounds.test.ts`: wording, cards, map marks
- `src/ui/lights/debug.test.ts`: wording, cards, map marks
- `src/ui/lights/finds.test.ts`: wording, cards, map marks
- `src/ui/lights/guide/bread-plan.test.ts`: wording, cards, map marks
- `src/ui/lights/guide/chapter4-steps.test.ts`: wording, cards, map marks
- `src/ui/lights/guide/half-hour.test.ts`: wording, cards, map marks
- `src/ui/lights/guide/realm-todo.test.ts`: wording, cards, map marks
- `src/ui/lights/guide/todo.test.ts`: wording, cards, map marks
- `src/ui/lights/guide/towns-todo.test.ts`: wording, cards, map marks
- `src/ui/lights/guide/yard-plan.test.ts`: wording, cards, map marks
- `src/ui/lights/mend.test.ts`: wording, cards, map marks
- `src/ui/lights/raid-mark.test.ts`: wording, cards, map marks
- `src/ui/lights/raid.test.ts`: wording, cards, map marks
- `src/ui/lights/season.test.ts`: wording, cards, map marks
- `src/ui/lights/shipyard.test.ts`: wording, cards, map marks
- `src/ui/lights/tools.test.ts`: wording, cards, map marks
- `src/ui/lights/towns-card.test.ts`: wording, cards, map marks
- `src/ui/lights/towns.test.ts`: wording, cards, map marks
- `src/ui/lights/words.test.ts`: wording, cards, map marks
- `src/ui/lights/works/attack-alert.test.ts`: wording, cards, map marks
- `src/app/debug.test.ts`: wording, cards, map marks

**Browser tests** (all replaced by `tests/e2e/free`, `empire` and `helm`):
- `src/render/view.e2e.test.ts`
- `src/ui/lights/lights.e2e.test.ts`
- `tests/e2e/dots.e2e.test.ts`
- `tests/e2e/empire-phone.e2e.test.ts`
- `tests/e2e/fly.e2e.test.ts`
- `tests/e2e/forum.e2e.test.ts`
- `tests/e2e/gallery.e2e.test.ts`
- `tests/e2e/grow-town.e2e.test.ts`
- `tests/e2e/guide.e2e.test.ts`
- `tests/e2e/hand.e2e.test.ts`
- `tests/e2e/held-length.e2e.test.ts`
- `tests/e2e/house-styles.e2e.test.ts`
- `tests/e2e/idle.e2e.test.ts`
- `tests/e2e/interface.e2e.test.ts`
- `tests/e2e/land-slopes.e2e.test.ts`
- `tests/e2e/land.e2e.test.ts`
- `tests/e2e/languages.e2e.test.ts`
- `tests/e2e/length-hint.e2e.test.ts`
- `tests/e2e/loading.e2e.test.ts`
- `tests/e2e/memory.e2e.test.ts`
- `tests/e2e/mischief.e2e.test.ts`
- `tests/e2e/my-towns.e2e.test.ts`
- `tests/e2e/phone-start.e2e.test.ts`
- `tests/e2e/quality.e2e.test.ts`
- `tests/e2e/smoke-empire.e2e.test.ts`
- `tests/e2e/sunk.e2e.test.ts`
- `tests/e2e/tools.e2e.test.ts`
- `tests/e2e/welcome.e2e.test.ts`

Trimmed: `app/ready/battle` (an old save mid-fight) and `app/ready/pieces5` (a joined town after a reload), both now in the
gate; `wonder-fights/cathedral`, `colossus`, `floating-isles`, `met/ladder`, `met/squall`, `finds/finds`, `gen/damage/fall`,
`fighting/raid-plan`, each to its save, pay-once or broken-save test.
Helpers only those tests used, deleted: `empire/lights/home/middle.ts`, `fighting/defences/sizing.ts` and `testing.ts`,
`fighting/duel/hand.ts`, `fighting/raiders/scene-testing.ts`, `fighting/sizing/table.ts`,
`fighting/wonder-gifts/balance/sim.ts`, `tests/helpers/cost.ts`.

### 3. After the director's times (277 s for the scenes test, one quarter 6.5 minutes)
Merged `fix/next-check` first; files cut here that it had changed (prices, wordings, lists of ships) stay cut.
- `app/ready/scenes.test.ts`, `empire/lights/shared/look.test.ts`: the full run (`LC_FULL=1`) only. Even one small scene is 49 s.
- Old saves, quicker and not gone: `opening/before` (seed 23, the one that moved, instead of three seeds; the reload of a new
  save is `world/big/save.test.ts`'s), `berth/old-save` (two seeds, each world made once), `app/debug-save` (one world fewer),
  `app/ready/battle` is cut after all: `fleet/old-fight.test.ts` holds the same old saves, and more, in 4 s. The full run still does every seed.
- One world instead of three, the same rules held: `home/first-shape`, `home/bread`.
- `fighting/harpooners`: to its saves, what is paid and won back, and never held for good. `empire/lights/sim`: never stuck, to
  chapter 5 on 5 seeds. `voyage/hulls`: 2 seeds of its sweep (was 10). `world/big/lighthouses`, `towns`: two seeds.
- Tests cut from: `sea/race` (its scenes open), `empire/lights/own` (the first look at a fresh world, 52 s), `life/raid` (the
  landing raid's beats; the boats raid and undo in mid-raid stay). `sea/race/courses` was cut in section 2.
- `home/economy`: its play on the real rules (24 s, balance) in the full run only. It is Home 33's, new that day.
- Five tests held numbers of before Home 33 (a town at 800 gold, thieves' 50, a sloop for no Blocks): they read the tables now.
- `tests/helpers/even.ts` deals the files out by measured time. By the hash of the name one quarter had 430 s of tests and
  another 242.
- "Welcome to Empire mode" is out of the eight languages: nothing has said it since the opening film.
- Then: `resolve/joined` in the full run only; `resolve/incremental` half its edits; `app/lights` two worlds fewer;
  `ships/one-shipyard` the largest yard and the old boathouse; `resolve/ruins` and
  `world/land.property` under half their steps; `voyage` moors on seed 7; `home/works` without the further Stall's pay; `save-put-aside` the newest of three; `mate/fights-go-on` without its
  three whole boss fights. `save-before-ridges` lets the Observatory stand where the hut was, and nothing else be different.
- In the full run only, nothing of the order's list in them: `render/card-pool`, `render/tiles/image-tiles`, `gen/floor/path-cache`,
  `gen/layout-again`, `resolve/districts-delta`, `voyage/solid-same` (a quicker way gives what the plain way gives), and one test
  each of `near-keep`, `raid/defence` (the longships' show), `debug-save` (a throwaway), `home/joined` (the levels). Nothing runs
  the full run by itself: whoever changes one of these runs it (`LC_FULL=1`).
- `check.yml` runs the tests in six parts, as the gate does; it says how long each part took and which files took fifteen seconds; four workers on GitHub's four cores.

### 4. Kept, and what I was unsure of
**Kept on purpose:** the shared checks (translations, module borders, the free graph, discovery), saves and old saves, gold and
Blocks, joins and reloads, the raid's rules, the meshes' "sound, no NaN" tests in `gen` and `parts`, the trailer's flash limit,
and the seed sweeps `no-throw` and `berth/seeds` (ten seeds in the gate, all in the full run). `fights-go-on.test.ts` still
uses `sizing/fights.ts` and `captain.sea.ts`, so those two stay.

**Unsure, for the director to say:**
- `home/works` (54 s) and `app/lights` (45 s) are the slowest left: gold, and saves of every kind. Left whole.
- Recent files that mix a save rule with feel, left whole because others are at work in them: `treasure`, `serpent`,
  `kraken`, `gun`, `voyage`, `sail-in`, `crowd`, `mist`. Trim them once they are quiet.
- `image-tiles` and the quality and pacer tests of the renderer: kept, though near to tuning.
- The town that cannot be read has no browser test any more; its rule is still in `src/app/towns.test.ts`.
- `src/style/empire.ts` seems to be used by nothing. It is not a test, so I left it.
- The gate opens only two prepared scenes now (the trader's in `pieces5`, the helm's in the browser). The rest rests on every play link being opened by hand.
- The storm film is left out of Empire's browser test (`opening=0`); its own unit tests stay.
