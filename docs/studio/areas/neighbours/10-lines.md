# Every line said to the player in Little Empire

Neighbours 10, 2026-12-25. One part for each `*.lines.ts` file: where it shows (from the file’s own note), then its English lines. **New** is a line this order rewrote or added, with the old words after it. The rest were read and kept.

## life/lights/fighting/bar/bar
The one health bar's own names (./bar.show.ts), in all nine languages: a foe whose own files have none.

- `foe-bar.warship` Man-o’-war
- `foe-bar.yours` Your ship’s hull

## life/lights/fighting/command/command
(Fighting 19) Command passes: her ship at the helm sinks and she takes the helm of the next. `{from}` and `{to}` are the ships' names (../../ships/launch-plate.ts `nameOf`); her first boat has none, and is "your boat".

- `command.ships` The {from} sinks. You take the {to}’s helm
- `command.from-first` Your boat sinks. You take the {to}’s helm
- `command.to-first` The {from} sinks. You take your boat’s helm

## life/lights/fighting/command/next/next
R takes the helm of the next ship: said once as it is taken. `{ship}` is her name; `next.keys` ends the helm's line of keys.

- `next.took` You take the {ship}’s helm
- `next.first` You take your first boat’s helm
- `next.keys` R next ship

## life/lights/fighting/conquest/conquest
A conquest's title, in all nine languages: said at the top the moment a place is conquered (./conquest.show.ts), `name` the place's own name in the chain ("The Colossus", "The Red Fort": ../../lighthouses/chain.lines.ts). (World 08) A guarded place taken says `conquest.place`, its name its region's ("The Red Gate is yours."); a region turned hers says its own `<region>.hers` (src/life/lights/places/regions/<region>.lines.ts).

- `conquest.title` {name} conquered
- `conquest.place` {name} is yours.

## life/lights/fighting/defences/buckets/buckets
The buckets defence's lines (Fighting 07a): its name and what it does, for the guide. In all nine languages.

- `buckets.name` Bucket chain
- `buckets.does` Near a Fountain, fires catch slower and the first one is put out.

## life/lights/fighting/defences/cannon/cannon
The cannon defence's lines (Fighting 07a): its name and what it does, for the guide. In all nine languages.

- `cannon.name` Cannon
- `cannon.does` Fires at longships and raiders within 22 columns.

## life/lights/fighting/defences/troop/troop
The troop defence's lines (Fighting 07a): its name and what it does, for the guide. In all nine languages.

- `troop.name` Castle troop
- `troop.does` Marches from the castle yard to drive raiders back.

## life/lights/fighting/defences/watch/watch
The watch defence's lines (Fighting 07a): its name and what it does, for the guide. In all nine languages.

- `watch.name` Watch
- `watch.does` A Tower near the beach rings the bell sooner, and each Cannon\'s first shot hits.

## life/lights/fighting/duel/duel
The duel's lines (Fighting, order 05a): the helm's word on a prize, and what the duel says as it goes (drawn by 05b and 12 from the duel's `told`: grapnels, sunk, boarded, strikes; what went down with her, the way back to sea. In all nine languages.

- `duel.take` Take her
- **New** `duel.grapnels` Hooks! Turn away! (was: Grapnels! Turn away.)
- **New** `duel.strikes` They give up! Sail alongside and take the ship. (was: She strikes her flag.)
- `duel.sunk` Your ship is sunk
- `duel.fleet-sunk` One of your ships is sunk
- `duel.to-yard` Your ship is lost: buy a new one at the shipyard
- **New** `duel.first-back.yard` No ship and no shipyard, so your first boat is back at the pier. (was: No shipyard to build a ship: your first boat is laid at the pier again.)
- **New** `duel.first-back.gold` Not enough gold for a ship, so your first boat is back at the pier. (was: Not the gold for a ship: your first boat is laid at the pier again.)
- **New** `duel.boarded` They’re aboard! They took {n} gold. (was: They are aboard: {n} gold gone.)

## life/lights/fighting/fleet/fleet
The fleet's lines (Fighting, order 11): the one line said the first time her ships follow her (Sea 35: only unmoored ships near her join). In all nine languages. (The picked orders' words, 06b, went with the picking; the landing's, with the squads, Slice 03.)

- `fleet.follow` Your unmoored ships join you and fire by themselves

## life/lights/fighting/foes/grey-navy/grey-navy
The Grey Court navy's lines (./grey-navy.show.ts), in all nine languages: the cry the first time a patrol is seen and its hint (the helm's Missions keep it), the caption at later sightings, a ship limping home, a ship sunk, the Court's gunnery ("New: …", the dock card's Guns word), the Missions rows, and its ships' names on the health bar.

- `grey-navy.first` The Grey Court’s navy!
- `grey-navy.seen` A Grey Court patrol
- `grey-navy.hint` Their guns outrange yours. Bring your fleet, close in, and sink the frigates one at a time
- `grey-navy.mission` The Grey Court’s patrol: sink its frigates ({n} of {of})
- `grey-navy.mission-line` Sink the Grey Court’s ship of the line
- `grey-navy.limps-frigate` Their frigate limps home to mend
- `grey-navy.limps-line` Their ship of the line limps home to mend
- `grey-navy.sunk-frigate` Grey Court frigate sunk
- `grey-navy.sunk-line` Their ship of the line is sunk!
- `grey-navy.gunnery` New: Grey Court gunnery. +1 Guns for every ship that fought
- `grey-navy.frigate` Grey Court frigate
- `grey-navy.line` Grey Court ship of the line

## life/lights/fighting/foes/hulk/hulk
The hulk's lines (Fighting, orders 02a, 02c): her name over her, the word as she sinks (her timber floats), and the word as her timber is taken aboard (its Blocks). In all nine languages.

- `hulk.name` A burnt longship, adrift
- **New** `hulk.sunk` Sunk! Sail over the wood to pick it up. (was: Sunk. Her timber floats.)
- **New** `hulk.aboard` Wood aboard: {n} Blocks (was: Her timber aboard: {n} Blocks)

## life/lights/fighting/foes/iron-fleet/iron-fleet
The Iron Fleet's lines (./iron-fleet.show.ts), in all nine languages: the cry the first time it is seen, the caption at later sightings, a ship steaming home to mend, a ship sunk, and its ships' names on the health bar.

- `iron-fleet.first` The Iron Fleet! Ironclads under steam
- `iron-fleet.seen` An Iron Fleet squadron
- `iron-fleet.limps-ironclad` Their ironclad steams home to mend
- `iron-fleet.limps-turret` Their turret ship steams home to mend
- `iron-fleet.sunk-ironclad` Ironclad sunk!
- `iron-fleet.sunk-turret` Turret ship sunk!
- `iron-fleet.ironclad` Iron Fleet ironclad
- `iron-fleet.turret` Iron Fleet turret ship

## life/lights/fighting/foes/longship/longship
The raiders' longship's lines (Fighting, order 06a): its name over it (drawn by 06b). In all nine languages.

- `longship.name` Longship

## life/lights/fighting/foes/red-pair/red-pair
The Red Sails' raiders' lines (./red-pair.show.ts), in all nine languages: the cry the first time a pair is seen and its hint (the helm's Missions keep it), the caption at later sightings, a brig running and coming back, limping home, sunk, the pair beaten and its prize, the Red Sails' canvas ("New: …", the dock card's Sails word), a lookout's call, the Missions row, and the brigs' name on the health bar.

- `red-pair.first` Red Sails raiders!
- `red-pair.seen` A Red Sails pair
- **New** `red-pair.hint` They go for your stern, where you have no guns. Turn your side to them, and finish the hurt one before it gets away (was: They rake your stern, where your guns can’t bear. Turn your side to them, and sink a hurt one before it gets away)
- `red-pair.mission` Red Sails raiders: sink the pair ({n} of {of})
- **New** `red-pair.runs` Their brig runs off to patch itself up. It’ll be back (was: Their brig runs to patch its hull. It will be back)
- `red-pair.back` Their brig is coming back!
- `red-pair.limps` Their brig limps home, its mainmast gone
- `red-pair.sunk` Red Sails brig sunk
- `red-pair.beaten` The pair is beaten! Their prize chest floats out
- `red-pair.canvas` New: Red Sails canvas. +1 Sails for every ship that fought
- `red-pair.called` A lookout has called the Red Sails!
- `red-pair.brig` Red Sails brig

## life/lights/fighting/foes/sloop/sloop
The wreckers' sloop's lines (Fighting, order 05a): its name over it (drawn by 05b). In all nine languages.

- `sloop.name` The wreckers' sloop

## life/lights/fighting/guns/bow-chaser/bow-chaser
The bow chaser's words (Fighting, order 08a): its name, the word over the ringed foe when it fires, its price at the pier.

- `bow-chaser.name` Bow chaser
- `bow-chaser.fire` Fire the chaser
- `bow-chaser.price` Bow chaser · {n} gold

## life/lights/fighting/guns/long-gun/long-gun
The long gun's words (Fighting, orders 02a and 08a): its name, its price (its word to fire is the gun's own, gun.fire) at the pier.

- `long-gun.name` Long gun
- `long-gun.price` Long gun · {n} gold

## life/lights/fighting/guns/swivel/swivel
The swivel gun's words (Fighting, order 08a): its name, the word over the ringed foe when it fires, its price at the pier.

- `swivel.name` Swivel gun
- `swivel.fire` Fire the swivel
- `swivel.price` Swivel gun · {n} gold

## life/lights/fighting/harpooners/harpooners
The Harpooners' lines (./harpooners.show.ts, ./her-harpoon.show.ts), in all nine languages: a black sail seen, their horn, what to do the first time they lay a line, bite and hook on, what they take, how it ends, and the harpoon won from them.

- `harpooners.sail` A black sail
- `harpooners.horn` The Harpooners! They have seen you
- `harpooners.name` Harpooner
- `harpooners.aim` Turn out of the line!
- `harpooners.bite` They are hauling you in! Sail away and shoot the winch
- `harpooners.hook` They are boarding! Fire!
- `harpooners.rope` You cut the rope!
- `harpooners.parted` The rope snapped!
- `harpooners.winch` Their winch is broken!
- `harpooners.cut` You broke free!
- `harpooners.boarded` They took {n} gold and ran. Sink them to get it back
- `harpooners.towed` They took one of your ships! Your chart shows where
- `harpooners.freed` Your ship is free. Sail up to it and take it back
- `harpooners.back` Your ship is yours again
- `harpooners.lost` You lost them
- `harpooners.won` The Harpooners are beaten
- `harpooners.merchant` The Harpooners are after a merchant
- `harpooners.saved` The merchant is safe: +{n} gold
- `harpooners.robbed` They robbed the merchant
- `harpooners.mission` Beat the Harpooners
- `harpooners.hint` Turn out of their line, then fire
- `harpooners.captive` Win your ship back from the Harpooners
- `harpooners.captive-hint` It lies at the red mark on your chart
- `harpooners.captive-mark` Your ship, taken
- `harpooners.gift` New: Harpoon. Press F to hook a ship and haul it in
- `harpooners.throw` Harpoon
- `harpooners.aboard` Your crew boarded it: +{n} gold

## life/lights/fighting/helm-missions/helm-missions
The helm's Missions (./helm-missions.show.ts), in all nine languages: its title (the Missions card's own word) and what its tuck button says to a screen reader, put away and brought back.

- `helm-missions.title` Missions
- `helm-missions.tuck` Put the missions away
- `helm-missions.open` Show the missions

## life/lights/fighting/iron-city/iron-city
The siege of the Iron City's lines (./iron-city.show.ts), in all nine languages: her first sight of it and its hint, the four Missions with their hints, the city calling its ironclads, the boom going, the treasury and the iron plate when the Iron Light is lit.

- `iron-city.first` The Iron City!
- **New** `iron-city.first-hint` Its guns reach farther and hit harder than yours. Bring every ship you have, and come back as often as you need (was: Its guns outrange and outhit yours. Bring your whole fleet, and break it over many sorties)
- `iron-city.breach` Breach the outer wall: silence the gate towers ({n} of {of})
- `iron-city.breach-hint` The boom across the harbour mouth holds until both gate towers’ guns are down
- `iron-city.fleet` Sink the ironclads ({n} of {of})
- `iron-city.fleet-hint` A beaten ironclad steams home under the east wall to mend: catch it before it gets there
- `iron-city.inner` Silence the inner ring ({n} of {of})
- `iron-city.inner-hint` Sail in through the mouth: from the lagoon the inner ring is in your reach
- `iron-city.light` Light the Iron Light
- `iron-city.light-hint` Its foot is in the lagoon, inside the wall: sail there and press E
- `iron-city.boom` The boom is blown apart: the harbour lies open!
- `iron-city.called` A gun falls, and the city calls its ironclads to you
- `iron-city.treasury` The Iron City’s treasury floats out: sail through it
- `iron-city.plate` New: iron plate. Every ship of yours +1 Hull and +1 Guns
- `iron-city.ironclad` New ship: the ironclad
- `iron-city.ironclad-hint` Sail home: your shipyard can build it

## life/lights/fighting/kraken/kraken
The kraken's lines (./kraken.show.ts), in all nine languages: its cry as it rises (the helm's caption), the hand's few words over the nearest arm the first time, its head up, driven off, given up, the hide ("New: …", the dock card's Hull word), and the Missions row while it is up. (Fighting 18) Its health bar at the helm (its name, then its head alone), a ship of hers held (hers, or one of her fleet), and its ink over her aim.

