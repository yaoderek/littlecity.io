# Home
Landfall, the fire, settlers, jobs by hand, work and its goods, happiness, days and nights. Every Home agent reads this top section.

## Direction (Derek's words; newest first)

- 2026-12-13, after playing the dev site: "When you click on anything that should give you money, like an
  apple, it should just show the coin going up animation": every paying click, always. "It's also nice to
  see the coins per second." A tree to fell wears "a timber icon", not a hand (order 10). "You don't need to
  show the things you've already found, that's what the almanac is for… the mission logbook should be like:
  build this and this", with its own icon; a new building plays "the new building unlocked animation, and it
  should also give you gold, not just blocks"; "more connected and more clear to the player what to do.
  Even I was a little confused" (order 09). "I really love the aesthetic… it really feels very alive."
- 2026-12-13, the campaign's opening: "Welcome to Empire mode… you start on a boat and maybe it's stormy
  and lightning and your boat crash-lands onto this island." Then "you have some blocks… a couple people…
  I actually don't even need to introduce gold first": blocks first, "then once you start making [things]
  you can start making money, and introducing new concepts."
- 2026-12-13, the early game: "You realise if I do the combinations I can make the different buildings…
  you'll read the almanac to think of new things to build, and in turn that'll create new resources: for
  example building orchards will give you apples, or something you can trade with the traders, or it'll
  increase your happiness." "Right now there's not enough productive buildings, to be honest."
- 2026-12-13, new islands: "You start building bridges across the water to move people over, because if
  you built a house on the other island, people only start from your initial settlement: they have to be
  able to walk over, or you have to boat them over to your new settlement."
- 2026-12-13, the mini-games: "The fishing and the felling are kind of ass to play right now. I would not
  be opposed to just deleting these from the game. First-person tree felling is so [bad], first-person
  fishing is kind of mid… third person everything is better." Director's call: both are removed in the
  core; whether a fishing job returns in the town's view is the lead's to decide.
- 2026-12-13: on the early game he will give "vague directions… here's how things should kind of work,
  here's a couple examples", and "there needs to be a lot of things like this". None given yet for Home
  beyond what is below: ask him for a paragraph, or draft one from this and show him.
- 2026-12-11, after a fresh start: "I don't even understand how to start playing the game, it's not
  intuitive… even I know there's a progression but it's confusing and hard to understand." The guide came
  from this.
- 2026-12-09: "Placing down a house immediately sets it to night time, which is wrong. You should have
  day-night cycles plus seasonal cycles that just go through, plus random weather."
- 2026-12-09: "It's low-key annoying to watch the coin pop up all the time for the windmills. That should
  just be passive income. You should only see the coin pop up on one-time things that don't always happen."
- 2026-12-09: bubbles one size, one colour, their own pop. People must never pass through the ground.
- 2026-12-09, the loop he called good: start on a small patch with a handful of blocks; discovery is
  progress; people move in and the town earns by itself; "a little too many blocks to start. You should
  really have to try to progress"; plain collect-and-build is "mad boring", he wants little things to do by
  hand; no "billion timers like Hay Day"; the goal is "this thriving, thriving city, almost like Factorio.
  Factorio without the factories."

The previous director's reading: what he wants from Home is a town that is visibly alive and at work, where
his own hands matter early and the town takes over later, and where there is always one clear next thing.

## The core (decided by the Survey 2026-12-13; numbers may move a third once played)
- **The opening** (12 s, once, a tap skips): "Welcome to Empire mode" over a night sea, rain, one lantern, lightning, rocks;
  dawn on the beach: the wreck, two people, six Blocks. The fire catches: House in hand, one glowing square, on every seed.
- **One idea at a time**, by doing, nothing of a later idea on screen before it: a roof · a second Block makes a shape (a
  Discovery pays Blocks, never gold) · the almanac · night, the fire, spars · a boat of people, a home each · Orchard: apples
  picked, carried, eaten · Stall: the first load sold shows gold · gold buys Blocks · a chain · a home's wish · the Flag.
  (Slice 03b: the almanac, the chains, the wishes and the Flag are deleted; the Logbook shows what to build.)
- **The almanac** (deleted, Slice 03b): a paper spread, each building drawn as its Blocks with what it gives, three to try next. One voice: the note.
- **Goods.** A productive building makes one good, carried in sight, then eaten (a home is happier per different good reaching
  it on foot), sold or traded (a full till waits) or made into another: Orchard, Pier, Field, Windmill, Bakery, Sawpit, Stall, Inn.
- **By hand**: first-person felling, fishing and mowing are deleted. A hand shows on waiting work; one tap sends the nearest
  free person, in the town's view, paid once: a spar, a ripe crop, a tree. Never a mode, never needed for long.
- **Wanted next, always** (the wish, the almanac and the Flag deleted in Slice 03b): a wish drawn over a door; the almanac's three; from the Flag the boat (Sea: 150 gold, then kit) and
  room. **A second settlement** fills only from the first: on foot over a bridge, or by boat (Sea: take aboard, set ashore).
