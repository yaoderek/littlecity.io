# 08 the slots "a visitor or event in the town" and "a quiet moment", two proofs each         (core)
Model: Opus   Branch: studio/home/08-slots-visits-and-moments   From: lights/main once 03 and 05 have merged
Starts: after 03 and 05 (it needs the night's look and the wish). May run beside 06 or 07. Browser: yes; judged by eye.

## What the player gets
The sea gives back the wreck's cargo a piece at a time, and a storyteller walks in out of the dark with a
lantern and leaves an idea in the almanac. At dusk the town sits round its fire, and later a lamplighter
walks the paths. After this order a new visitor, event or quiet moment is one small folder.

## Done when
- **Both slots follow `HOW-TO-WORK.md`, "Adding one piece of content"**: one folder, five files found by
  name (`<name>.rules.ts`, `.show.ts`, `.lines.ts`, `.scene.ts`, `.test.ts`), numbers in the rules file,
  no list edited anywhere. Each slot has a `README.md` (at most 40 lines, ten of them "how to add one")
  and a `_template/` folder. Where that section and this order differ, the section wins.
- **The slot for a visitor or event**, `src/life/lights/home/visits/<name>/`. One entry says: what in the
  town calls it, always a fact (a first, a count reached, a building made), never the clock alone and
  never twice for the same fact; where it comes from (the sea, the dark, the hill) and that its coming is
  seen for eight seconds or more; where it stays; its one act, a single tap on it, with what it gives or
  asks; that it waits until acted on or leaves at a named hour; its leaving, seen; and the one thing it
  leaves that stays in the town. Its words are on a paper tag, never bare on the town. Only what it
  leaves is saved. The deck (`visits.system.ts`): one visitor in a town at a time, the rest wait their
  turn in the order they were called; none before `people` is known, none during a raid.
  - **The tide gives back** (`ready=tide`). Eight firsts each call one piece of the wreck's cargo to the
    wet sand at the next dawn, glinting: the first night passed, the first settlers, the first sale, the
    first loaf, the first wish answered, the Flag, 20 people, 30 people. Tap it: two people wade out and
    carry it up. In order: a barrel (30 gold, one coin; held back until gold is known), a crate of nails
    (3 Blocks), the ship's bell (hung on a post by the fire; it rings as each boat comes in), a sea chest
    (60 gold, 2 Blocks), the captain's chart (the nearest dead lighthouse pencils in on the horizon and
    the map, through Sea's `nextLighthouse()`), a cask (the next Stall is free), the figurehead (a piece
    to stand in the town; a green to the homes near it), the stern lantern (hung at the pier, lit every
    night). A piece waits until it is taken. Pictures: `08-on-the-sand.png`, `08-wading.png`,
    `08-bell.png` (hung by the fire).
  - **The storyteller** (`ready=storyteller`). Called when five buildings have been found and one more
    is offered but unfound, and again at each five more. At dusk a figure with a lantern on a staff
    comes along the shore out of the dark; people leave their doors for the fire. Tap him: he tells of
    one unfound building; its drawing is pinned with a ribbon on the almanac's left page and its plot is
    pencilled on the ground. He sits the night at the fire and walks off up the shore at dawn. No price.
    Pictures: `08-lantern-coming.png`, `08-telling.png` (the town gathered), `08-ribbon.png` (the page).
- **The slot for a quiet moment**, `src/life/lights/home/moments/<name>/`. One entry says: its hour (dawn,
  noon, dusk, night); what the town must have; who takes part, never somebody carrying a load; where. It
  pays nothing, changes no number, saves nothing and answers no tap. Its drawing is twenty seconds or
  more worth watching, and differs from one day to the next by who comes and where they sit. The deck
  (`moments.system.ts`): at most one moment at a place at a time; a visitor at the same place joins it.
  - **The fire circle** (`ready=fire-circle`, and it must show on the first night of a new Empire with
    two people). At dusk, with the fire lit, everyone not at work comes to it and sits on logs and
    crates; one plays a fiddle, a child chases sparks, their shadows lie long across the sand. As the
    night deepens they go in one door at a time, each window amber, then dark. Pictures:
    `08-circle-two.png` (the first night), `08-circle-town.png` (twelve people), `08-going-in.png`.
  - **The lamplighter** (`ready=lamplighter`). From the first dusk after the Flag, in a town with paths:
    one person with a long pole walks them and lights each lamp in turn (the town's own lamps; where it
    has none, a lantern at each door), so the town lights one pool at a time. At dawn she puts them out
    the same way. Pictures: `08-half-lit.png` (pools behind her, dusk ahead), `08-all-lit.png`.
