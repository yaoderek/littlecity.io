# Lighthouses

The lights to win and the Great Lighthouse: the campaign's unit and its standing objective.
The director's own slot (STUDIO.md section 9). This top section is what every agent working on a lighthouse
reads; keep it under 60 lines.

## Direction (Derek's words; newest first)

- 2026-12-13: "The map should be kind of big, [not] so big that's boring to explore. You want to be
  continuously chasing a new objective, which is lighting a lighthouse, and it takes a good amount of
  resources to light a lighthouse."
- 2026-12-13: "Sometimes the lighthouses will be guarded by enemies… with different types of enemies, and
  some of them should be actually kind of hard, that will require significant investment into shipyards."
- 2026-12-13: "It should just kind of be different too, it shouldn't be the same type of gameplay every
  time. Some lighthouses could be heavily walled off so you can't just use traditional tactics, maybe you
  have to do some of the creative stuff to get around it, or there's some interesting mechanic, or it's
  just a lot of enemies… or requires intervention from you with nukes or whatever."
- 2026-12-13: "The old nations, the Red Sails, the Iron Fleet, are part of this as well, where they're
  defending some of the sub-lighthouses to get up to the Great Lighthouse."
- 2026-12-13: "Finally you get to the Great Lighthouse and that's kind of your boss fight, and then you've
  conquered the whole map, and from there you just free build and continue."
- 2026-12-13: "Any new territory you discover, you can build in this."
- Third person everywhere. A campaign of several days, not ten minutes.
- 2026-12-22: "The current lighthouse system LOOKS ass and is ass to play, I hate it. … it's confusing to play and
  doesn't really make sense progression wise."

## The lights (Lighthouses 10, 2026-12-22; it replaced the chain of ten with prices)

**Win a place, light its light, get its power; enough lights wake the Great Lighthouse.** Lighting is free, everywhere.

| step | lights | how the place is won |
| --- | --- | --- |
| the near sea | **Firstlight** (1), **the Fallen Tower** (3), **Wreckers' Rock** (4) | reach it; put its four pieces back up from her ship (E each); sink or strike the wreckers' sloop |
| the wide sea | the ten wonders, one great light each | its guns, till Fighting 25 gives each its own way |
| the end | **the Great Lighthouse** | wakes at six wonders lit, any six; its crown has a ray for each; then lit from its foot |

- **Is this place won?** One question, public: `empire.placeWon(id)` (a light's id, or a wonder's own: `colossus`). Whoever
  holds a place answers it with `won` in its claim (`src/empire/lights/lighthouses/claim.ts`); unclaimed, reaching it wins it.
- **Its power.** One table, `POWERS` in `src/empire/lights/lighthouses/powers.ts`: a light's id, its power's name, its one
  number. Any rule asks `powerOf(state, 'mend')`: that number once lit, else null. Picture and words: `powers.art.ts`,
  `powers.lines.ts` in `src/life/lights/lighthouses/`.
- **The goal.** `nextLighthouse()`: Firstlight, then the nearest dark light of the near sea, then the nearest dark wonder; the
  Great one as soon as it is awake. One line in Missions, with what holds it.
- **The map.** Dark lamps for lights she knows, glowing ones for lit, a line of light joining the lit, "3 of 6" by the Great
  one. A click on a lit one offers "Travel here" once the Fallen Tower is lit (not in a fight).
- **No goals:** the Red Fort (6) is a fight for its loot; the Mole Light (5) is lit by its own town as it joins. The Dry
  Lamp (2), the Iron Wall (7), the Anchorage (8), the Gate (10) and the Sealed Light (9) are gone, but one an old save lit
  still stands and burns. The world's own plan still places them (a world once made must be made the same).
- **The lighting** (`lighting.show.ts`, `towers.show.ts`, `src/life/lights/sound/relit.ts`): spark, lamp, beam, mist rolling
  back, birds, the power's picture; one pull back and return; any key skips. Its notes and horn sound once a light.
- **Scenes:** `ready=light-first`, `light-tower`, `light-duel`, `light-duel-won`, `light-wonder`, `light-map`, `great-wakes`.

## Log

- 2026-12-13, Survey (order 01). The world today, seeds 7, 11 and 23: 256 columns a side, 28 to 31 landmasses, land
  about a sixth; home 70 to 93 in from its two near edges, the capital 164 to 176 away in the opposite one; one dead beacon 53
  to 65 from home; three towns; only the Red Sails settled (fort 110 to 116 away), the Iron Fleet and Grey Court
  marks on the plan; no Great Lighthouse beyond a name. Scripts and output: `.context/survey/` of the survey's worktree.
- Decided: The chain above. The trial rule placed ten and the Great one on 39 of seeds 1 to 40 (seed 36: nine);
  order 02 makes it all 40. The reach rule only binds the first three; after that guard and price do the gating.
- Orders: 02 the chain (world, rules, old saves), 03 the price and the slot's rules, 04 the chain seen, 05 the price
  seen, 06 the first three (`firstlight`, `dry-lamp`, `fallen-tower`). 03 and 04 may run side by side; 4 to 10 and
  the Great one's fight are cards once Fighting's and Neighbours' cores land.
- 2026-12-13, the director's answers to the survey's questions. (1) Distance gates only the first three;
  price and guard carry the rest; the map does not grow. Looked at again once Derek has sailed it. (2) Until
  its guard is built a guarded lighthouse is a plain one at its gold price: fine while unreleased. (3) The
  Great one waits for all ten; number 6 costs no gold beyond the war. (4) Order 06 checks the early Flag.
  (5) A relit lighthouse clears 16 columns as written. Words: the chain's are "lighthouses"; the piece the
  player sets down becomes a "beacon" in what the player reads (order 04 renames it in nine languages; the
  code's names stay). (6) Accepted: nine finds appended, nothing earlier moves. The gold (43,900 and
  20,000) is re-read against Home 03's income table when that lands. Order 02 runs on Opus: it is rules.
- 2026-12-22, Lighthouses 10: the chain of ten lights with gold prices, gifts and a fixed order is replaced by the above. The orders 02 to 09 are history.
