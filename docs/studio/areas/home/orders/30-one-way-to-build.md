# Home 30 One way to build      (core)

## Derek, 2026-12-23
"make the gameplay more intuitive as well like some things like the weird one-time build things are cool but unintuitive as a mechanic and
confusing as to how dynamic it can truly be"

## What is wrong (open `?empire=new&ready=harbour-full` and see)
Most things are built from the bar, wherever the player likes. But the Sea fort, the Dry dock, the Great market, the Market post and the Gun
float as tags over spots the game chose, each once, each with its own way: "Lay the first stone", "Build on", a tag that is a price. The
shipyard grows only by filling the pale squares it shows, in one fixed shape. So the player cannot tell what is theirs to shape and what is
fixed, what may be built twice, moved or taken down, or what a tag over the water even is.

## The one rule
**Everything is built the same way: pick it on the bar, see what it will be and do, set it down where it fits, build as many as you like.**
1. These buildings come off the map and onto the Buildings tab, each with its picture, its price and, on hover, the one plain thing it does.
   In the hand it shows itself whole on the ground or the water, says in a few words why a spot will not do, and shows good spots softly.
2. One price, paid once, and it rises before your eyes: no first stone and building on. It can be erased, undone and built again like any
   other building. A second one is allowed and plainly adds something, or if one is truly enough the bar says "Built" and why.
3. **The more you build onto it, the more it is.** Where a building grows (the shipyard, the block works, a dock), any sensible shape counts:
   more slip, a bigger shed, more quay, wherever the player adds them, not only on the pale squares. As a piece is held near, the building
   itself says what it would become ("Shipyard level 3: builds the pathfinder"). The pale squares stay as a hint for the first time only.
4. Tags over the world are only for things already there that can be clicked. None is an advertisement for a building.
5. Look through the rest of the Empire for things with a way of their own (charters, the routes' tab, mending, the first dock, towers taken,
   raising a fallen lighthouse) and bring each to the same rule, or cut it. List each: what it was, what it is now. A lighthouse to mend is
   a place in the story and stays where it is, but the click, the price and the rising are the same as everywhere.
What stands in an old save goes on standing and working; what was half paid for is finished as a gift.

## How to know it is right
Walk through it as somebody who has never played: each building found, understood, placed and grown without a sentence being read twice. Fewer
words than today, not more. The Missions still lead through the start in Derek's order (`slice/orders/04b`), their hints still true.

## Yours
`src/ui/lights/works/`, `src/empire/lights/home/great-sites.ts` and `works.ts`, the tray's Buildings tab, the shipyard's reading of its shape
(`src/empire/lights/sea/yard.ts`). Sea 40 is adding the ironclad's step to that same yard now: leave its step alone, and expect to merge it.
Scenes `one-way` (the Buildings tab open, gold in hand, room to build) and `yard-any-shape` (a shipyard grown in a shape of her own).

## Rules
Follow `docs/studio/WAVE-2026-12-22.md` (model Opus 5.6; the queue; pictures at full size; nine languages; the Free digest stays
`a3a8703fb59950ff03cc9336e7dadfab8110c48a`; `tools/free-graph.test.ts` passes; old saves load). Before you report, start the
Free game and the Empire through the dev server (`node tools/starts.mjs <a free port>`): no page errors. Several agents work side by side:
stay in your own files as far as you can, and name in your Result every shared file you changed.
The helm's view is new since 2026-12-23 (`src/empire/jobs/helm.ts`): the eye about 52 degrees up, down to the horizon as the mouse goes up.
Judge everything at sea from that view. W sails, S backs, A/D steer; the mouse only looks and aims. Do not change that.
Speed was hard won: 60 frames a second at 2560x1440. No allocation every frame, far things sleep; measure your scene before and after.

## Result
Everything is built the same way now: pick it on the bar, see it whole and what it does, set it down where it fits, as many as you like.