- Tests: each entry's rules through `createEmpire` with that entry alone (the tide's eight in order, held
  back by ideas; an old save past several firsts is owed its pieces one dawn at a time, not all at once);
  each deck with two entries and with none; one that opens each scene as the shell does. `__lc.costs()`
  in `ready=fire-circle` with 30 people: life p95 at most 2 ms. Glossary: the four names. Free build's
  digest unchanged. Pictures in `.context/home-08/`.

## Yours to touch
`src/life/lights/home/visits/**` and `src/life/lights/home/moments/**` (all new),
`src/empire/lights/home/**` (the hooks the decks need, nothing else), `docs/empire/glossary.md`.

## Read
`docs/studio/areas/home.md` (top). `docs/studio/HOW-TO-WORK.md`. `src/life/lights/sea/met/driftwood/`
(the folder to copy).

## Not in this order
Traders and raids (Neighbours, Fighting). Sound: the fiddle and the bell are seen, not heard, until a
sound card. More entries: each is a card. Build in this order: the moments slot and the fire circle, the
visits slot and the tide, the storyteller, the lamplighter. At turn 120 finish the one in hand and stop;
an entry not begun becomes a card order, written into the Result with its paragraph from above.

## Result   (the builder fills this in, then stops)

**Done.** Of the four entries, two are built: the moments slot with the fire circle, and the visits slot with the
tide (as far as below). The storyteller and the lamplighter were not begun; their card orders are at the end.

- Moments slot, `src/life/lights/home/moments/`: README, `_template/`, and `moments.system.ts`, the deck. The deck
  allows one moment at a place, `join`s a visitor in, and lists `guestsAt`. The rules side is
  `src/empire/lights/home/moments.ts` (`Moment`, `dayOf`).
- Fire circle, `moments/fire-circle/`, with its five files and a second scene:
  - At dusk, with the fire placed and two or more people, people from the doors within 18 columns walk out.
  - They sit on a seeded ring of logs and crates; up to 12 come.
  - A fiddler plays and a child chases sparks. If the circle has no fiddler of its own, one of the landing's
    sitters plays.
  - They go in one door at a time, from 0.2 to 0.85 of the night.
  - It pays nothing, saves nothing and takes no tap.
- Visits slot, `src/life/lights/home/visits/`: README, `_template/`, and `visits.system.ts`, which records who is drawn
  where and sits a visitor in with the moment at that place.
  - The rules deck, `src/empire/lights/home/visits.ts`, lets one visitor in at a time; the rest wait in call order.
  - No visitor comes before people are known or during a raid.
  - The deck is told the sky's part from one hook at the top of `rules.ts sky()`, and `here()` is restored on load.
- The tide gives back, `visits/tide/`:
  - Eight firsts each call one piece at the next dawn, in order: barrel, nails, bell, chest, chart, cask,
    figurehead, lantern.
  - The barrel waits until gold is known; until then the pieces after it may pass it.
  - A piece floats in over 9 seconds to the tide line in the fire's light, at least 3 columns from the wreck.
  - It lies there glinting under a paper tag ("A barrel washed in", nine languages) until tapped.
  - One tap on the piece carries it up to the fire. Gold rises as one coin, Blocks as cards.
  - The barrel pays 30 gold, the chest 60 gold and 2 Blocks, the nails 3 Blocks. The chart pencils
    `lighthouseNext()` into the save.
  - The save holds only the pieces given, the one lying, and the chart.
- **Tide: what is left.** The rules do the order, the hold, the payment and the save. The drawing does not yet:
  - two people wading out for a piece (for now the piece itself goes up the beach);
  - the bell ringing as each boat comes in;
  - the cask's free Stall (it is saved as given, but nothing reads it yet);
  - the figurehead's green to the homes near it;
  - the lantern hung at the pier.

  So `08-wading.png` and `08-bell.png` were not taken.
- `docs/empire/glossary.md` has the four names: visit, quiet moment, the tide gives back, fire circle.

**Pictures** (`.context/home-08/`, built game, port 5349):
- `08-circle-two.png`, `ready=fire-circle`: the first night. One settler sits on a log by the burning fire, with the
  wreck behind. The landing's two go off for spars, so the first night shows only their log, a fiddle when one sits,
  and sparks.
- `08-circle-town.png`, `ready=fire-circle-town`: the chapter 2 town at nightfall, about a dozen people on logs and
  crates round the brazier.
- `08-going-in.png`: the same scene about 44 seconds later. The logs empty one by one and people walk to their doors.
- `08-on-the-sand.png`, `ready=tide`: the barrel lies on the river shore beside the blue house, under its paper tag
  "A barrel washed in", with the wreck and the fire to the left. The roof hides part of the barrel; see Asks.

