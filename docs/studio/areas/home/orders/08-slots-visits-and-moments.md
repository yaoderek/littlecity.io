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

## Director, before the start (2026-12-14)
Since this was written: there are no workers in an Empire (Home 12, 12b: a building works the moment it stands;
every home is lived in, 12c). People still walk, carry and gather to be seen, never as a cost or a wait. The town's
own ships lie at berths (`berths()`, Sea 06b); the trader comes to hers (Neighbours 04): a visitor from the sea keeps
off every hull and pier (`voyage.hulls()`, Sea 14 and 18). The first boat's "E to interact" and the click-aimed
crosshair are Derek's: a visitor is acted on by a tap on it, as written. Gold comes as a coin only for one-time things.
Neighbours 07 and 08 wait on this order. Browser: yes, port 5349; Fighting 06b runs beside on 5350. About 130 turns:
stop at 150, Result written.