- `kraken.up` Kraken!
- `kraken.hint` Shoot it: its head or its arms
- `kraken.head` Its head is up: shoot it!
- `kraken.won` The kraken is driven off
- `kraken.angry` Now it's angry!
- `kraken.fled` The kraken sinks back into the deep
- `kraken.hide` New: Kraken hide. +1 Hull for every ship that fought
- `kraken.mission` Drive off the kraken
- `kraken.card` Kraken
- `kraken.head-bar` The head
- `kraken.grab` It has your ship! Shoot that arm loose
- `kraken.grabbed` It has one of your ships! Shoot that arm loose
- `kraken.ink` Ink! You can't see your aim
- `kraken.shore` It won't follow you into the harbour
- `kraken.open` Open sea
- `kraken.safe` Safe waters
- `kraken.fleet` Bigger fleets draw krakens in open water
- `kraken.nospear` A kraken spear from the Shop drives one off at once
- `kraken.spear` Kraken spear ({n})
- `kraken.speared` Speared! The kraken is driven off

## life/lights/fighting/mate/away
(Fighting 32) What is said of her ships while they fight without her at the helm. `{ship}`: the ship's name.

- `fight-away.hurt` The {ship} is badly hurt
- `fight-away.hurt-first` Your boat is badly hurt
- `fight-away.lost` The {ship} has sunk
- `fight-away.lost-first` Your boat has sunk

## life/lights/fighting/powers/big-one/big-one
The Big One's words (Fighting, order 08a): its name and price on the powers' drawer.

- `big-one.name` The Big One
- `big-one.price` The Big One · {n} gold

## life/lights/fighting/powers/bomb/bomb
The bomb's words (Fighting, order 08a): its name and price on the powers' drawer.

- `bomb.name` Bomb
- `bomb.price` Bomb · {n} gold

## life/lights/fighting/powers/fog/fog
Fog's words (Fighting, order 08a): its name and price on the powers' drawer, and where it may be put.

- `fog.name` Fog
- `fog.price` Fog · {n} gold
- `fog.mark` Put the fog on the water

## life/lights/fighting/powers/lightning/lightning
Lightning's words (Fighting, order 08a): its name and price on the powers' drawer.

- `lightning.name` Lightning
- `lightning.price` Lightning · {n} gold

## life/lights/fighting/powers/wave/wave
The wave's words (Fighting, order 08a): its name and price on the powers' drawer, and how it is drawn.

- `wave.name` Wave
- `wave.price` Wave · {n} gold
- `wave.mark` Draw the wave on the water

## life/lights/fighting/raiders/gold-thieves/gold-thieves
The gold thieves' lines (Fighting 07a): the sighting of their skiff. In all nine languages.

- `gold-thieves.coming` Thieves! A skiff off the shore by the {piece}.
- `gold-thieves.comingEmpty` Thieves! A skiff off the empty shore.

## life/lights/fighting/raiders/red-sails/red-sails
The Red Sails' lines (Fighting 07a): their war horn's line as the red longships are sighted. In all nine languages.

- `red-sails.coming` The Red Sails are coming: {n} ships off the shore by the {piece}.
- `red-sails.comingEmpty` The Red Sails are coming: {n} ships off the empty shore.

## life/lights/fighting/raiders/torchmen/torchmen
The torchmen's lines (Fighting 07a): the sighting, the same words as 03a's bell line. In all nine languages.

- `torchmen.coming` Raiders! Striped sails off the shore by the {piece}.
- `torchmen.comingEmpty` Raiders! Striped sails off the empty shore.

## life/lights/fighting/serpent/serpent
The serpent's lines (./serpent.show.ts), in all nine languages: its cry as it rises, the few words said the first time it makes each attack (the helm's caption), when to hit it, what it leaves, and its Missions row.

- `serpent.up` Sea serpent!
- `serpent.name` Sea serpent
- `serpent.lunge` Turn out of its way!
- `serpent.coil` Sail out through the gap!
- `serpent.dive` Keep moving!
- `serpent.tail` Sail clear of its tail!
- `serpent.head` It is tired: fire at its head!
- `serpent.caught` It has your ship! Hit it three times
- `serpent.won` The sea serpent is beaten
- `serpent.fled` The sea serpent slips back into the deep
- `serpent.scale` New: Serpent figurehead. Your ship turns faster
- `serpent.mission` Beat the sea serpent
- `serpent.hint` Dodge, then fire at its head

## life/lights/fighting/target/target
Her fleet's target (Fighting 17): the one line that teaches T, said once in a game the first time her ships fight beside her, and the helm's keys line with her fleet out (the gun's own line, ../../sea/acts/gun.lines.ts, with "T target" in it and "mouse aims" left out: the crosshair shows it; one line at 1024 × 700). In all nine languages.

- `target.teach` Press T over a ship: your fleet fires on it
- `target.keys` W sail · S back · A/D steer · click fires · T target · Esc leave

## life/lights/fighting/towers/towers
The lookout towers' words (World 11), in all nine languages: a tower's name on the map by its people, the hint the first time one sees her, "Tower taken", the pay chest, and the Missions' row with its hint (Fighting 15: the helm's Missions keep it).

- `towers.red-sails` Red Sails lookout
- `towers.grey-court` Grey Court lookout
- `towers.seen` A lookout tower has seen you! Blast its guns to take it.
- `towers.taken` Tower taken
- `towers.chest` Three towers taken: the watch’s pay chest floats out.
- `towers.mission` Take the lookout tower
- `towers.mission-n` Take lookout towers ({n} of {of} for a pay chest)
- `towers.hint` Blast its guns to take it

## life/lights/fighting/town-attack/town-attack
The words of an attack from the sea on her town (Fighting 30), in all nine languages: at the top of the screen as it is seen (`seen-`), while it lasts (`on-`), and how it ended; the Missions row and its hint; the ships' names on the health bar. (Fighting 34) Her gold: their boat ashore, taken, won back or gone, and how safe it is (the gold's card).

- `town-attack.seen-shelling` Red Sails off your harbor!
- `town-attack.seen-night` Black sails in the fog!
- `town-attack.seen-siege` The Red Sails’ armada is here!
- `town-attack.on-shelling` They are firing on your town!
- `town-attack.on-night` They are burning your town!
- `town-attack.on-siege` Your town is under siege!
- `town-attack.on-great` Their great ship is coming!
- `town-attack.beaten` You beat them off! Nothing is broken
- `town-attack.beaten-broken` You beat them off! {n} broken: mend them
- `town-attack.over` They sail away. {n} broken: mend them
- `town-attack.see` See
- `town-attack.home` Sail home
- `town-attack.do-shelling` Defend your harbor
- `town-attack.do-night` Defend your town from the night raiders
- `town-attack.do-siege` Break the siege
- `town-attack.hint-shelling` Sink them with your ship and fleet, or fire a Cannon yourself
- `town-attack.hint-night` Sink the black sloops before they burn more. Towers and Cannons fire by themselves
- `town-attack.hint-siege` Sink their great ship and the rest will run
- `town-attack.brig` Red Sails brig
- `town-attack.sloop` Black sloop
- `town-attack.great` The armada’s great ship
- `town-attack.on-boat` Their boat is coming ashore for your gold!
- `town-attack.on-rob` They are robbing you!
- `town-attack.on-loot` They took {gold} gold! Sink them to get it back.
- `town-attack.loot-won` You sank them! Your {gold} gold is back
- `town-attack.loot-lost` They got away with {gold} gold
- `town-attack.loot-folk` Your people drove them off! Your gold is safe
- `town-attack.do-loot` Get your {gold} gold back
- `town-attack.hint-loot` They are slower than your ship. Sink them before they reach the open sea
- `town-attack.longship` Raiders’ longship
- `town-attack.safe` How safe is your gold?
- `town-attack.safe-none` Nothing guards your gold. Most raiders would get away with it.
- `town-attack.safe-poor` Poorly guarded. Raiders would often get away with it.
- `town-attack.safe-fair` Well guarded. Raiders would sometimes get away with it.
- `town-attack.safe-good` Very well guarded. Raiders would rarely get away with it.
- `town-attack.safe-next-cannon` A Cannon by the harbor would help most.
- `town-attack.safe-next-tower` A Tower would help most.
- `town-attack.safe-next-wall` Walls between the shore and your buildings would help most.
- `town-attack.safe-by` Guarding it: {what}
- `town-attack.safe-cannon` Cannons {n}
- `town-attack.safe-tower` Towers {n}
- `town-attack.safe-wall` Walls {n}
- `town-attack.safe-ship` armed ships in harbor {n}
- **New** `town-attack.seen-revenge` {town} is back for revenge!
- **New** `town-attack.on-revenge` {town} is firing on your town!
- **New** `town-attack.do-revenge` Fight off the ships from {town}
- **New** `town-attack.hint-revenge` Sink them and you are even
- **New** `town-attack.by-ship` Ship from {town}
- **New** `town-attack.ally` {town} sent a ship to help you!

## life/lights/fighting/town-ships/town-ships
(Fighting 19) What is said when her guns strike a ship that is no enemy: a town's (its name is `{town}`), or her own.

- **New** `town-ships.wary` {town}: “Hey, that’s our ship!” They don’t trust you now. (was: {town} turns wary of you: you fired on its ship)
- **New** `town-ships.hit` {town}: “Stop shooting our ship!” (was: You fired on {town}’s ship again)
- **New** `town-ships.sunk` {town}: “You sank our ship!” Don’t expect their trader for a long while. (was: You sank {town}’s ship. Its trader will not call for a long while)
- **New** `town-ships.own` Oops, that was your own ship! (was: You hit your own ship!)

## life/lights/fighting/wonder-fights/cathedral/cathedral
The Drowned Cathedral's few words (./cathedral-fight.show.ts), in all nine languages: its bells toll, what the light asks, a wrong bell, the ghost boats, the choir and its song, the verses; its Missions row; what holds its light.

- `cathedral.name` The Drowned Cathedral
- `cathedral.wake` The drowned bells toll! Sail in
- `cathedral.show` Watch the light: ring the bells in its order
- `cathedral.wrong` Not that bell! Watch again
- `cathedral.boats` Ghost boats! Sink them or steer clear
- `cathedral.choir` The drowned choir rises! Fire at them
- `cathedral.song` Their song pulls you in: sail away!
- `cathedral.two` A verse is sung! Two to go
- `cathedral.one` A verse is sung! One to go
- `cathedral.won` The Drowned Cathedral is at peace!
- `cathedral.mission` Sing the cathedral’s three verses
- `cathedral.in` Sail in where the pillars fell
- `cathedral.ring` Sail close to the bells, in the light’s order
- `cathedral.fire` Fire at the drowned singers
- `cathedral.held` Its choir guards it: sail in and sing three verses first

## life/lights/fighting/wonder-fights/colossus/colossus
The Colossus's few words (./colossus.show.ts), in all nine languages: it wakes, what to do the first time each blow comes, how many chains are left, it is free; its Missions row; what holds its light. (`{n}` chains left.)

- `colossus.name` The Colossus
- `colossus.wake` The Colossus wakes!
- `colossus.slam` Keep moving!
- `colossus.sweep` Sail out of its way!
- `colossus.stamp` A wave! Turn your bow to it
- `colossus.ball` Fire at the ball: break its chain!
- `colossus.two` A chain breaks! Two left
- `colossus.one` A chain breaks! One left
- `colossus.free` The Colossus is free!
- `colossus.mission` Break the Colossus’s three chains
- `colossus.hint-ball` Dodge the ball, then fire at it
- `colossus.hint-under` Sail under it: fire at its ankle chains
- `colossus.held` It is chained: break its chains first

## life/lights/fighting/wonder-fights/floating-isles/floating-isles
The Floating Isles' few words (./floating-isles-fight.show.ts), in all nine languages: the gliders go up, what to do the first time each raid comes, an isle comes down, how many more; its Missions row; what holds its light.

- `isles.name` The Floating Isles
- `isles.wake` The isles send up their gliders!
- `isles.row` Bombs! Sail out from under them
- `isles.ring` Out through the gap!
- `isles.low` They’re low: shoot them down!
- `isles.falls` It’s coming down! Bow to the wave
- `isles.two` An isle is down! Two to go
- `isles.one` An isle is down! One to go
- `isles.won` The Floating Isles give in!
- `isles.mission` Bring down three of the isles
- `isles.hint` Fire at a chain where it meets the sea
- `isles.held` Their gliders guard it: bring three isles down first

## life/lights/fighting/wonder-gifts/gifts
The wonders' gifts in words (Fighting 31, 33), in all nine languages: each item's name and what it does and costs, and the card it comes with; the isle ship's name, her two-word role and what she is for; the Colossus's fist; what is said as each is given; the Almanac's row; the isle's aim at the helm. Owner: Fighting.