### What the game does now
- **Market post, Great market, Dry dock and Sea fort are on the Buildings tab**, real buildings like any other: a picture, one price
  (200, 4,500, 3,200, 6,000 gold; each further one half as dear again) and on hover its name and the one thing it does. In the hand each is
  drawn whole on the ground or water, small flags stake out a good place, and a red line of a few words says why a spot will not do ("Goes on
  open water"). Set down, it rises in four stages in under four seconds. It can be erased (it goes back in the hand), undone and built again.
- **A second one adds the same again**: a dry dock builds ships faster still, a great market gives every harbour one more route, a post
  settles prices faster, a fort guards the water round itself.
- **The shipyard grows in any shape.** Docks and Houses count wherever they join it (within ten squares of its slip). Held near it, the piece
  says "Shipyard level 3: Pathfinder", or "4 more: shipyard level 4, Frigate". The pale squares come of themselves only for the first yard
  and its first growing; after that only when "Show me" is pressed.
- **Block works and docks grow by being built onto.** Two sawpits side by side are one of level 2, five are level 3, and never make less than
  they did apart; two Factories are a level 2. A dock pays once, twice, three times at 1, 8 and 16 Docks. The piece in hand says so.
- **No tag over the world advertises a building.** What is left can be clicked and is already there.

### Things that had a way of their own: what each was, what it is now
| What | Was | Is |
|---|---|---|
| Sea fort, Dry dock, Great market | tags over spots the game chose, once each, a first stone and three more payments | on the bar, one price, anywhere they fit, any number |
| Market post | a tag that was a price, on one chosen spot | on the bar; its card (buy and sell) is as it was |
| The Gun | a price tag on the pier | not a building: bought on the first boat's card, on the Guns row, like every ship's guns, once she has a yard |
| Shipyard levels | five fixed shapes on pale squares | as many Docks or Houses joined on, in any shape |
| Block works levels | a button on the card only | another set against it, or the button |
| A dock | the same pay however big | the bigger, the more it pays |
| The first dock | its squares marked, and a "Needs a pier" tag on the wreck | any Dock on the water; the squares are a first hint; the tag is cut |
| The Fallen Tower | "Raise the stones", four presses, free | "Raise it: 300 gold", one press, one price, all four pieces rise in turn; then "Light it" |
| Mending the first boat | the hammer and its price over her | the same: she is there, one click, one price |
| Mend tool | price at the pointer | the same |
| Settlement charter | a tag on a standing settlement's standard, first one free | the same: a choice for a place that stands, not a building |
| Trade routes | Trade tab of a ship's card | the same: an order to a ship, not a building |
| Lookout towers, outposts | hers once their guns are down | the same: won, never built |
| Trading post's chart | a price at a place she sails to | the same: something sold there |

### Old saves
What stands goes on standing. A harbour building half paid for is finished as a gift, set down where it stood (`old-works.ts`). A Fallen
Tower half raised stands whole. Works that already stood side by side never make less than before.

### Numbers
- Free digest `a3a8703fb59950ff03cc9336e7dadfab8110c48a`, unchanged; `tools/free-graph.test.ts` passes.
- 2560 × 1440, headless, one reading of seven seconds each, script time in a frame (middle / 95th of a hundred), before → after:
  `harbour-full` 5.1 / 7.8 → 5.9 / 8.5 ms; `great-work` 4.2 / 6.6 → 3.4 / 5.2 ms. `one-way` 4.3 / 6.4 ms, and with a Dry dock in the hand
  and the pointer moving 6.1 / 10.9 ms (the worst hundredth 23 ms). Frames 16.7 ms apart in all of them. The Mac was shared, so a difference
  under a millisecond says little.
- `tools/starts.mjs`: Free, a new Empire, `harbour-full` and `voyage` all start with no page errors.

### Tests
Types and lint clean. Passing: the works, the great sites, the realm, the middle game's model, the yard (kept, any shape), the shipyard card,
the guide, Missions, the Fallen Tower, the lines in nine languages, `empire-kinds`, the guide's list. New: `old-works.test.ts`, `joined.test.ts`.
In `townmaker.test.ts` one test failed for want of the new names on its list; it was run again alone after the mend, the rest passed before it.

### Pictures
In `.context/home-30/` of this workspace (1440 × 900): the Dry dock in the hand and rising, the second Market post, the Great market, the
Sea fort, the yard saying "3 more: shipyard level 4, Frigate", two brickworks becoming one, the Gun's row, the Fallen Tower rising.

### Not done
- No phone pictures. The bar has up to thirteen Buildings now; how it scrolls on a phone wants a look.
- The new translations have not been read by a native speaker.
- Not walked through from a new game to the first ship by hand: the start's order is held by the guide's tests only.
- With a Dock in the hand, a click on the shipyard itself still opens its card, so water hidden behind its house cannot be built on without
  turning the view.
- Prices of the four harbour buildings and the raising of the tower (300, free before) are mine: for Derek to feel.

### To merge
Sea 40 is on `lights/main` already. A trial merge (nothing written) conflicts in five files: `lights-api.ts`, `sea/yard.ts`,
`ships/yard-hover.ts`, `guide/half-hour.ts`, `shipyard.ts`. Keep both sides, and:
- its part `works` belongs in `GROWN` and `SHAPE`: the any-shape counting then takes twelve Houses for it by itself;
- `PieceKind` keeps both `'works'` and `'more'`; `YARD_ASK.works` may use `yard.grow-house`;
- `becomesLine` should read the level from `partsOf(true)`, not `YARD_PARTS`; `yard.why-*` and `yard.next-*` by part are gone, one line says it.

### Shared files changed
`src/app/{lights,main}.ts`, `src/app/ready/works-lots.ts`, `src/core/{kinds,whole}.ts`, `src/world/{world,land}.ts`, `src/world/big/save.ts`,
`src/empire/lights-api.ts`, `src/empire/lights/shared/{blocks,clock,tuning}.ts`, `src/empire/lights/sea/{rules,yard}.ts`,
`src/life/lights/{sea,ships,towns}/start.ts`, `src/life/lights/sea/acts/{gun.show,gun.lines,raise.act}.ts`, `src/life/lights/ships/yard-hover.ts`,
`src/life/lights/lighthouses/fallen-tower/`, `src/life/{birds/town,mischief/engine,mischief/ground,town/chains/build}.ts`, `src/fly/solid.ts`,
`src/gen/damage/field.ts`, `src/render/worldmap.ts`, `src/rules/roles/R-K06.whole-works.rule.ts`, `src/style/palette.ts`, `src/guide/entries.ts`,
`src/vocab/empire-work.vocab.ts`, `src/ui/{icons,interface,pieces}.ts`, `src/ui/lights/{dock,gate,index,recipes,shipyard,words,yard.lines}.ts`,
`src/ui/lights/guide/{half-hour,realm-todo}.ts`, `src/i18n/locales/*.json`.
