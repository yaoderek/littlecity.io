# World cards: filling the sea, one region or one place kind each

Owner: World lead. These follow `WORLD-PLAN.md` and orders 06 to 08. A card is a short order for one agent of about
60 to 90 turns (stop at 110). The director copies a card into `orders/NN-<name>.md` when it is cut, adding the port
the board gives.

## What every card does

- **Model:** Opus. **Branch:** `studio/world/NN-<name>`. **From:** lights/main.
- **Merged first:** World 07, and World 08 for any card with guarded places. A kind card must be merged before the
  region cards that use its kind.
- **Read first:**
  - `docs/studio/HOW-TO-WORK.md`;
  - `docs/studio/areas/world/WORLD-PLAN.md`;
  - World 07's order and Result (the slot, and the Greenwood as the pattern to copy);
  - World 08's, if the card has guarded places.
- **Touch only:**
  - your region file, `src/world/big/regions/<region>.region.ts`;
  - your new kind's folder, `src/life/lights/places/<kind>/`;
  - your signature's folder;
  - a new variant in an existing kind's `.place.ts` (adding only; never change an existing variant);
  - new payments in `src/empire/lights/places/tuning.ts` (adding only).
  Never edit main.ts, lights.ts, lights-ready.ts, empire.ts, state.ts, clock.ts, context.ts, another area's
  tuning.ts, eslint.config.js, `src/i18n/**`, or any `*.system.ts`.
- **Placing by hand:**
  - pick every place's x and z yourself;
  - pass `src/world/big/regions/places.test.ts`: 12 from block lines, 40 apart middle to middle, 10 edge to edge,
    24 off a wonder's box (a guarded wonder's outposts excepted), off road lights and buoys;
  - at most 3,000 place blocks in the region;
  - every structure under 150 cells except the signature;
  - a place within 60 columns of every open-sea column of the region, and at most 3 within 60.
- **Look:** palette only, the region's palette subset, existing piece kinds, never grey. Trees come from the ground
  (WORLD-PLAN §4).
- **Lines:** names, hover tags and said-lines through `t()` in all nine languages, in the same commit. Plain,
  short, a sailor's world.
- **Pictures** at 1440 × 900 in `.context/world-NN/`, every one opened:
  - `<region>-sail.png` from the region scene after 20 s of sailing;
  - `<region>-map.png`;
  - `<signature>.png`;
  - one `place-<kind>.png` for a new kind.
- **Scenes:**
  - `ready=<region>`: her best ship for that ring, at the region's first road light;
  - `ready=<signature>`;
  - `ready=place-<kind>` for a new kind.
- **Tests:** targeted only, through `tools/turn.sh heavy`: `src/world/big/regions`, `src/world/big/save-shape5`,
  your folders, `src/life/lights/opening/before.test.ts`. Also eslint on your files, and every-scene for your scenes
  on seed 7.
- **Free line:** `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` before and after.
- **Saves:** bump your recipe's `version` if you change it. The re-lay keeps her towns (World 06).

## Kind cards (cut these first)

**K1 Reef and shoal** (`reef`).
- Land only: rock just under or just over the water, in a seeded maze 20 to 40 across, with one or two ways
  through a boat fits.
- Her hull is stopped by the rock (it is land) and grounds gently, with no damage.
- One variant in three holds a wreck at its middle.
- Scene `place-reef`.
- Used by the Wreck Coast, the Banks and the Stilt Shallows.

**K2 Sea stack and arch** (`stack`).
- Pillars of rock 6 to 14 across, land up to height 14, sheer.
- Variant 1 is two stacks joined by a natural arch she sails under, 12 or more levels clear (`solid.ts` lets her
  pass). Birds' white on the tops is stone pieces.
- A landmark: one far draw.
- Used by the Stacks, the Hanging Crags and the Strait.