- `gift.living-heart` Living Heart
- `gift.living-heart-what` Your ship mends herself at sea, even under fire. It makes her slower
- `gift.drowned-bell` Drowned Bell
- `gift.drowned-bell-what` Its toll makes foes near you miss. Her hull is thinner
- `gift.fit` Fit it
- `gift.later` Later
- `gift.too-small` Only a cog or bigger can carry it.
- `gift.to-store` Keep it in the store
- `gift.slot` A giant’s item · one a ship
- `gift.dock` At a dock only
- `gift.isleship` Isle ship
- `gift.role-isleship` Drops bombs
- `gift.for-isleship` No guns: her little isle flies out, drops one bomb and is wound back in
- `gift.fist` Bronze fist
- `gift.fist-what` Sail straight into a foe: one great blow. Then it must cool
- `gift.fist-cast` It went down with its ship. Cast it again
- `gift.fist-on` On {ship}
- `gift.won-cathedral` The Drowned Bell is afloat: sail through it
- `gift.won-floating-isles` The Isles let down a ship for you, with an isle of her own
- `gift.won-world-tree` The World Tree’s heart is afloat: sail through it
- `gift.won-colossus` The Colossus gives you its fist, for the bow of a big ship
- `gift.fist-waits` The fist waits: put it on a frigate, a galleon or an ironclad from her card
- `gift.almanac` Gifts of the wonders
- `gift.from` Win {place}
- `gift.aim` Fire to send the isle over it
- `gift.winding` Winding the isle back in
- `gift.put` Put on
- `gift.off` Take off

## life/lights/fighting/wreckage/wreckage
Wreckage's line (Slice 02, item 3): said as she sails through it, its gold. In all nine languages.

- `wreckage.took` +{n} gold

## life/lights/films/films
The films' few words (Slice 06), in all nine languages.

- `films.skip` Any key to skip
- `films.skip-tap` Tap to skip
- `films.almanac` Seen at sea
- `films.storm` Storm
- `films.iron-fleet` The Iron Fleet

## life/lights/home/bread/bread
(Slice 04e) The bread chain's notes, one plain step at a time (src/ui/lights/guide/half-hour.ts), and the mission's line. Nine languages; the pieces by their names on the bar (Garden, Mill, House), the squares as the other notes say them ("the pale squares").

- `bread.field` Bake bread for your stall. First plant a field: four squares for one Block. Pick the Garden.
- `bread.field-put` Lay the Garden on the pale squares: four squares for one Block.
- `bread.mill` Build a windmill beside your field: it grinds the wheat. Pick the Mill.
- `bread.mill-put` Set the Mill on the pale square beside your field.
- `bread.bakery` Build a bakery: a House right beside the windmill. Pick the House.
- `bread.bakery-put` Set the House on the pale square beside the windmill: it bakes the flour into bread.
- `bread.sold` Your stall sells bread now. A loaf pays more than an apple.
- `bread.log` Bake bread for your stall

## life/lights/home/first-shape/first-shape
The first two shapes' names, written on the ground beside them and in the almanac: in all nine languages.

- `first-shape.beside` Long house
- `first-shape.top` Tall house

## life/lights/lighthouses/chain
The lights' own lines (Lighthouses), in all nine languages: their names, by number (`chain.name-1` Firstlight … `chain.name-11` the Great one, `chain.name-12` … `chain.name-21` the wonders' in the chart's order); the one word at a won light ("Light it", E does it); what stands in the way (the wonders the Great one still wants, a wonder's guns); how many are lit; the Missions' goal ("Light Wreckers' Rock"); and travel between lit lights on the map. A light with its own way of being held says it in its own folder's lines. `nameOf` and `lighthouseName` (./chain.ts) say a name.

- `chain.name-1` Firstlight
- `chain.name-2` The Dry Lamp
- `chain.name-3` The Fallen Tower
- `chain.name-4` Wreckers' Rock
- `chain.name-5` The Mole Light
- `chain.name-6` The Red Fort
- `chain.name-7` The Iron Wall
- `chain.name-8` The Anchorage
- `chain.name-9` The Sealed Light
- `chain.name-10` The Gate
- `chain.name-11` The Great Lighthouse
- `chain.name-12` The World Tree
- `chain.name-13` The Upside-Down City
- `chain.name-14` The Drowned Cathedral
- `chain.name-15` The Sky Village
- `chain.name-16` The Babel Spire
- `chain.name-17` The Sea Wall
- `chain.name-18` The Star Fortress
- `chain.name-19` The Colossus
- `chain.name-20` The Floating Isles
- `chain.name-21` The Iron City
- `chain.light` Light it
- `chain.asleep` Light {need} wonders to wake it
- `chain.wakes` The Great Lighthouse wakes
- `chain.count` {lit} of {need}
- `chain.guns` Its guns hold it
- `chain.goal` Light {name}
- `chain.travel` Travel here
- `chain.travel-fight` Not in a fight

## life/lights/lighthouses/fallen-tower/fallen-tower
The Fallen Tower's lines, in all nine languages: what holds it (it lies in pieces), and the act at the helm that puts it up again, with its price. Its name is the lights' (../chain.lines.ts).

- `fallen-tower.held` It lies in pieces: raise it
- `fallen-tower.raise` Raise it: {gold} gold

## life/lights/lighthouses/powers
What each light gives, in about five words, in all nine languages (Lighthouses 10): said once under its picture as the light is lit (./lighting.show.ts), and on its card on the map. `power.<id>`: src/empire/lights/lighthouses/powers.ts.

- `power.chart` Your chart fills in wider
- `power.travel` Travel between lights you lit
- `power.watch` Enemies show on your chart
- `power.mend` Your ships mend at sea
- `power.calm` Rough seas go gentle
- `power.lamp` Your lamp shines farther
- `power.wind` The wind follows your ships
- `power.range` Your guns reach farther
- `power.walls` Your town’s cannons fire faster
- `power.shot` Your guns hit harder
- `power.guard` Raiders come half as often
- `power.scout` You see far-off places sooner
- `power.iron` Every hull is stronger
- `power.dawn` The light is back

## life/lights/lighthouses/red-fort/red-fort
The Red Fort's lines, in all nine languages: its tag while the fort stands (said over the beacon as she nears it, ./red-fort.show.ts: their longships afloat, 08b). Its name is the lights' (../chain.lines.ts).

- `red-fort.ships` Sink their longships: {n} left

## life/lights/lighthouses/wreckers-rock/wreckers-rock
Wreckers' Rock's line, in all nine languages: what holds it while their ship floats unbeaten (its tag over the tower as she nears it, ./wreckers-rock.show.ts; the Missions and its card say it too). Its name is the lights' (../chain.lines.ts).

- `wreckers-rock.guarded` Their ship guards it

## life/lights/nations/red-sails/red-sails
The Red Sails' line, in all nine languages: told once, large, the moment they notice the player's light. (Named `nation-red-sails`: `red-sails` is her raider's, src/life/lights/fighting/raiders/red-sails.)

- **New** `nation-red-sails.noticed` The Red Sails have spotted you. Keep a gun loaded! (was: The Red Sails have seen your light)

## life/lights/places/fishing-village/fishing-village
A fishing village's words (World 07): the word at its pier and its headman's lines, picked by seed.

- **New** `fishing-village.tag` Say hello (was: Call in)
- **New** `fishing-village.headman-1` The headman: “A boat! We thought nobody was coming. Here, this is for you.” (was: The headman: “A boat out of the dark! We had stopped looking. Take this, for the light you carry.”)
- **New** `fishing-village.headman-2` The headman: “No fish for weeks, and then you turn up! Must be good luck. Have this.” (was: The headman: “The nets came up empty since the lights went out. You are welcome here.”)
- **New** `fishing-village.headman-3` The headman: “You look hungry. Eat! Then go and light the World Tree, it’s far too dark out there.” (was: The headman: “Sit, eat, then go on. Someone has to reach the Tree.”)

## life/lights/places/greenhaven/greenhaven
Greenhaven's words (World 07): the word at its quay and the reeve's lines, picked by seed.

- **New** `greenhaven.tag` Say hello (was: Call at the quay)
- **New** `greenhaven.reeve-1` The mayor: “Welcome to Greenhaven! Take this. And if you can light the World Tree, we’d love that.” (was: The reeve: “Welcome to Greenhaven. Take this, and light the Tree for us.”)
- **New** `greenhaven.reeve-2` The mayor: “A visitor! We’ve been saving this for one. It’s yours.” (was: The reeve: “The river still runs, and so do we. Greenhaven’s gift to you.”)
- **New** `greenhaven.reeve-3` The mayor: “A real captain! Have this. The World Tree’s been dark for ages, if you fancy a job.” (was: The reeve: “A captain! The Tree has been dark too long. Whatever you need, ask.”)

## life/lights/places/lone-house/lone-house
A lone house's words (World 07): the word at its door and the hermit's lines, picked by seed.

- `lone-house.tag` Knock
- **New** `lone-house.hermit-1` The hermit: “Try {place}. Nobody’s been in years, so it’s all still there.” It’s on your map now. (was: The hermit: “Out past here lies {place}. Nobody has been there in years.” It is on your map.)
- **New** `lone-house.hermit-2` The hermit: “Looking for something? {place}. There, I drew it on your map. Mind the ink.” (was: The hermit: “Something near? {place}. I drew it on your map.”)
- **New** `lone-house.hermit-3` The hermit: “The gulls come back from {place} very fat. I’d go and look.” It’s on your map now. (was: The hermit: “The gulls go to {place} and come back fat. Try there.” It is on your map.)
- **New** `lone-house.none` The hermit: “That’s everything I know. You’ve been everywhere! Go and light the World Tree.” (was: The hermit: “I have told you all I know. Go on to the Tree.”)

## life/lights/places/outpost/outpost
An outpost's words (World 08): its tag on the map, and the line said once as she first comes near (../guarded.show.ts).

- `outpost.tag` Red Sails outpost
- **New** `outpost.near` {name}, a Red Sails outpost. Knock out its guns, sink its sloop, and it’s yours. (was: {name}: a Red Sails outpost. Silence its guns and sink its sloop, and it is yours.)

## life/lights/places/raider-camp/raider-camp
A raider camp's words (World 08): its tag on the map, and the line said once as she first comes near (../guarded.show.ts).

- `raider-camp.tag` Raiders’ camp
- **New** `raider-camp.near` {name}, where raiders hide. Sink their longships and their loot is yours. (was: {name}: a raiders’ camp. Sink their longships and their stash is yours.)

## life/lights/places/red-harbour/red-harbour
Red Harbour's words (World 08): the word at its pier and the harbourmaster's lines, shut till the Red Gate is hers (`shut`), open after (`open-1` to `open-3`, picked by seed): src/life/lights/sea/acts/place.act.ts.

- **New** `red-harbour.tag` Talk to the harbourmaster (was: Hail the harbourmaster)
- **New** `red-harbour.shut` The harbourmaster: “Sorry, captain. The Red Gate won’t let us take strangers. Beat the Gate, and I’ll save you a spot.” (was: The harbourmaster: “No berth for a stranger while the Red Gate flies their flag. Take the Gate, and the boom is open to you.”)
- **New** `red-harbour.open-1` The harbourmaster: “You beat the Red Gate! Tie up anywhere you like, captain.” (was: The harbourmaster: “The Red Gate is yours, so Red Harbour is too. Berth where you like, captain.”)
- **New** `red-harbour.open-2` The harbourmaster: “Come in, come in! Nobody here liked that Gate anyway.” (was: The harbourmaster: “Through the boom, captain. The market is open and nobody here liked the Gate anyway.”)
- **New** `red-harbour.open-3` The harbourmaster: “Red sails, your sails, who cares? A ship’s a ship. Welcome!” (was: The harbourmaster: “Red sails or yours, a harbour wants ships. Welcome in.”)

## life/lights/places/reef/reef
A reef's words (World card K1): said once, the first time its rock holds her boat.

- **New** `reef.aground` {name}. Ouch, that scraped! No harm done, and there’s a way through. (was: {name}: rock under her keel. No harm done, and there is a way through.)

## life/lights/places/regions/greenwood
The Greenwood's names (World 07): the region's and its places', keyed by the region table's ids (src/world/big/regions/greenwood.region.ts). Shown on the map and on the word of a place that does something; (World 08) `.hers` said at the top when the region is hers (its wonder lit: @/empire/lights/places/territory.ts).

- `greenwood.name` the Greenwood
- `greenwood.hers` The Greenwood is yours.
- `greenwood.greenhaven` Greenhaven
- `greenwood.alder-cove` Alder Cove
- `greenwood.mill-landing` Mill Landing
- `greenwood.charcoal` the Charcoal Burner’s
- `greenwood.timber-barge` the Timber Barge
- `greenwood.fern-isle` Fern Isle
- `greenwood.mossback` Mossback
- `greenwood.old-sawmill` the Old Sawmill
- `greenwood.green-stones` the Green Stones
- `greenwood.fallen-watch` Fallen Watch
- `greenwood.otter-reef` Otter Reef
- `greenwood.gull-arch` the Gull Arch

## life/lights/places/regions/red-sails-waters
The Red Sails' Waters' names (World 08): the region's and its places', keyed by the region table's ids (src/world/big/regions/red-sails-waters.region.ts). `.hers` is said at the top when the region is hers (the Star Fortress lit and every outpost taken: @/empire/lights/places/territory.ts).

- `red-sails-waters.name` the Red Sails’ Waters
- `red-sails-waters.hers` The Red Sails’ Waters are yours.
- `red-sails-waters.red-harbour` Red Harbour
- `red-sails-waters.red-gate` the Red Gate
- `red-sails-waters.cinder-point` Cinder Point
- `red-sails-waters.tallow-rock` Tallow Rock
- `red-sails-waters.ember-watch` Ember Watch
- `red-sails-waters.ash-watch` Ash Watch
- `red-sails-waters.scorch-bay` Scorch Bay
- `red-sails-waters.rust-cove` Rust Cove
- `red-sails-waters.burnt-galley` the Burnt Galley
- `red-sails-waters.cinnabar` Cinnabar
- `red-sails-waters.exiles-hut` the Exile’s Hut

## life/lights/places/regions/stilt-shallows
The Stilt Shallows' names (World 15): the region's and its places', keyed by the region table's ids (src/world/big/regions/stilt-shallows.region.ts). Shown on the map and on the word of a place that does something; `.hers` said at the top when the region is hers (its wonder lit: @/empire/lights/places/territory.ts).

- `stilt-shallows.name` the Stilt Shallows
- `stilt-shallows.hers` The Stilt Shallows are yours.
- `stilt-shallows.pelican-key` Pelican Key
- `stilt-shallows.driftwood-house` the Driftwood House
- `stilt-shallows.sunk-schooner` the Sunken Schooner
- `stilt-shallows.gull-key` Gull Key

## life/lights/places/ruin/ruin
A ruin's words (World 07): the relic on its plinth.

- `ruin.tag` Take the relic
- **New** `ruin.relic` A green glass lamp! A bit dusty, but worth a lot. (was: On the plinth, a lamp of green glass. Someone kept it lit here, once.)

## life/lights/places/shrine/shrine
A ring of stones' words (World 07).

- `shrine.tag` Touch the stones
- **New** `shrine.stones` The stones are warm, and there are coins for lost sailors. That’s close enough! (was: The stones are warm. Coins lie at their feet, left for the lost.)

## life/lights/places/small-island/small-island
A small island's words (World 07): its hidden chest.

- `small-island.tag` Open the chest
- **New** `small-island.chest` A chest under the roots! Whoever hid it isn’t coming back. (was: A chest under the roots, sealed with tar.)

## life/lights/places/stack/stack
A sea arch's words (World card K2): said once a visit as her boat passes under it (./stack.show.ts).

- **New** `stack.under` {name}, right over your head! Mind the mast. (was: Under {name}. The water goes still, and gulls call from the rock overhead.)

## life/lights/places/trading-post/trading-post
A trading post's words (World 07): its offer, the chart bought.

- **New** `trading-post.tag` Buy the map · {gold} gold (was: Buy the chart · {gold} gold)
- **New** `trading-post.offer` The trader: “Every island round here, on one map! Come back with {gold} gold.” (was: The trader: “Every cove and stone of these waters, on one chart. {gold} gold.”)
- `trading-post.bought` Every place in {region} is on your map

## life/lights/places/watchtower/watchtower
A fallen watchtower's words (World 07); (World 08) an armed one's tag on the map and the line said once as she first comes near (../guarded.show.ts).

- `watchtower.tag` Search the tower
- **New** `watchtower.said` Good stone, and somebody’s purse! They left in a hurry. (was: Cut stone, and a purse in the rubble. The watch left in a hurry.)
- `watchtower.armed` Armed watchtower
- **New** `watchtower.armed-near` {name}, and it has a gun. Knock the gun out and grab what floats out. (was: {name}: an armed watchtower. Blast its gun and its stores float out.)

## life/lights/places/wreck/wreck
A wrecked barge's words (World 07).

- `wreck.tag` Salvage the barge
- **New** `wreck.said` Good oak planks! They’ll do nicely for your town. (was: Oak planks, still sound. She went down with a load of timber.)

## life/lights/raid/mending/mending
The words of mending what an attack broke (Fighting 30), in all nine languages: the word at the top, a building's tag, the Missions row, and Automend.

- `mending.broken` {n} broken
- `mending.all` Mend all
- `mending.free` Free
- `mending.todo-one` Mend: {name}
- `mending.todo` Mend your town: {n} broken
- **New** `mending.pier` Traders can’t land until you mend the pier (was: No trader comes till the pier is mended)
- `mending.short` Not enough for all of it. The rest waits
- `mending.auto` Automend
- `mending.auto-what` Your builders mend what breaks by themselves, for the usual price
- `mending.on` On
- `mending.off` Off

## life/lights/raid/raid
The raid's lines (Fighting 03a), in all nine languages: the warning, the bell's line naming the shore, the end line (what was saved, then what was lost; `sayRaidEnd` in ./ledger.ts puts it together), and Mend refused while raiders are here. `{piece}` is a building's name in the player's language.

- **New** `raid.warns` {town} says raiders are about. Watch your shore! (was: {town} warns: raiders are out.)
- `raid.sails` Raiders! Striped sails off the shore by the {piece}.
- `raid.sailsEmpty` Raiders! Striped sails off the empty shore.
- `raid.beatenOff` Beaten off: {what}.
- `raid.shipsSunk` {n} ships sunk
- `raid.inSea` {n} raiders in the sea
- `raid.drivenBack` {n} parties driven back
- `raid.and` {a}, {b}
- `raid.neverReached` They never reached the {piece}.
- `raid.burnt` Burnt: {n} buildings.
- `raid.taken` Taken: {gold} gold.
- `raid.nothingLost` Nothing lost.
- `raid.mendHow` Mend: Tools, Mend, tap the ruin.
- `raid.mendLater` Mend once the raiders are gone.
- `raid.join` {a} {b}

## life/lights/sea/acts/acts
The acts' own words (Sea, order 04), written above the ringed thing at the helm: in all nine languages. (Salvage, Mend, Pick it up and "Relight · {gold} gold" are the shared files' lines already.)