## Slots (one entry: `src/life/lights/home/<slot>/<name>/`, five files found by name, HOW-TO-WORK; proofs in brackets)
- **Work**, `goods/`: built from, its good, who takes it, worker and load drawn (vineyard, smokehouse). **A job by hand**,
  `hands/`: where the hand shows, who goes, the pay (the net, the harvest). **A visitor or event**, `visits/`: what calls it,
  arrival, one act, leaving (the tide gives back, the storyteller). **A quiet moment**, `moments/`: an hour, who, where (the fire circle, the lamplighter).
## Known faults (seen 2026-12-13; pictures in `.context/survey/` of `wt-studio-home`)
A random seed marked no square (fire on a knoll). Gold in the first 10 s. Night: cold navy, one tap then 100 s. Morning: eleven
things at once, note and card disagree. "Ripe" arrow fells the apple tree. Flag: no square, a red box. Gold piles, nothing to want. Chapter 5 unreadable.

---

## Log

- 2026-12-13: brief written from the first build's notes. No survey yet.
- 2026-12-13, the Survey (order 01). Played the built copy at 1440 × 900 in scripted runs of one to three minutes: three
  fresh starts by the guide alone (seed 7 and two random seeds), then `ready=night, town, away, chains, works` (`flag` now opens `town`).
  Kept as good: the town in daylight (the market crowd at the Stall, a picker with a basket from the orchard, the mill
  and its field, the settlers' boat, smoke, the banner going up with everyone gathered). That look is the one to protect.
- Decided, and why. Gold waits for the first sale because on seed 7 it arrived with the first block and taught nothing.
  One voice, because the note and "The town asks" said different things at the same moment. The first-person harvest
  goes with felling and fishing: third person everywhere. Jobs by hand stay as one tap that sends a person, since the
  spar and the ripe crop already play that way and need no new view. Happiness comes from different goods reaching a
  home, which makes layout matter and ends "one green solves it". A till that fills ends gold piling up while away.
- Orders 02 to 08 are in `home/orders/`. Sea prices the boat (150 gold); the second settlement's boat act is an Ask to Sea.
- 2026-12-30, building again (Home 43): what changed, the numbers and what is left are in `home/building.md`.

## Home 46: container ships, 2026-12-30

Derek: "great works are a little cooked… maybe dry dock lets you build container ships? also we have the port, maybe if you build
port + container ship it generates hella gold income?"

- **Dry dock** builds container ships (`src/empire/lights/sea/boats/freighter.ts`, `docked`): its card is the shipyard's tile. Yards still build faster for each.
- **Container port** is what the great market was: the same kind `greatmarket` in every save, a new name and look. It gives no trade
  route; the routes the old ones gave are counted once from the save and kept (`extra` in the bag `@realm`).
- **A trip** (`realm.trip`): two minutes, paid whole, 1,000 gold as coins on the quay as the last box is ashore. How far she is, is the
  gold made of the trip (`made['ship@<id>']`), so drawing and pay cannot part. Two ships to a port; the second starts so that they never meet at the quay.
  She goes to work by herself when built and a port has room, unless called home. Port broken: she lies idle and goes back when it is mended.
- **Sea fort**: three heavy balls, reach 48, twice a Great gun (`town-attack.rules.ts` GUNS.seafort). It fires in an attack on the town, as towers do.
- **Missions**: the dry dock when it can be bought, then the container port; reward first.
- Scenes: `container-port`, `dry-dock`. Numbers: `../economy/README.md`, Home 46.

## Home 47: many of every building, 2026-12-30
A price climbs by its own kind's count only (CLIMB), what is bought pays in full, houses make works faster (SERVES), and the guide's start
ends with a house near the stall (`house-near`; `house-works` is a mission). Numbers and a ship proposal: ../economy/README.md.
The old recipe (a house and a yard as a Sawpit, Quarry or Brickworks) is gone: in an old save it is a house, its level dropped.
Scenes: `many-factories`, `house-by-works`, `house-near`.

## Home 45: what was cut, and plain prices, 2026-12-30
Gone from Empire: settlement charters, robbers on trade routes and escorts, squalls and the spar, the lamp (its stat, its item, its
reach), every power (lightning, bomb, Big One, fog, wave), the Tools tab, the jellies' sting. Nothing makes her founder. A save that holds
any of it opens, and what was paid comes back once (src/life/lights/home/old-cuts.test.ts).
- **Tools went to:** taking down is a right click; mending the hammer over a broken building, or Mend all; Paint is the last button of
  Blocks (Erase beside it where there is only a finger). Change, the Hand and the Mallet are dropped. Raise, Dig and Level were in Nature.
- **Market post:** a Block costs 20 and sells for 5, always (MARKET). Without a post, buying by the count climbs as before.
- **A town she fired on** asks double for all it sells (SORE), the plain price crossed out; sorry is on the same card and at its
  pier, never over 60% of what the dearest thing there costs her more. It sells while it is angry; its guns and revenge are as they were.
- **"Guard your harbour"** now begins as the first raid ends (it waited for the tools' lesson).

## Home 44: every mission, 2026-12-30

Derek: "have some of them be more dynamic… 'discover xyz town' kind of sucks as a mission, it would happen organically… sinking ships
is good, finding animals is good… 'discover new waters' only points to one spot whereas i could go any direction". The rule now: **a
mission is a fun thing to do, her own way. What happens by itself as she plays is no mission. A pin only where there truly is one
place.** Four rows before "more" (`mixed` in `src/ui/lights/missions/missions.ts`): one of the story's or the next light, two hunts,
one job or place, no two alike; a fight in sight still leads.

**Hunts** (`src/life/lights/sea/hunts`): three on offer, counted whether picked or not, paid on the spot, another kind in its place.
Never the kind just done, never one she cannot do. Let go of, another comes after 90 s. They begin once she is past the start (chapter 4,
or three voyages, and the shipwrecked brought home).

| Hunt | Offered | How it counts |
|---|---|---|
| Sink N ships (2, 3, 3, 4); without being hit; with the mortar, a missile, a plane | from a cog on; the last three only with it | any enemy ship whose last hit is hers or her fleet's |
| Knock out N watchtowers | enough left in her waters | any |
| Shoot sharks, swordfish; beat a giant crab | with a gun | the deck tries them first when a fight is due |
| Meet a whale | from a cog on | within 7 columns; hunted, one comes within 45 s of deep water and stays up blowing |
| Sail with dolphins, glide with a giant ray, the old turtle's chest | any ship | 8 s at her bow; 2 s beside it; its gift. The deck tries them first |
| Visit the seals | while she sails cold water | within 7 columns of one ashore |
| Catch fish, search wrecks, a chest on a beach, things afloat, people on a raft | a net; enough left in her waters | as their own rules count them |
| Ride out a storm; escape a whirlpool | a cog; a frigate and one seen | 8 s in the thick of it, or 2.5 s in its pull, then out, afloat |
| Win a race | the racers' dock found, a quick boat | any race |

**Pay** (`PAY.hunts`): 70, 180, 450, 1,000, 2,000 by her stage, times 0.7 to 1.5 by how hard: about a minute of what her whole town
earns. One done every 5 to 7 minutes at sea takes the campaign from 4.1 h to 3.9 to 4.0 h (sailing 60% of the time), 4.6 h to 4.5 h
(35%): 2 to 5% (`economy/model.py`, "Home 44"). A missile's own 1,000 is on top of its hunt.

Every mission before, and what became of it:

| Mission | Now | Why |
|---|---|---|
| The first minutes (house, second house, tree, new ground, stall, orchard) | kept | the guided start works as it did |
| Mend the boat, set sail, the first sail's errand | kept | the start |
| A shop, a stall, a bakery while she waits for gold; bread | kept, one of the story's at a time | each shows what it earns |
| Dock, shipyard, first ship, take the helm, sail out | kept, one at a time | the story's spine |
| Light the next lighthouse | kept, always there | the spine |
| The great wonders | new: up to three more she can reach, under "more" | always there to pick, in her own order |
| Discover new waters (one spot) | now "Explore somewhere new": no pin, any new area does it | any direction |
| Talk to a town | dropped | finding one happens by itself |
| Ask a town to join; make up with it | kept, only within 70 columns of it | a choice, not a visit |
| Take a town that fights her; a town's own deed | kept (near only already) | a fight; a choice |
| Next ship | kept, under "more" | a goal, not something to do now |
| First charter, trade route, great work, earner | kept as the one job when they can be done | hers to choose |
| Mend broken buildings | kept, below the story's | a chore, but how they work again |
| Guard the harbour; the fleet's lesson | kept | once each, a new thing to do |
| Buy a fishing net; unlock the mortar | dropped | shopping is no mission; the first wreck gives a net |
| Fish here (first shoal) | dropped: a hunt | fish anywhere |
| Dolphins speed her along | dropped: a hunt | it named what was happening already |
| Watchtowers (the nearest, wherever it was) | only in a tower's sight; else a hunt | any of them |
| Race in the Stacks | now "Win a race in the Stacks", until she has | it ended as she found the dock, and paid nothing then |
| A merchant's cargo; a raider with a price; treasure map; an old chart's area; red pair; grey navy | kept; they take turns as the one job | real places, or ships to sink |
| A trader with a rare thing | kept (near only already) | a choice |
| Warships, harpooners and the ship they took, kraken, serpent, Angler and its light, Sirens, town attacked | kept as they were | fights that come upon her |
| The Iron City, a wonder's task, gold afloat at a wonder | kept as they were | what she is in the middle of |
| Storm, whirlpool (keep clear) | kept, a danger's line | a way out, no mission |

A save that had picked a row that is gone lets it go without a word. The hunts' bag (`state.content.hunts`) is new and reads empty when
broken. Scenes: `missions-hunts`, `hunt-whale`.