**Prepared scenes:** `?empire=new&ready=fire-circle`, `?empire=new&ready=fire-circle-town` and
`?empire=new&ready=tide`. In the tide scene, tap the barrel and a coin rises (+30).

**Tests run**, via `tools/turn.sh heavy`, all passing:
- `npx vitest run src/life/lights/home/visits src/life/lights/home/moments` (15 tests):
  - each entry's rules alone;
  - the tide's eight in order, each waiting until taken;
  - the barrel held back until gold is known;
  - an old save owed its pieces one dawn at a time, and the lying piece reloaded;
  - none before people, none during a raid;
  - each deck with two entries and with none;
  - the three scenes opened as the shell opens them;
  - a visitor joining a moment.
- `npx tsc --noEmit -p .` is clean, and eslint on the three folders is clean.
- `__lc.costs()` life p95 was 0.8 to 1.1 ms in the fire-circle town scene at 28 people. The scene has 28, not 30.

**Free line:** `node tools/digest.mjs | grep -v '^empire\.' | shasum` gives
`78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` after both code commits.

**Asks**
- landfall.system.ts: let the landing's two sit at the fire through the first night, so the first night's circle is
  two people.
- Town (empireLight): windows amber while the circle sits, then dark as each goes in. They are lit all night now.
- Ground shadow: a soft ground-shadow piece for long fire-lit shadows. Flat dark strips read as objects on the sand,
  so I took mine out.
- The tide picks its sand by `tidePoint` in the fire's light. It should also avoid spots hidden behind a building
  from the default view, and stay clear of `berths()`. Piers stand in water, so no hull is near the tide line.

**Card orders not begun**
- **Home 08b, the tide's keepsakes.**
  - Two people wade out for a piece: walkers from the nearest doors, knee-deep, carrying it up between them.
  - The bell hangs on a post by the fire and rings as each boat comes in (voyage's arrive event).
  - The cask makes the next Stall free (read `given` in the build price).
  - The figurehead stands in the town and adds a green to the homes within 4 columns.
  - The stern lantern hangs at the pier and is lit at night.
  - Pictures: `08-wading.png`, `08-bell.png`.
- **Home 08c, the storyteller** (`visits/storyteller/`, `ready=storyteller`).
  - He is called when five buildings have been found and one more is offered but not found, and again at every
    five more.
  - At dusk a lantern figure comes along the shore, off hulls and piers, seen for 8 seconds or more.
  - One tap on him pins an unfound building's drawing with a ribbon in the almanac and pencils its plot on the
    ground.
  - He sits the night at the fire, joining the fire circle through `visitorsOf(stage).come('storyteller', 'fire')`,
    and leaves at dawn.
  - The save holds only the ribbons.
  - Pictures: `08-lantern-coming.png`, `08-telling.png`, `08-ribbon.png`.
- **Home 08d, the lamplighter** (`moments/lamplighter/`, `ready=lamplighter`).
  - From the first dusk after the Flag, in a town with paths, she walks the paths and lights each lamp in turn with
    a pole. Where there are no lamps, she lights a lantern at each door.
  - At dawn she puts them out the same way.
  - She claims the place 'paths' in the moments deck. She pays nothing and saves nothing.
  - Pictures: `08-half-lit.png`, `08-all-lit.png`.

## Director, before the start (2026-12-14)
Since this was written: there are no workers in an Empire (Home 12, 12b: a building works the moment it stands;
every home is lived in, 12c). People still walk, carry and gather to be seen, never as a cost or a wait. The town's
own ships lie at berths (`berths()`, Sea 06b); the trader comes to hers (Neighbours 04): a visitor from the sea keeps
off every hull and pier (`voyage.hulls()`, Sea 14 and 18). The first boat's "E to interact" and the click-aimed
crosshair are Derek's: a visitor is acted on by a tap on it, as written. Gold comes as a coin only for one-time things.
Neighbours 07 and 08 wait on this order. Browser: yes, port 5349; Fighting 06b runs beside on 5350. About 130 turns:
stop at 150, Result written.

## After the merge (director, 2026-12-14)
Merged as far as it went. The Free line unchanged, typecheck and eslint clean, home tests 27 files and 139 passed,
every-scene seeds 1, 7, 12, 23 all pass. Seen: `08-circle-town.png` (a dozen round the fire at dusk, warm, alive: the
kind of thing Derek asks for) and `08-on-the-sand.png`, where the barrel lies up on the bank behind a blue house's
roof, its tag over the roof: not on the wet sand. That comes first in 08b. Next: 08b (the tide seen and its keepsakes,
with the landing's two at the first night's fire and the windows going dark one by one), then 08c (the storyteller)
and 08d (the lamplighter) as written above. Neighbours 07 and 08 are unblocked.