- `acts.no-light` Needs a light near
- `acts.net` Cast the net
- `acts.net-done` Fished out for today

## life/lights/sea/acts/gun
The ship's gun's words (Fighting, order 02a): the word over the ringed foe at the helm, and the fall of a ball; (Fighting 10b) the keys' line at a helm, said once: with a gun aboard, and without (10c: one short line at 1024 wide in every language; 10d: the mouse aims and looks, a click fires, Esc frees the mouse, still one line at 1024 × 700, the armed German widest at 494 px of 512; Sea 31: S backs her, Esc leaves). In all nine languages.

- `gun.fire` Fire
- `gun.loading` Loading
- `gun.none` No gun
- `gun.side` Turn her side
- `gun.keys` W sail · S back · A/D steer · click fires · Esc leave
- `gun.keys-unarmed` W sail · S back · A/D steer · mouse looks round · Esc leave

## life/lights/sea/acts/towns
The towns' acts at sea (Neighbours 03; joining, 05): the words over her pier, and the logbook's stops for a town, in all nine languages. (A town's name is a proper name, never translated; a good's name is the shared one.)

- **New** `towns.hail` Talk to {town} (was: Hail {town})
- **New** `towns.join` Ask {town} to join you: {gold} gold (was: Ask {town} to join: {gold} gold)
- `towns.join-short` Not enough gold yet
- **New** `towns.yours` {town} is with you now! (was: {town} is yours)

## life/lights/sea/boatyard/special
What F does at the helm of one of the Boatyard's boats (Sea 43), a word or two over what it is done to. All nine languages. Owner: Sea.

- `special.tow` Tow her
- `special.loose` Let go
- `special.lift` Raise her
- `special.lifting` Raising her
- `special.light` Light her
- `special.dive` Dive
- `special.surface` Surface · {n} s

## life/lights/sea/chart/chart
The helm's small chart's words (Sea 26): the letter for north, written inside its rim where north lies; (World 16) home's name beside its house there and on the map (the glossary's "Home (the first island)"). (Look 04) `open`: a phone's chart's name for a screen reader; (Home 31) the world map at the helm, and the ship menu's button. In all nine languages.

- `chart.north` N
- `chart.home` Home
- `chart.open` Map
- `chart.shut` Close the map
- `chart.how` Wheel: nearer or further · Drag: move · M: close
- `chart.how-touch` Drag to move it, two fingers for nearer
- `chart.ships` Your ships

## life/lights/sea/firstboat
(Sea 16) The first boat: the hammer's tag with its price, and how much gold is short; a mend clicked short of gold shakes, no line (the note says how much). (Sea 46) `sail`: the one line of her first helm, gone as she first sails. Nine languages; the names are docs/empire/glossary.md's.

- `firstboat.mend-tag` Mend {gold}
- `firstboat.mend-short-tag` Mend {gold} · {short} short
- `firstboat.sail` W to sail

## life/lights/sea/fishing/fishing
Fishing's words (Life 01), in all nine languages: the Missions row at the first shoal and its hint, the lines said when she cannot fish (no net, too fast), and the catch on the sea's paper pill.

- `fishing.row` Fish here: sail slowly through the shoal
- `fishing.hint` Let go of W as you cross it: the net comes up full, and pays gold
- `fishing.row-nets` Fish here: sail through the shoal
- `fishing.hint-nets` Both nets come up full as you cross it, and pay gold
- `fishing.no-net` You need a fishing net: right-click your ship, then Shop
- `fishing.slower` Too fast for the net: ease off and sail slowly through
- `fishing.cod` Cod: +{gold} gold
- `fishing.mackerel` Mackerel: +{gold} gold
- `fishing.snapper` Snapper: +{gold} gold
- `fishing.tuna` Tuna: +{gold} gold

## life/lights/sea/hostile/rough-sea/rough-sea
Rough water's and the storms' lines (./rough-sea.show.ts), in all nine languages: rough water met, the storm coming, the Missions row while she is in one and its hint (which way clear water lies from her bow), lightning on a ship of hers, and the storm passed.

- `rough-sea.rough` Rough seas: she is heavy to steer
- `rough-sea.coming` Watch out: a storm is coming
- `rough-sea.mission` Get out of the storm
- `rough-sea.out.ahead` Clear water lies ahead
- `rough-sea.out.port` Clear water lies to port
- `rough-sea.out.starboard` Clear water lies to starboard
- `rough-sea.out.astern` Clear water lies astern
- `rough-sea.struck` Lightning struck your ship!
- `rough-sea.struck-fleet` Lightning struck one of your ships!
- `rough-sea.passed` The storm is behind you

## life/lights/sea/hostile/whirlpool/whirlpool
The whirlpools' lines (./whirlpool.show.ts), in all nine languages: each one's name, the warning the first time she sees one, the Missions row and its hint while she is near one, and what it did (her ship dragged under, one of her fleet caught or taken).

- `whirlpool.name.maw` The Maw
- `whirlpool.name.kettle` The Kettle
- `whirlpool.name.spindle` The Spindle
- `whirlpool.name.throat` The Throat
- `whirlpool.seen` {name}, a whirlpool: keep well clear
- `whirlpool.mission` Keep clear of the whirlpool
- `whirlpool.hint` Its current drags ships round and in. Sail hard away from the eye
- `whirlpool.lost` The whirlpool dragged your ship under
- `whirlpool.caught` The whirlpool has one of your ships! Sail clear and she can follow
- `whirlpool.taken` The whirlpool took one of your ships

## life/lights/sea/landfall
Landfall's words (Sea, order 04): what a click on ground still under the mist is answered with, in the world.

- `landfall.light-first` Light it first

## life/lights/sea/life/sealife
The sea's life's few words (Life 01), in all nine languages: the first dolphins greeted (a said line, and a Missions row while they are with her: she sails quicker with them, Sea 36), and the first whale named.

- `sealife.dolphins` Dolphins! Ride with them
- `sealife.dolphins-row` Dolphins speed her along
- `sealife.dolphins-hint` You sail faster with them. Hold a steady course and they stay longer
- `sealife.whale` A whale, blowing off her side

## life/lights/sea/met/castaways/castaways
The castaways' lines: the act's word over the raft, and the sea's paper pill as they come ashore at the home pier. In all nine languages.

- `castaways.take` Take them aboard
- `castaways.ashore` Castaways ashore: {n} new settlers

## life/lights/sea/met/crab/crab
The few words of the crab (Sea 36), in all nine languages.

- `crab.up` A giant crab: shoot when its claws go up
- **New** `crab.clang` Clang! Straight off the shell (was: It rings off the shell)

## life/lights/sea/met/driftwood/driftwood
Driftwood's one line, on the sea's paper pill as the log is picked up: in all nine languages.

- `driftwood.found` Driftwood: {n} blocks

## life/lights/sea/met/ghost-ship/ghost-ship
The few words of the ghost ship (Sea 36), in all nine languages.

- `ghost-ship.up` A ghost ship: it is only there when it fires

## life/lights/sea/met/jellies/jellies
The few words of the jellies (Sea 36), in all nine languages.

- `jellies.up` Lantern jellies: go round, or shoot a way through

## life/lights/sea/met/manta/manta
The few words of the manta (Sea 36), in all nine languages.

- `manta.up` A manta ray, gliding under her
- `manta.angry` Now it is angry: get out from under it

## life/lights/sea/met/old-turtle/old-turtle
The few words of the old turtle (Sea 36), in all nine languages.

- `old-turtle.up` An old turtle, an island on its back: go up slowly
- `old-turtle.gift` It lets you have the chest
- `old-turtle.startled` Too fast: it is frightened off

## life/lights/sea/met/sharks/sharks
The few words of the sharks (Sea 36), in all nine languages.

- `sharks.up` Sharks round a wreck: keep moving
- **New** `sharks.stores` The wreck’s loot is floating: go and get it (was: The wreck’s stores float free)