**K3 Old causeway** (`causeway`).
- A row of stone arches 30 to 40 long across a channel, 12 or more levels up.
- One span has fallen and blocks a short way through. Blast the rubble and a shortcut opens, and the line "The old
  road is open."
- Used by the Drowned Reach and the Colossus Harbour.

**K4 Survivor town** (`survivor-town`).
- 28 to 36 across, up to 600 blocks.
- A walled town of 14 to 20 houses with a square, a fountain and a pier.
- E at the pier the first time: the mayor's line and 150 gold. It is friendly afterwards, and her ships may berth
  there.
- Used by the Banks, the Middle and the Colossus Harbour.

**K5 Dockyard** (`dockyard`).
- 24 to 30 across, up to 400 blocks.
- Two slips with a hull half built on one, cranes (tower and fence pieces), a harbour wall with two cannons.
- Guarded: taken the World 08 way. Once taken it is her forward shipyard, building what her home yard builds, at
  home prices. Ask Sea for the yard hook if one is missing.
- Used by the Iron Anchorage.

## Region cards (one each; the kinds named must be merged)

Each card lays the mix in WORLD-PLAN §6: about 12 places in ring 1 and 2, about 10 in ring 3, and 8 in the Great's
Waters, World 06's road lights already standing.

**R1 the Stilt Shallows** (0,1), round the Sky Village. Ring 1, unguarded. Needs K1.
- **Stiltwater** (signature): about thirty houses on dock-piece stilts over a wide sand bar, joined by boardwalks,
  yellow and wood.
- Two fishing villages, a reef, three small sand islands with palms, a hermit, a wreck, a trading post.
- Ground: sand flats, heights 1 to 2.

**R2 the Drowned Reach** (1,1), round the Cathedral. Ring 1, unguarded. Needs K3.
- **the Bell Tower** (signature): a drowned town's church tower out of the water, walls of streets just under it.
  E: the bell rings and the drowned town's line.
- A causeway, two ruins half under water, a divers' village (fishing-village variant 2, grey stone), a shrine on a
  rock, a wreck, a small island, a hermit.
- Ground: broken islands, willows.

**R3 the Hanging Crags** (2,0), round the Upside-Down City. Ring 2, unguarded. Needs K2.
- **Ledge Town** (signature): houses in four tiers up a crag of height 12, stairs between, rope (fence pieces).
- Two stacks, an arch, a goatherds' hut (lone house on a high ledge), a ruin, standing stones on a summit, a ruined
  watchtower, a trading post.
- Ground: tall rock islands, heights 8 to 14, pines.

**R4 the Strait** (2,1), round the Sea Wall. Ring 2, guarded. Needs K2.
- **the Toll House** (signature): a customs fort on a rock in mid-channel, two cannons, guarded and taken the
  World 08 way. Taken, the Sea Wall's lesser channel tolls stop.
- One outpost, an armed watchtower, two stacks, a wreck, a fishing village under the cliffs, a hermit.
- Ground: long ridges either side of channels, pines and bush.

**R5 the Middle** (2,2), round the Floating Isles. Ring 2, guarded. Needs K4.
- **the Crossroads Inn** (signature): an island where three road lights meet. An inn with a courtyard, stalls of
  every region's colour, a pier on each side.
- A survivor town, two fishing villages, three small round isles with fruit trees, a shrine, a wreck.
- Ground: small rounded isles, gardens.

**R6 the Banks** (0,2), no wonder. Ring 2, unguarded. Needs K1 and K4.
- **Herring Town** (signature): the biggest fishing town, drying racks (fence pieces) along a 30-long pier, pink
  and yellow houses.
- A survivor town, two fishing villages, two reefs, a wreck, a hermit, a trading post.
- Ground: flat sand banks, palms.

**R7 the Wreck Coast** (0,3), no wonder. Ring 3. Needs K1.
- **the Ship Graveyard** (signature): a bay of a dozen hulks, two passable. Sail through for salvage, one hulk each.
- Three reefs, a wreckers' camp (raider-camp variant 1), two wrecks with lines, a hermit, a small black-rock
  island.