## life/lights/sea/met/squall/squall
The squall's one line, on the sea's paper pill as the spar it left is picked up: in all nine languages.

- `squall.spar` A spar from the squall: {n} blocks

## life/lights/sea/met/swordfish/swordfish
The swordfish's few words (Sea 36), in all nine languages: named as the first school comes, and what to do as one takes aim.

- `swordfish.up` Swordfish!
- `swordfish.turn` It charges straight: turn, or shoot it

## life/lights/sea/missile/missile
The missile's lines at the submersible's helm (Fighting 36), in all nine languages.

- `missile.aboard` Missile aboard: click
- `missile.ready` The missile is ready
- `missile.wait` The next missile is ready in {n} s
- `missile.buy` New missile {gold}
- `missile.short` Not enough gold for a missile
- `missile.ships` {n} ships
- `missile.buildings` {n} buildings

## life/lights/sea/moor/moor
(Sea 35) Mooring's words: the act at a dock of hers ("Moor"), the act at a moored ship of hers ("Join fleet"; Derek: "cast off" was unclear), and where a ship lies, as her card says it. In all nine languages.

- `moor.moor` Moor
- `moor.cast-off` Join fleet
- `moor.home` Moored at home
- `moor.pier` Moored at a pier
- `moor.with` With the fleet
- `moor.sea` Lying at sea

## life/lights/sea/mortar/mortar
The mortar's lines at the helm (Sea 29), in all nine languages. (Fighting 23: C switches her weapon, guns or the mortar, and a click fires the one chosen; the right click and R are gone.)

- `mortar.chosen` Mortar
- `mortar.guns` Guns
- `mortar.keys` C: guns or mortar
- `mortar.ready` Mortar · click
- `mortar.loading` The mortar is loading
- `mortar.near` Too close for the mortar

## life/lights/sea/race/race
The races of the Stacks (Sea 44): the dock, its board, the captains, a race as it runs and how it ended. The captains' and the races' names are names; everything else is plain words. All nine languages. Owner: Sea.

- `race.stacks` Through the Stacks
- `race.stacks-is` One long run: towers, currents, a leap, and the cliffs coming down behind you.
- `race.way` {n}%
- `race.missed` Missed a gate: +{n} s
- `race.one-run` One run · {t}
- `race.dock` Racers’ Dock
- `race.open` See the races
- `race.board` Races of the Stacks
- `race.too-slow` Come back in a fast boat: a sloop, a catamaran, a whaler, a steamer, a skiff or a pathfinder.
- `race.needle` The Needle’s Eye
- `race.needle-is` Twice round, through tight arches of rock.
- `race.rockfall` Rockfall
- `race.rockfall-is` Watch for dust and shadows: the cliffs come down.
- `race.fire` Running Fire
- `race.fire-is` Two captains carry guns. Keep a rock between you and them, or fire back.
- `race.maw` The Maw
- `race.maw-is` A kraken wakes in the pool. Red on the water shows where an arm comes down.
- `race.sunk` Sunk
- `race.laps` {n} laps · {t}
- `race.danger` Danger {n} of 5
- `race.your-best` Best {t}
- `race.close` Close
- `race.go` Go!
- `race.lap` Lap {n}/{of}
- `race.again` Again
- `race.give-up` Give up
- `race.off` Race called off
- `race.place-1` 1st of {of}
- `race.place-2` 2nd of {of}
- `race.place-3` 3rd of {of}
- `race.place-4` 4th of {of}
- `race.place-5` 5th of {of}
- `race.best-now` Your best yet. It was {t}.
- `race.gold-is` Gold! No one here sails it better.
- `race.next-medal` The next medal: {t}
- `race.you` You
- `race.marten` Marten
- `race.oda` Oda
- `race.finn` Finn
- `race.pell` Pell
- `race.brask` Brask
- `race.todo` Race in the Stacks
- `race.todo-hint` Sail your fast boat to the Racers’ Dock, far to the south

## life/lights/sea/sea
The sea's own words (Platform 13): the wheel's tag on her as she lies at her pier (./start.ts).

- `sea.take-helm` Take the helm

## life/lights/sea/shop/shop
The Shop's lines (Sea 29): the items, what each does, the Shop tab's words, the unlock moment and the Missions, in all nine languages. Gold and the ships' kinds are the game's shared words (docs/empire/glossary.md).

- `shop.tab` Shop
- `shop.lead` Unlock an item once, then buy one for each ship.
- `shop.for` Bought here, it goes straight onto the {name}.
- `shop.net` Fishing net
- `shop.net-what` Fish at the fishing spots
- `shop.lamp` Bright lamp
- `shop.lamp-what` Her lamp reaches half as far again: she sees further through the mist
- `shop.long` Long guns
- `shop.long-what` Her guns reach further
- `shop.heavy` Heavy shot
- `shop.heavy-what` Every hit does half as much again
- `shop.chain` Chain shot
- `shop.chain-what` Tears their sails: a ship she hits slows down
- `shop.fire` Fire shot
- `shop.fire-what` Sets a ship she hits burning
- `shop.mortar` Mortar
- `shop.mortar-what` A great shell, a long reload: a small nuke where it lands
- `shop.big-ships` Frigate or galleon only
- `shop.unlock` Unlock
- `shop.buy` Buy
- `shop.in-store` {n} in store
- `shop.new` New in the Shop
- `shop.fitted` Fitted to the {name}
- `shop.stored` Kept in store
- `shop.need-net` Needs a fishing net
- `shop.todo-net` Buy a fishing net
- `shop.todo-net-hint` Right-click your ship, then Shop
- `shop.todo-mortar` Unlock the mortar
- `shop.todo-mortar-hint` Right-click your frigate or galleon, then Shop
- `shop.spear` Kraken spear
- `shop.spear-what` Thrown at the helm (F), it drives a kraken off at once. Used up when thrown
- `shop.aboard` {n} aboard
- `shop.aboard-said` Aboard the {name}
- `shop.spears-full` She carries 3 at most
- `shop.copper` Copper sheathing
- `shop.copper-what` She sails 15% faster
- `shop.rudder` Big rudder
- `shop.rudder-what` She turns 35% quicker
- `shop.pumps` Pumps
- `shop.pumps-what` At sea, out of a fight, she mends a hit every 20 seconds
- `shop.spyglass` Spyglass
- `shop.spyglass-what` Her chart reaches twice as far
- `shop.plating` Iron plating
- `shop.plating-what` 40% more hull, 10% slower
- `shop.hold` Big hold
- `shop.hold-what` Half as much again from fish and trade
- `shop.topsails` Topsails
- `shop.topsails-what` 25% faster, turns 10% slower
- `shop.swivel` Swivel guns
- `shop.swivel-what` Her guns reload 30% faster
- `shop.choose` Click a slot to choose what goes in it
- `shop.change` Change
- `shop.add` Add
- `shop.none-unlocked` Nothing unlocked fits here yet
- `shop.fitted-mark` On the {name}
- `shop.oars` Oars
- `shop.oars-what` She turns on the spot, and backs as fast as she sails
- `shop.kitesail` Kite sail
- `shop.kitesail-what` A burst of speed for 6 seconds
- `shop.anchor` Drag anchor
- `shop.anchor-what` Swings her round hard, and stops her short
- `shop.keel` Storm keel
- `shop.keel-what` Rough seas and whirlpools hardly move her
- `shop.bell` Diving bell
- `shop.bell-what` Stop over a sunken ship and bring up its gold
- `shop.ram` Iron ram
- `shop.ram-what` Hit an enemy bow first: 6 hits
- `shop.mines` Sea mines
- `shop.mines-what` Drop one astern: 7 hits to the ship that touches it
- `shop.grapnel` Grapnel
- `shop.grapnel-what` Take a beaten ship: its gold is yours
- `shop.smoke` Smoke
- `shop.smoke-what` No enemy sees her for 8 seconds, unless she fires
- `shop.decoy` Decoy raft
- `shop.decoy-what` Enemies fire at it instead of her
- `shop.maiden` Guardian figurehead
- `shop.maiden-what` The hit that would sink her does not, once in 5 minutes
- `shop.rocket` Signal rocket
- `shop.rocket-what` Calls every ship of hers nearby to her side
- `shop.dye` Sail dyes
- `shop.dye-what` Six colours for her sails
- `shop.lanterns` String of lanterns
- `shop.lanterns-what` Coloured lights along her rails
- `shop.g-sail` Sailing
- `shop.g-earn` Gold and sight
- `shop.g-fight` Fighting
- `shop.g-safe` Staying afloat
- `shop.g-hers` Her looks
- `shop.used` Used at the helm
- `shop.weak` Beat a ship down first
- `shop.over` Stop over a sunken ship first
- `shop.saved` Her figurehead saved her
- `shop.own-canvas` Her own canvas

## life/lights/sea/touch/touch
(Look 04) The one word under the helm's context button on a phone, and what the thumb's buttons are called for a screen reader, in all nine languages (docs/empire/glossary.md). One word each: the picture says the rest.

- `helm-touch.race` Race
- `helm-touch.tow` Tow
- `helm-touch.loose` Let go
- `helm-touch.lift` Raise
- `helm-touch.light` Light
- `helm-touch.dive` Dive
- `helm-touch.surface` Up
- `helm-touch.relight` Light
- `helm-touch.raise` Raise
- `helm-touch.moor` Moor
- **New** `helm-touch.hail` Talk (was: Hail)
- **New** `helm-touch.join` Ask (was: Join)
- `helm-touch.spear` Spear
- `helm-touch.harpoon` Harpoon
- `helm-touch.mend` Mend
- `helm-touch.salvage` Salvage
- `helm-touch.take` Take
- `helm-touch.castaways` Rescue
- `helm-touch.cast-off` Untie
- `helm-touch.read` Read
- `helm-touch.treasure` Treasure
- `helm-touch.place` Look
- `helm-touch.fire` Fire
- `helm-touch.weapon` Change weapon
- **New** `helm-touch.sorry` Sorry!

## life/lights/sea/treasure/treasure
The treasure maps' words, in all nine languages (Sea 42). A place is said after a colon, as its own name is written.

- `treasure.title` A treasure map
- `treasure.great-title` The great map
- `treasure.quarter` A piece of the great map: {n} of {of}
- `treasure.dig` Haul it up
- `treasure.go` Follow the treasure map
- `treasure.go-hint` The ink line on the sea leads to the X
- `treasure.go-touch` The ink line leads to the X
- `treasure.lead-home` Something glints in the water
- `treasure.lead-bottle` A bottle adrift: {place}
- `treasure.lead-wreck` A chest among the wreckage: {place}
- `treasure.lead-captain` A captain’s sea chest: {place}
- `treasure.captain-hint` Any captain you beat may carry it
- `treasure.lead-gift` A gift for you: {place}
- `treasure.case` The treasure map
- `treasure.worn` On your ship
- `treasure.got` {thing}!
- `treasure.colours` The old captain’s flag
- `treasure.fireflies` A jar of fireflies
- `treasure.stripes` Striped sails
- `treasure.parrot` A parrot
- `treasure.goldgun` A golden cannon
- `treasure.ghost` Ghost sails
- `treasure.goldhead` A golden figurehead
- `treasure.moonpool` The Moon Pool
- `treasure.fishbowl` The upside-down fish
- `treasure.kite` A star kite
- `treasure.whale` The old whale’s garden
- `treasure.call` Ring the bell

## life/lights/sea/turnback
The helm's sea note's words (Sea 20; Sea 33: nothing turns her back but the chart's edge): ./turnback.ts.

- `turnback.rough-short` Rough water
- `turnback.edge-short` The map ends here
- **New** `turnback.rough` It’s rough out here. Better turn back. (was: The water is rough here. Steer out of it.)
- **New** `turnback.edge` That’s the end of the map. Nothing out there but fish. (was: The chart ends here: there is nothing past this edge of the world.)

## life/lights/ships/launch
(Sea 22) A new ship's name, shown on her plate as she splashes in, and the line that offers her helm. Four names a kind; which one is hers goes by her id (./launch-plate.ts `nameOf`). Said by ./launch-plate.ts.

- `launch.skiff.0` Minnow
- `launch.skiff.1` Wren
- `launch.skiff.2` Pip
- `launch.skiff.3` Little Tern
- `launch.cog.0` Bramble
- `launch.cog.1` Good Hope
- `launch.cog.2` Hearth
- `launch.cog.3` Steadfast
- `launch.galleon.0` Sovereign
- `launch.galleon.1` Grand Duchess
- `launch.galleon.2` Majesty
- `launch.galleon.3` Golden Crown
- `launch.pathfinder.0` Wanderer
- `launch.pathfinder.1` Far Star
- `launch.pathfinder.2` Lantern
- `launch.pathfinder.3` Seeker
- `launch.frigate.0` Defiant
- `launch.frigate.1` Swift
- `launch.frigate.2` Thunder
- `launch.frigate.3` Valiant
- `launch.take` {name} · Take her helm?

## life/lights/ships/names
(Sea 34) A ship of hers by name: a sea bird's, by her id, in all nine languages. One name everywhere she is named: her card, her hover card and the Fleet tab (src/ui/lights/dock.ts), the yard's slip (src/ui/lights/shipyard.ts), her launch plate (./launch-plate.ts) and the fleet's orders (../fighting/command). Moved here from the dock card's lines (they named her "Heron" where her plate said "Little Tern"). Owner: Sea.

- `names.0` Gull
- `names.1` Tern
- `names.2` Heron
- `names.3` Puffin
- `names.4` Wren
- `names.5` Lark
- `names.6` Kestrel
- `names.7` Plover
- `names.8` Petrel
- `names.9` Curlew
- `names.10` Swift
- `names.11` Robin

## life/lights/ships/way
A ship's card's line when her route is built across from shore to shore (Sea 19c): no way round by open water anywhere on the sea, so she lies at her berth. Said by ./start.ts (`Ships.way`), shown by src/ui/lights/shipyard.ts.

- **New** `way.walled` Something you built is in her way. Clear it and she can sail. (was: Something you built blocks her way. She waits at her berth.)

## life/lights/sound/sound-room
The sound room's words (Look 05, ./sound-room.ts): `s-<id>` a sound of the bank, `l-` a loop, `m-` a moment. Owner: Look.

- `sound-room.title` Sound room
- `sound-room.hint` Listen. ✕ what should go, then copy the list.
- `sound-room.music` Music
- `sound-room.fights` Fights
- `sound-room.moments` Moments
- `sound-room.around` All around
- `sound-room.ship` Her ship
- `sound-room.guns` Guns
- `sound-room.beasts` Beasts
- `sound-room.sky` Sky
- `sound-room.town` Town
- `sound-room.stop` Stop
- `sound-room.copy` Copy the list
- `sound-room.copied` Copied
- `sound-room.out` Throw out {name}
- `sound-room.second` + second layer
- `sound-room.end` The win
- `sound-room.at-home` Home
- `sound-room.at-sail` Sailing
- `sound-room.at-deep` The deep
- `sound-room.at-night` Night
- `sound-room.at-fight` A fight
- `sound-room.at-boss` A great foe
- `sound-room.m-light` A light lit
- `sound-room.m-wonder` A wonder seen
- `sound-room.m-launch` A ship launched
- `sound-room.m-lost` A ship lost
- `sound-room.m-won` A place won
- `sound-room.m-mission` A mission done
- `sound-room.l-sea` Calm sea
- `sound-room.l-rough` Rough sea
- `sound-room.l-wind` Wind
- `sound-room.l-bow` Bow wave
- `sound-room.l-rain` Rain
- `sound-room.l-harbour` Harbour
- `sound-room.s-creak` Timber creaks
- `sound-room.s-rope` Rope
- `sound-room.s-sail` Sail
- `sound-room.s-ready` Gun loaded
- `sound-room.s-cannon` Cannon
- `sound-room.s-cannon-far` Cannon, far
- `sound-room.s-splash` Small splash
- `sound-room.s-splash-big` Big splash
- `sound-room.s-hit-wood` Hit on wood
- `sound-room.s-hit-stone` Hit on stone
- `sound-room.s-crumble` Stone falling
- `sound-room.s-sinking` Sinking
- `sound-room.s-kraken-up` Kraken rises
- `sound-room.s-kraken-call` Kraken calls
- `sound-room.s-kraken-warn` Kraken warns
- `sound-room.s-kraken-blow` Kraken hurt
- `sound-room.s-serpent-up` Serpent rises
- `sound-room.s-serpent-call` Serpent calls
- `sound-room.s-serpent-warn` Serpent warns
- `sound-room.s-serpent-strike` Serpent strikes
- `sound-room.s-serpent-dive` Serpent dives
- `sound-room.s-whale` Whale song
- `sound-room.s-spout` Whale blows
- `sound-room.s-dolphin` Dolphin
- `sound-room.s-thunder` Thunder
- `sound-room.s-thunder-far` Thunder, far
- `sound-room.s-gull` Gulls
- `sound-room.s-hammer` Hammer
- `sound-room.s-saw` Saw
- `sound-room.s-bell` Bell
- `sound-room.s-coin` Coin
- `sound-room.s-buy` Bought
- `sound-room.s-horn` Lighthouse horn
- `sound-room.dread` The Harpooners
- `sound-room.s-drum` War drum
- `sound-room.s-snap` Rope snaps taut
- `sound-room.s-clank` Winch clanks

## life/lights/tap-words
(Look 04) The lines that name a key, a click or a mouse, said for a finger, in all nine languages: each key is `tap.` and the line's own key. On a coarse pointer they are read in the others' place (../../i18n/content.ts), so nothing that says a line knows of this. A button is called what it says (./sea/touch/touch.lines.ts), and each is as short as it can be. ./tap-words.test.ts holds that no line said on a phone is left with a key in it. Owner: Look.

- `tap.firstboat.sail` Push the stick to sail
- `tap.missile.aboard` Missile aboard: tap Fire
- `tap.fishing.hint` Cross it slowly: the net comes up full
- `tap.fishing.no-net` You need a net: tap your ship, then Shop
- `tap.mortar.ready` Mortar
- `tap.shop.todo-net-hint` Tap your ship, then Shop
- `tap.shop.todo-mortar-hint` Tap your frigate or galleon, then Shop
- `tap.shop.spear-what` Drives a kraken off at once. Used up when thrown
- `tap.shop.choose` Tap a slot
- **New** `tap.town-step.hail` Sail to {town}’s pier and tap Talk. (was: Sail to {town}’s pier and tap Hail.)
- **New** `tap.town-step.join` Bring {gold} gold to {town}’s pier and tap Ask. (was: Bring {gold} gold to {town}’s pier and tap Join.)
- **New** `tap.town-step.helm-pier` Sail to the pier, tap the button. (was: Sail to her pier, tap the button.)
- `tap.next-light.sail` Sail to it and tap Light.
- `tap.next-light.how` Take the helm, sail to {name} and tap Light.
- `tap.iron-city.light-hint` Its foot is in the lagoon: sail in and tap Light
- `tap.target.teach` Fire at a ship: your fleet joins in
- `tap.fell.hint` Tap a tree to fell it.
- `tap.half.dock-click` Tap your dock.
- `tap.half.ship` Tap the shipyard: build a ship.
- `tap.half.helm` Your ship is launched! Tap her to take the helm.
- `tap.start.missions` First, mend your boat. Tap it.
- `tap.start.fell` Tap a tree to fell it.
- `tap.yard.put` Tap a pale square.
- `tap.harpooners.gift` New: Harpoon. Tap Harpoon to hook a ship and haul it in
- **New** `tap.town-step.sorry` Bring {gold} gold to {town}’s pier and tap Say sorry.

## life/lights/towns/hail-light/hail-light
(Sea 33) What she is told when her hail lights a town's shore (./hail-light.rules.ts): what she can do there. Nine languages.

- **New** `hail-light.lit` {town} has lit its shore for you. You can build there now. (was: {town} lights its shore for you: you can build on the lit land round the town.)

## life/lights/towns/mood/mood
A town cross with her (Neighbours 10): its name on the maps, and saying sorry at its pier. (What it says itself: ../voices.)

- **New** `mood.sore` {town} (upset)
- **New** `mood.hostile` {town} (angry)
- **New** `mood.sorry` Say sorry: {gold} gold
- **New** `mood.todo` Say sorry to {town}: {gold} gold
- **New** `mood.short` Saying sorry costs {gold} gold. You have {have}

## life/lights/towns/town-step
How a town's step is done (Neighbours 09, ./town-step.ts): the guide's note when its line in the Missions is tapped ashore, and the hint under it in the helm's Missions. In all nine languages. (A town's name is a proper name, never translated; a light's name is the chain's.)

- **New** `town-step.hail` Take the helm, sail to {town}’s pier and press E to talk. (was: Take the helm, sail to {town}’s pier and press E to hail her.)
- **New** `town-step.join` Sail to {town}’s pier with {gold} gold and press E. (was: Sail to {town}’s pier with {gold} gold and press E to ask her to join.)
- **New** `town-step.helm-pier` Sail to the pier and press E. (was: Sail to her pier and press E.)
- **New** `town-step.sorry` Sail to {town}’s pier with {gold} gold and press E. They’ll forgive you.

## life/lights/towns/trade
(Neighbours 04) A survivor town's change of stance, told once in a line: warmer, cooler, a friend, wary. Nine languages. A town's name is a proper name, never translated.

- **New** `trade.friend` {town} is your friend now (was: {town} calls you friend)
- **New** `trade.warmer` {town} likes you better now (was: {town} trusts you more)
- **New** `trade.cooler` {town} likes you a bit less (was: {town} is cooler toward you)
- **New** `trade.wary` {town} doesn’t trust you now (was: {town} is wary of you)

## life/lights/towns/voices/voices
How the towns talk (Neighbours 10; Derek, 2026-12-24: say it like a person). Six temperaments, one a town for good, by its name (src/empire/lights/neighbours/voices.ts). What each says, and where it shows:  wary neutral friendly   first talked to at its pier, by how it stands with her; then: wants                 the good its trader pays for (only the town whose trader calls on her) terms                 its price to join her redSails              a warning, till she has met them first again             a shot of hers came down on it: the first, and the ones after sorry                   she has paid for it at its pier thanks                  she comes by after doing it a good turn quits more              its ships beaten at her home; not beaten (they come once more)  `voices.says` puts the town's name to it. One idea a line; {good} is always in a place any good's name fits, in all nine languages.

- **New** `voices.says` {town}: “{line}”
- **New** `voices.gruff.wary` That's close enough, stranger.
- **New** `voices.gruff.neutral` You're not a pirate. Good start.
- **New** `voices.gruff.friendly` You again. Good. Tie up.
- **New** `voices.gruff.wants` Got {good}? My trader pays for it.
- **New** `voices.gruff.terms` Want us with you? {gold} gold. No haggling.
- **New** `voices.gruff.redSails` Red sails out past the far water. Steer clear.
- **New** `voices.gruff.first` Oi! We'll remember that.
- **New** `voices.gruff.again` Right. Guns out. No more trade.
- **New** `voices.gruff.sorry` Hmph. Gold's gold. Forgotten.
- **New** `voices.gruff.thanks` You did right by us. We owe you one.
- **New** `voices.gruff.quits` Fine. We're even. Don't push it.
- **New** `voices.gruff.more` That's one. Expect us once more.
- **New** `voices.chatty.wary` Oh! A boat! We, um, don't know you yet.
- **New** `voices.chatty.neutral` Hello, hello! Nobody ever stops here. Stay a bit!
- **New** `voices.chatty.friendly` It's you! We were just talking about you!
- **New** `voices.chatty.wants` Got any {good}? We talk about it all day. We'd pay, too!
- **New** `voices.chatty.terms` We'd love to join you! It's {gold} gold, and we come with stories.
- **New** `voices.chatty.redSails` Have you heard? Red sails, far out! Everyone's seen them!
- **New** `voices.chatty.first` Hey! That was our roof! We'll be telling everyone!
- **New** `voices.chatty.again` Twice?! That's it, no more trade, and we're shooting back!
- **New** `voices.chatty.sorry` Oh, thank goodness. We hate not talking to you.
- **New** `voices.chatty.thanks` We tell everyone what you did for us! If you need help, we're coming!
- **New** `voices.chatty.quits` All right, you win! Can we stop now? My voice is gone.
- **New** `voices.chatty.more` Ha! And we're coming again. We've told everyone!
- **New** `voices.nervous.wary` Please don't shoot. Are you going to shoot?
- **New** `voices.nervous.neutral` Oh, you're friendly. Good. I'll put the bucket down.
- **New** `voices.nervous.friendly` It's only you! We can all come out now.
- **New** `voices.nervous.wants` Do you have {good}? We're nearly out. We're always nearly out.
- **New** `voices.nervous.terms` We'd sleep better with you. {gold} gold, and we're yours?
- **New** `voices.nervous.redSails` There are red sails out there. I counted them. Twice.
- **New** `voices.nervous.first` Aah! Why us? We won't forget that!
- **New** `voices.nervous.again` They're doing it again! Man the gun! Who can work the gun?
- **New** `voices.nervous.sorry` Oh, good. Can we stop hiding now?
- **New** `voices.nervous.thanks` You kept us safe. If you're in trouble, we'll come. Bravely.
- **New** `voices.nervous.quits` We give up! We didn't even want to come!
- **New** `voices.nervous.more` It worked?! Then... we'll come once more. Probably.
- **New** `voices.proud.wary` You may look at our town. From there.
- **New** `voices.proud.neutral` Welcome to the finest little town on this sea.
- **New** `voices.proud.friendly` A friend of ours! You have excellent taste.
- **New** `voices.proud.wants` Bring us {good}. Only the best. We pay for the best.
- **New** `voices.proud.terms` {gold} gold, and the finest town on this sea is yours.
- **New** `voices.proud.redSails` Red sails, far out. Even we stay away from those.
- **New** `voices.proud.first` You dare? We never forget an insult!
- **New** `voices.proud.again` Enough! No trade. Our cannon will answer you.
- **New** `voices.proud.sorry` A proper apology. We accept.
- **New** `voices.proud.thanks` You stood by us. We'll stand by you.
- **New** `voices.proud.quits` We lost, but we looked splendid. We're even.
- **New** `voices.proud.more` Let that be a lesson. There will be one more.
- **New** `voices.dry.wary` A stranger with a cannon. Lovely.
- **New** `voices.dry.neutral` Welcome. That's the harbor. That's the town. That's the tour.
- **New** `voices.dry.friendly` Oh good, you. The day was nearly quiet.
- **New** `voices.dry.wants` We're out of {good} again. Bring some, get paid.
- **New** `voices.dry.terms` {gold} gold and we're yours. The goat is extra.
- **New** `voices.dry.redSails` Red sails, far out. They're not here to fish.
- **New** `voices.dry.first` That was our town you hit. We're writing it down.
- **New** `voices.dry.again` Twice isn't an accident. Shop's closed. Cannon's open.
- **New** `voices.dry.sorry` Apology accepted. The roof sends its regards.
- **New** `voices.dry.thanks` You helped us. Awkward. Now we owe you.
- **New** `voices.dry.quits` Well, that went badly. Call it even?
- **New** `voices.dry.more` That covers the roof. We'll be back for the chimney.
- **New** `voices.sweet.wary` Hello, dear. We don't know you yet, so go gently.
- **New** `voices.sweet.neutral` Hello, dear! Come in out of the wind.
- **New** `voices.sweet.friendly` There you are! We saved you some soup.
- **New** `voices.sweet.wants` Could you spare some {good}, dear? We'd pay you, of course.
- **New** `voices.sweet.terms` We'd love to be yours, dear. {gold} gold, and there's cake.
- **New** `voices.sweet.redSails` Mind the red sails far out, dear. They're not nice boys.
- **New** `voices.sweet.first` Ow! That wasn't kind, dear. We'll remember it.
- **New** `voices.sweet.again` Right, dear. No more trade, and we're firing back.
- **New** `voices.sweet.sorry` Oh, come here. All forgiven.
- **New** `voices.sweet.thanks` You looked after us, dear. Now we'll look after you.
- **New** `voices.sweet.quits` Let's stop this, dear. We're even.
- **New** `voices.sweet.more` There. That stung, didn't it? One more to come, dear.