- Ground: black rock (stone ground), bush.

**R8 Babel's Reach** (3,0), round the Babel Spire. Ring 3, guarded.
- **the Scribes' Steps** (signature): a stepped library ruin of marble and pillars. E at the top: the scribes' line,
  and every ruin in ring 3 is marked on her map.
- Two outposts, two ruins, standing stones, a ruined watchtower, a small marble isle with cypress.
- Ground: stepped stone isles, cypress.

**R9 the Iron Anchorage** (3,1), no wonder. Ring 3, guarded: the Iron Fleet's home. Needs K5.
- **the Iron Dockyard** (signature, a K5 dockyard at its full 30).
- Three outposts (dark stone, the Iron Fleet's flag), two armed watchtowers, harbour moles, a wreck.
- Outposts here have two sloops each.

**R10 the Grey Court** (3,2), no wonder. Ring 3, guarded.
- **the Grey Keep** (signature): a castle on a rock of height 10, four cannons. Taken, the region is hers.
- Two outposts, an armed watchtower, a ruin, a hermit, three small pine isles.

**R11 the Stacks** (2,3), no wonder. Ring 3, guarded. Needs K2.
- **the Raiders' Nest** (signature): a camp across five stacks joined by rope bridges (fence on arch pieces), with
  four longships. Beaten, the stash floats (400 gold).
- Two raider camps, five stacks, two arches, a wreck.

**R12 the Colossus Harbour** (1,3), round the Colossus. Ring 3. Needs K3 and K4.
- **the Old Harbour** (signature): a ruined port city on the shore beside the Colossus's channel. Marble
  colonnades, a fallen lighthouse, a market square, half of it standing.
- A survivor town, a causeway, two ruins, a fishing village, a wreck, a small isle.

**R13 the Great's Waters** (3,3), round the Great Lighthouse. Last; guarded.
- **Last Light** (signature): a lamp keepers' village on bare rock, every house with a lamp on its roof (dark until
  the Great is lit, then lit).
- Three outposts, two armed watchtowers, a wreck of a great ship, a ruined watchtower.
- Nothing green. 8 places.

## Look card

**L1 Region seas.** Owner: Look.
- Each region's sea tint from the WORLD-PLAN §4 table: at most ±8% lightness and ±10° hue inside the water ramp,
  never grey, blended over 48 columns at block borders.
- The near sea is unchanged.
- One `<region>-sea.png` per region, and a map picture showing all fifteen.

## Asks to other areas (written as their cards)

- **Sea, S-pathfinder:** a fourth yard ship for exploring.
  - top 2.8, turn 46, lamp 220, 2 guns, 1,800 gold, 45 s on the slip, slip 6;
  - a long, light hull with a tall single mast and a lantern at the bow, unlike the cog or the galleon at a
    glance.
  - Needed by day 4 (ring 3 and the Great's approach).
- **Fighting, F-frigate:** a fifth yard ship for fighting.
  - top 2.4, turn 40, lamp 100, 8 guns, 2,400 gold, 60 s, slip 8;
  - a low, dark, broad hull with two gun decks showing.
  - It must handle better than the galleon in a fight: turns faster, fires sooner.
- **Fighting, F-outpost-raids:** raids on her ships and her home come from the untaken outposts of the regions next
  to her, and stop when those are taken (`regionHers`, World 08).
- **Lighthouses:**
  - road lights (21 and up) do not count toward the Great's lock;
  - wonder light prices are capped (World 06 makes both, small).
  - Lighthouses keeps the chain's words and lines in step.
- **Platform (with 14):**
  - stream place districts by distance like the wonders; a district not yet resolved draws nothing, never a stall;
  - keep `seen` for 1024 × 1024 compact (bit-packed, 128 KB), with old saves' `seen` read and widened.