## ui/lights/almanac
The Empire's almanac (Home 05; back on the right, Slice 04b), its few words, in all nine languages.

- `almanac.open` Almanac
- `almanac.try` To try next
- `almanac.found` Found
- `almanac.pay` +{n} Blocks

## ui/lights/away
"While you were away" on its paper tag (Home 06c, ./cards.ts): the one word of its own, in all nine languages. The title, the tills' names and "{name} ×{n}" are the game's shared lines.

- `away.rest` The rest

## ui/lights/boatyard/boatyard
The Boatyard's words and its boats' (Sea 43): each boat's name, what she is best at in two or three words, and in one line; the card's level, its next step and what a boat still needs. All nine languages. Owner: Sea.

- `boatyard.name-sloop` Racing sloop
- `boatyard.name-catamaran` Catamaran
- `boatyard.name-explorer` Explorer
- `boatyard.role-sloop` Fastest afloat
- `boatyard.role-catamaran` Skims shallows
- `boatyard.role-explorer` Sees farthest
- `boatyard.for-sloop` The fastest boat afloat: race her in the Stacks. Two hits sink her.
- `boatyard.for-catamaran` Turns on a coin, and faster still in the shallows
- `boatyard.for-explorer` Sees far through the mist and mends herself at sea
- `boatyard.name-smack` Fishing smack
- `boatyard.name-whaler` Harpoon longboat
- `boatyard.name-steamer` Paddle steamer
- `boatyard.name-towboat` Tug
- `boatyard.name-salvager` Salvage barge
- `boatyard.name-fireship` Fire ship
- `boatyard.name-submersible` Submersible
- `boatyard.role-smack` Biggest catch
- `boatyard.role-whaler` Harpoon at her bow
- `boatyard.role-steamer` Stops for no sea
- `boatyard.role-towboat` Tows and mends
- `boatyard.role-salvager` Raises sunken ships
- `boatyard.role-fireship` Goes up in flames
- `boatyard.role-submersible` Sails unseen below
- `boatyard.for-smack` Fishes both sides at once, at full speed
- `boatyard.for-whaler` Her own harpoon, loaded twice as fast
- `boatyard.for-steamer` Full speed at once, ahead or back, in any sea
- `boatyard.for-towboat` Tows a hurt ship out of the fight and mends it
- `boatyard.for-salvager` Lifts your sunken ships. Wreckage pays three times as much.
- `boatyard.for-fireship` Light her and steer into a fleet. She does not come back.
- `boatyard.for-submersible` Dives under enemies and leaves charges on their keels
- `boatyard.level` Boatyard · level {n} of {of}
- `boatyard.becomes` Boatyard level {n}: {boats}
- `boatyard.becomes-more` {k} more: Boatyard level {n}, {boats}
- `boatyard.grow` Grow your Boatyard
- `boatyard.next` {n} more Docks touching it: {boats}
- `boatyard.why-docks` Needs {n} more Docks at the yard
- `boatyard.mend` Its slip is missing {n} Docks: put them back.
- `boatyard.top` Your Boatyard is as big as it grows: it builds every boat.
- `boatyard.turning` Turn

## ui/lights/dock
The dock card's own lines (Slice 05, ./dock.ts), in all nine languages. "Take the helm", "Not enough gold" and the ships' kinds are the game's shared lines. Her ships' names: the first boat is the Hope; a shipyard ship takes the name of a sea bird by her id (twelve, then round again).

- `dock.upgrades` Upgrades
- `dock.fleet` Fleet
- `dock.hull` Hull
- `dock.guns` Guns
- `dock.sails` Sails
- `dock.hull-what` More hits before she sinks
- `dock.guns-what` One more gun a side
- `dock.sails-what` Faster at the helm and following
- `dock.full` Full
- `dock.up-guns` {name}’s guns: {n} more a side
- `dock.up-hull` {name}’s hull: {n} more hits
- `dock.up-sails` {name}’s sails: {n}% faster
- `dock.up-top` Fully upgraded
- `dock.price` {gold} gold and {blocks} blocks
- `dock.short-blocks` Not enough blocks
- `dock.first` Your first boat
- `dock.at-helm` At the helm
- `dock.following` Following you
- `dock.route` On a route
- `dock.at-dock` At the dock
- `dock.at-sea` Waiting at sea
- `dock.upgrade` Upgrade
- `dock.your-fleet` Your fleet
- `dock.follow` Take any ship’s helm: her unmoored ships near you join you and fire with you. Moored ships stay put.
- `dock.none` No ships yet
- `dock.name-first` Hope
- `dock.ship` Ship
- `dock.speed` Speed
- `dock.lamp` Lamp
- `dock.hits` {n} hits
- `dock.a-side` {n} a side
- `dock.no-guns` No guns
- `dock.then` → {n}
- `dock.equipment` Equipment · {n} of {of}
- `dock.empty` Empty slot
- `dock.off` Take off
- `dock.fit` Fit
- `dock.store` In store
- `dock.to-shop` Buy in the Shop
- `dock.hover` Click: take the helm · Right-click: upgrade
- `dock.slots-full` Her slots are full: take one off first

## ui/lights/fell
(Home 17) Chopping a tree down with the axe by a left-click (./fell.ts): the "Fell a tree" mission's hint. Derek, 2026-12-18: "Trees should show an axe icon when you hover over them; if you click them it chops down the tree with the axe icon cutting it down." Nine languages.

- `fell.hint` Hover a tree and click it to chop it down for a Block.

## ui/lights/guide/boatsteps
(Sea 16) The first boat's three steps as the guide says them: the mend, a pier, the helm. A note for each (the mend's, while she is still being brought in to her pier, says so; and for the mend, the one said while gold is short), and each step's short name for the logbook. Nine languages; the names are docs/empire/glossary.md's (a Dock is the tray's piece).

- `boatsteps.pier` Your boat needs a pier: three Docks in a row, out from the shore.
- `boatsteps.mend` She lies at your pier. Tap the hammer to mend her for {gold} gold.
- **New** `boatsteps.towing` Your boat is on its way to your pier. (was: She is being brought in to your pier.)
- **New** `boatsteps.mend-short` Mending your boat costs {gold} gold. {short} to go! (was: Mending her costs {gold} gold. Earn {short} more: the town brings it in.)
- `boatsteps.helm` She is ready. Tap her to take the helm.
- `boatsteps.name-pier` Build her a pier
- `boatsteps.name-mend` Mend the boat
- `boatsteps.name-cast-off` Take the helm

## ui/lights/guide/earn
(Home 30) What the guide offers while she waits for gold (./earner-plan.ts): a shop, a second stall, a second bakery, each with what it adds a second; and the same as the Missions' lines (`log-`). Nine languages; the pieces by their names on the bar.

- `earn.shop` Open a shop: lay a Plaza at your house's door, +{n} gold a second.
- `earn.shop-put` Lay the Plaza on the pale squares: a house on a Plaza is a shop, +{n} gold a second.
- `earn.stall` Build a second market stall: +{n} gold a second.
- `earn.stall-put` Place the second stall anywhere: +{n} gold a second.
- `earn.bakery` Build a second bakery: a House beside your windmill, +{n} gold a second.
- `earn.bakery-put` Set the House on the pale square beside the windmill: +{n} gold a second.
- `earn.log-shop` Open a shop
- `earn.log-stall` A second stall
- `earn.log-bakery` A second bakery

## ui/lights/guide/first-sale
The guide's notes from the first morning to the first sale (Home 06a): people and a roof each, the Orchard through the logbook, its apples, the Stall, the first coin, gold buying Blocks, and the goal card's next thing in chapter 2 (./steps.ts `cardLine`). All nine languages.

- `first-sale.people` They need a roof each.
- `first-sale.orchard` People must eat. The Logbook has an Orchard.
- `first-sale.tree` Trees are in Nature. Pick the Tree.
- `first-sale.plant` Plant a tree on each marked square.
- `first-sale.apples` Apples for the town. A Stall sells the rest.
- `first-sale.stall` A Stall sells what the town grows: {n} Blocks.
- `first-sale.sold` The first sale. Your gold is counted here.
- `first-sale.buy` Gold buys Blocks. Buy one.
- `first-sale.card-sale` Next: the Stall\'s first sale
- `first-sale.card-block` Next: buy a Block
- `first-sale.card-people` {n} more people
- `first-sale.card-person` {n} more person

## ui/lights/guide/half-hour
(Slice 04) The first half hour's notes, from the first roof to a fleet at sea (./half-hour.ts): one plain thing at a time. The logbook's names for them, and the goal line of chapters 1 to 3. Nine languages; the shipyard is said by what it is made of, never its pieces' names (docs/empire/glossary.md).

- `half.stall` Build a stall. Pick the Stall from the bar.
- `half.stall-put` Set the Stall down beside your house.
- `half.empty` Your stall has nothing to sell. Grow something for it: an orchard. Pick the Tree.
- `half.plant` Plant Trees on the pale squares: their apples sell at your stall.
- `half.mend` Mend your boat: {gold} gold. Tap the hammer over her.
- `half.mend-short` Mend your boat: {gold} gold. Your stall is earning it: {short} to go.
- `half.dock` Build a dock for your boat. Pick the Dock.
- `half.dock-put` Lay Docks on the pale squares, out from the shore. Your boat comes to it by herself.
- `half.dock-click` Click your dock.
- `half.slip` Build a shipyard to build more ships. First a long dock into the water: Docks two wide, six out.
- `half.quay` Now a dock along the shore beside it: Docks two wide, four long.
- `half.shed` Now a small house beside them: a House, two by two.
- `half.loft` Last, a tall house beside them: a House, two by two, two storeys high.
- `half.blocks` That needs {n} more Blocks. Tap the Blocks count to buy them.
- `half.dock-gold` Each Dock costs {gold} gold. Your stall is earning it.
- `half.ship` Click the shipyard and build a ship.
- `half.ship-short` Build a ship: {gold} gold. Your stall is earning it: {short} to go.
- `half.helm` Your ship is launched! Click her to take the helm.
- **New** `half.sail-wreck` There’s a wreck out in the mist. Sail through it and keep what you find. (was: Sail out to the wreck in the mist and through it: what she carried is yours.)
- **New** `half.sail-beacon` There’s a dark lighthouse out in the mist. Sail over and light it. (was: Sail out to the dead lighthouse in the mist and light it.)
- `half.sail-find` Sail out into the mist: something lies off your shore.
- `half.goal-1` Get a roof up
- `half.goal-2` Get your stall selling
- `half.goal-3` Mend the boat and launch a ship
- `half.log-stall` Build a stall
- `half.log-grow` Plant an orchard for it
- `half.log-mend` Mend the boat
- `half.log-dock` Build her a dock
- `half.log-click` Launch a ship
- `half.log-yard` Build a shipyard
- `half.log-ship` Build a ship
- `half.log-helm` Take the helm
- `half.log-sail` Sail out into the mist

## ui/lights/guide/next-light
The Missions' goal line's hints (./next-light.ts), in all nine languages: how a light is lit once nothing holds it, at the helm and ashore. The line itself and a light's name are the lights' (../../../life/lights/lighthouses/chain.lines.ts).

- `next-light.sail` Follow its mark on the chart, press E.
- `next-light.how` Take the helm, sail to {name} and press E to light it.

## ui/lights/guide/next-ship
The next goal's words (Home 33, ./next-ship.ts), in all nine languages.

- `next-ship.goal` {ship}: {missing}
- `next-ship.and` , 
- `next-ship.ready` ready to build
- `next-ship.yard` a bigger shipyard
- `next-ship.iron-city` the Iron City to win

## ui/lights/guide/orchard
(Slice 04f) The orchard told plainly: how its trees go (one square apart, four of them, on the pale squares). Derek, 2026-12-16: "The tutorial step to build an orchard isn't super clear: the fact that you need to place the trees one square apart for it to count as an orchard." Four: the orchards fact's ORCHARD_MIN_EMPIRE (src/rules/urban/orchards.fact.ts). Nine languages.

- `orchard.how` Your stall has nothing to sell. Plant an orchard: four Trees, one square apart, on the pale squares. Pick the Tree.
- `orchard.plant` Plant Trees one square apart on the pale squares: four make an orchard.

## ui/lights/guide/setsail
(Slice 04d) After her dock: "Set sail and get exploring!" (Derek, 2026-12-16), the hint and the mission's line. (Sea 46) `helm`: the words over the hand that taps on her hull. Nine languages.

- `setsail.note` Set sail and get exploring! Take the helm of your boat.
- `setsail.log` Set sail and get exploring!
- `setsail.helm` Take the helm

## ui/lights/guide/start
(Slice 04b) The start in Derek's order (./half-hour.ts): a house, another house, the Almanac, the missions, the mend asked and a stall anywhere to earn it, then an orchard for the stall. The Missions panel's words and the hint's tuck. Nine languages; the pieces by their bar names (docs/empire/glossary.md).

- `start.house` Place a house by the fire.
- `start.house-pick` Place a house. Pick the House.
- `start.house-2` Place another house.
- `start.house-2-pick` Place another house. Pick the House.
- `start.almanac` Check the Almanac to learn new buildings. Each new building you discover pays gold and Blocks.
- `start.missions` These are your missions. The first: mend your boat. Click it.
- `start.stall` Not enough gold. To earn gold, place a market stall anywhere.
- `start.stall-put` Place the stall anywhere.
- `start.empty` Your stall has nothing to sell. Build an orchard.
- `start.more` Build what the Almanac shows to earn Blocks and gold and unlock new buildings. Or explore and find out.
- `start.fell` Hover over a tree and click it to fell it for Blocks.
- `start.log-house` Place a house
- `start.log-house-2` Place another house
- `start.log-almanac` Check the Almanac
- `start.log-mend` Mend your boat
- `start.log-stall` Place a market stall
- `start.log-grow` Build an orchard
- `start.log-fell` Fell a tree
- `start.title` Missions
- `start.tuck` Put the hint away

## ui/lights/logbook
The Empire's logbook (Home 09), its words, in all nine languages. Each to-do is a short order.

- `logbook.pay-blocks` +{n} Blocks
- `logbook.open` Logbook
- `logbook.todo` To do
- `logbook.try` To try
- `logbook.done` Done
- `logbook.roof` Put up your first roof
- `logbook.second` Set a second Block beside it or on top
- `logbook.stall` Build a Stall by your homes
- `logbook.block` Buy a Block with gold
- `logbook.people` House {n} more people
- `logbook.cost-blocks` {n} Blocks
- `logbook.cost-gold` {gold} gold
- `logbook.free` Free
- `logbook.earns` Earns gold
- `logbook.pay-gold` +{gold} gold
- `logbook.nothing` Nothing asked now. Watch the town grow.

## ui/lights/new-block
(Slice 04c) A block kind comes to the bar (./new-block.ts): "New block: Stairs". Nine languages; the kinds by their bar names (the tray's own words).

- `newblock.one` New block: {name}

## ui/lights/phone/phone-hint
(Look 04) The guide's steps on a phone: one line of at most five words over the tray (./hint.ts), said for a finger, in all nine languages (docs/empire/glossary.md). The long notes are a mouse's screen's. The pieces by their names on the bar; "the pale squares" as the other notes say them.

- `phone-hint.pick-house` Pick the House
- `phone-hint.pick-dock` Pick the Dock
- `phone-hint.pick-tree` Pick the Tree
- `phone-hint.pick-garden` Pick the Garden
- `phone-hint.pick-plaza` Pick the Plaza
- `phone-hint.pick-windmill` Pick the Mill
- `phone-hint.pick-stall` Pick the Stall
- `phone-hint.pick-cannon` Pick the Cannon
- `phone-hint.house` Place it by the fire
- `phone-hint.house-2` Place another house
- `phone-hint.anywhere` Place it anywhere
- `phone-hint.squares` Fill the pale squares
- `phone-hint.blocks` {n} more Blocks needed
- `phone-hint.cramped` No room beside the shipyard
- `phone-hint.almanac` Open the Almanac
- `phone-hint.missions` Open your Missions
- `phone-hint.more` Build from the Almanac
- `phone-hint.bread-sold` Your stall sells bread
- `phone-hint.fell` Tap a tree
- `phone-hint.mend-boat` Tap the hammer
- `phone-hint.mend-short` {n} more gold to mend
- `phone-hint.boat` Tap your boat
- `phone-hint.yard-gone` Your shipyard is gone
- `phone-hint.yard` Tap the shipyard
- `phone-hint.sail-out` Sail into the mist
- `phone-hint.trader` Tap the trader
- `phone-hint.trader-wait` A trader is coming
- `phone-hint.burnt` Mend what they burnt
- `phone-hint.raid` Raiders! Watch the shore
- `phone-hint.town` Sail to {town}
- `phone-hint.light` Sail to the lighthouse
- `phone-hint.people` {n} more people to house

## ui/lights/phone/phone
(Look 04) What the phone's picture buttons are called for a screen reader, in all nine languages. Never drawn.

- `phone.more` Menu, map and home
- `phone.map` Map
- `phone.back` Back to the town
- `phone.settings` Menu
- `phone.there` Go there

## ui/lights/rest
The count's word for a town at rest (Home 33): nobody has touched the game for three minutes, so it makes a quarter.

- `rest.resting` resting

## ui/lights/season
(Slice 04d) The season and the year in the Missions' title line ("Autumn, Year 1"), in all nine languages. Derek, 2026-12-16: "Somewhere on one of the bars: Autumn, Year 1 or Winter, Year 1, to keep track of the seasons."

- `season.spring` Spring, Year {n}
- `season.summer` Summer, Year {n}
- `season.autumn` Autumn, Year {n}
- `season.winter` Winter, Year {n}

## ui/lights/works/blockworks
The block works' and the build bar's lines (Home 18): what a building will make, why one does not go here, its card.

- `blockworks.becomes` {name} level {n}
- `blockworks.becomes-more` {k} more: {name} level {n}
- `blockworks.blocks` {n} Blocks a minute
- `blockworks.gold` {n} a second
- `blockworks.good-sawpit` deep woods
- `blockworks.good-quarry` high rock
- `blockworks.good-brickworks` by the water
- `blockworks.already` {n} already
- `blockworks.no-flat` On open ground
- `blockworks.no-room` Needs clear, level ground
- `blockworks.no-woods` Needs 3 trees close by
- `blockworks.no-rock` Needs a rock face 2 levels high
- `blockworks.no-shore` Needs level shore with open water before it
- `blockworks.level` {name} · level {n} of {of}
- `blockworks.more-sawpit` In deep woods: 1 Block more
- `blockworks.more-quarry` Under a high rock face: 1 Block more
- `blockworks.more-brickworks` By the water: 1 Block more
- `blockworks.grow` Make it bigger: {n} a minute
- `blockworks.top` As big as it gets
- `blockworks.short-gold` {n} more gold
- `blockworks.short-blocks` {n} more Blocks

## ui/lights/works/charter
A settlement's charter, in words (Home 18, part 2): its three choices and what each gives.

- `charter.title` Settlement charter
- `charter.tag` Choose a charter
- `charter.timber` Timber
- `charter.trade` Trade
- `charter.harbour` Harbour
- `charter.timber-what` +{n}% Blocks from the works here
- `charter.trade-what` +{n}% gold from the buildings here
- `charter.harbour-what` Ships cost {p}% less here and take half the time. Routes pay +{r}%
- `charter.flies` Flies here now

## ui/lights/works/great
What each building of her harbour does (Home 18, 30), said by the pointer and over its picture on the build bar, and why a spot will not do.

- `great.greatmarket` One more trade route at every harbour
- `great.drydock` Your ships are built {n} times as fast
- `great.seafort` No raider touches a trader near it
- `great.marketpost` Swap gold and Blocks here
- `great.marketpost-more` Prices settle {n} times as fast
- `great.no-water` Goes on open water
- `great.no-shore` Goes with its back to the shore
- `great.no-open` Stands off the shore, water all round
- `great.no-taken` Something is there already
- `great.no-way` Would block your ships’ way

## ui/lights/works/market
The market post's lines (Home 18): its card.

- `market.name` Market post
- `market.one` A Block costs {gold}
- `market.dear` dear for now
- `market.cheap` cheap for now
- `market.usual` the usual price
- `market.buy` Buy
- `market.sell` Sell

## ui/lights/works/realm
Charters, trade routes and great works in the Missions and the Almanac (Home 18): short names and a line or two on each.

- `realm.great-begin` Build on your harbour’s water
- `realm.almanac` Beyond your harbour
- `realm.charter` Settlement charter
- `realm.charter-what` Build a Shop, an inn or a brickworks on another island and a town begins there. Its charter gives it more Blocks, more gold or cheaper ships.
- `realm.route` Trade routes
- `realm.route-what` On a cog’s or a galleon’s card, Trade sends her between two harbours for steady gold. An armed escort keeps raiders off.
- `realm.great` On your harbour’s water
- `realm.great-what` The Dry dock, the Great market and the Sea fort are on the Buildings tab. Set them on the water, as many as you like.

## ui/lights/works/route
Trade routes, in words (Home 18, part 2): the ship's card's Trade tab, her escort, and raiders on the way.

- `route.tab` Trade
- `route.rule` {n} routes at each harbour. A longer one pays more
- `route.send` Send {name}
- `route.no-ship` No cog or galleon is free to trade
- `route.no-harbour` Nowhere to trade yet: build a pier on another island, or befriend a town
- `route.full` Every harbour has all the routes it takes
- `route.home` Home
- `route.escorted` Escorted by {name}
- `route.escort` Escort: {name}
- `route.release` Let {name} go
- `route.robbed` Robbed. She sails again once she is mended
- `route.choose` Choose a trade route
- `route.hunts` A raider is after {name}
- `route.took` Raiders took {name}’s cargo
- `route.driven` {name} drove the raider off
- `route.sunk` The raider is sunk
- `route.see` See

## ui/lights/works/tells
The hover's label in the town (Home 31): what a building of hers makes, houses or defends.

- `tells.gold` {n} gold a second
- `tells.people` Homes: {n} people
- `tells.defends` Defends
- `tells.keep` Castle
- `tells.cannon` Cannon
- `tells.tower` Tower
- `tells.wall` Wall

## ui/lights/yard
(Sea 24) The shipyard's tiers in words, in all nine languages: the guide's first yard and "Grow your shipyard" (./guide/half-hour.ts), the yard's card's next tier and why a ship waits (./shipyard.ts), and the dock card's level that needs a bigger yard (./dock.ts). The pieces are said as what they are made of, never by their names (docs/empire/glossary.md): the slip is Docks out from the shore, the timber shed a small house, the quay a dock along the shore, the sail loft a tall house. (Sea 34) The yard's card: its level, its slip, each ship's two-word role, what a locked ship needs, how much more gold, her fleet's count, and "Upgrade ships". Owner: Sea.

- `yard.more-dock` {n} more Docks onto it, anywhere: {ship}
- `yard.more-house` {n} more Houses onto it, anywhere: {ship}
- `yard.becomes` Shipyard level {n}: {ship}
- `yard.becomes-more` {k} more: shipyard level {n}, {ship}
- `yard.grow-dock` Grow your shipyard: more Docks onto it, anywhere.
- `yard.grow-house` Grow your shipyard: Houses onto it, anywhere.
- `yard.slip` Build a shipyard: four Docks, two by two, out from the shore.
- `yard.grow` Grow your shipyard
- `yard.put` Click a pale square: the whole part goes down at once.
- `yard.mend` Your shipyard’s slip is missing a Dock: put it back on the pale square.
- `yard.cramped` No room beside your shipyard for its next part: clear the trees or buildings beside it.
- `yard.gone` Your shipyard is gone: its slip was taken up.
- `yard.show` Show me
- `yard.top` Your shipyard is as big as it grows: it builds every ship.
- `yard.level` Shipyard · level {n} of {of}
- `yard.free` The slip is free
- `yard.launched` {ship} is launched
- `yard.busy` The slip is busy: one ship at a time
- `yard.more-gold` {gold} more gold
- `yard.fleet-n` Your fleet ({n})
- `yard.upgrade-ships` Upgrade ships
- `yard.why-slip` Needs its missing Dock back
- `yard.why-level` Needs shipyard level {n}
- `yard.role-skiff` Fast scout
- `yard.role-cog` Trader
- `yard.role-pathfinder` Far explorer
- `yard.role-frigate` Warship
- `yard.role-galleon` Flagship
- `yard.grow-works` The Iron City is yours, and so is its ironclad. Grow your shipyard once more: Houses onto it, anywhere.
- `yard.works` Build an iron works at your shipyard
- `yard.build-ironclad` Build your ironclad at the shipyard
- `yard.rung-6` An iron works
- `yard.more-blocks` {n} more Blocks
- `yard.ironclad` Ironclad
- `yard.role-ironclad` Queen of the sea
- `yard.for-ironclad` The biggest ship there is: steam, sail and iron
