# Lighthouses

The chain of lesser lighthouses and the Great Lighthouse: the campaign's unit and its standing objective.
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

## The chain (decided by the Survey 2026-12-13; prices and gifts may move a third once played)

- **Ten lesser lighthouses and the Great one**, placed by one rule on every seed (order 02). 1 to 3 stand within 70
  columns of home's fire or one before (the first boat), 4 to 10 within 105 (a cog), the Great one within 105 of one of
  the ten; 25 apart at least, 45 where the map allows. Seed 7 as built (order 02), columns from the fire: 59, 58, 68, 70,
  79, 116, 133, 154, 149, 166, the Great one 179 on the capital's far shore. The trial's count, not re-measured: about 36% of the sea lit with all ten.
- **Today** there is one dead beacon and no Great Lighthouse (a name on the world's plan, nothing more). The beacon stays
  where it is as number 1, a beaten Red Sails fort is number 6, and a save of today's Empire loads with them as it left them.
- **Order of chase.** Nothing is locked: any dead one she can reach may be won. `nextLighthouse()` answers the lowest
  number still dead and the beam rests there. From the fourth on a second is pointed out with a thinner mark: the next
  number within 105 of a light, harder and richer. The map shows both with their prices. The Great one waits for all ten.
- **The ten** (place · price · guard · trick · gift · from the fourth on, what it waits for):
  1. **Firstlight** · a wild headland · 400 gold · none · only reach it; it teaches the four gifts · the keeper's store, 24 blocks
  2. **The Dry Lamp** · a rock in open water · 600 gold, 4 casks of oil carried out, 2 a trip · the open sea · fills cask by cask · a Lighthouse piece
  3. **The Fallen Tower** · a ruined island's headland · 900 gold, 40 blocks carried, 10 a trip · none · rebuilt a course a trip · a Flag: a second town there
  4. **Wreckers' Rock** · an islet · 1,200 gold · wreckers and their false light · a duel, ship against ship · their hoard, 1,500 gold · Fighting: the ship's gun. Built (Lighthouses 07, `src/life/lights/lighthouses/wreckers-rock/`): their armed sloop holds in the rock's lee (home circle 24) till she is within its reach, then hunts; while it floats the light is guarded ("Their ship guards it"); beaten (sunk or struck) is kept in the folder's bag and it never comes back. A red false light swings from a gallows on the rocks at dusk and night over two broken hulls, the huts lit behind; beaten, the light is out and the huts empty. Relit, three chests of the hoard come down to her deck. `ready=wreckers-rock` (`&at=dusk`), `ready=wreckers-rock-won`.
  5. **The Mole Light** · a town's harbour mole · 1,500 gold · the town holds it · won by peace: carry it what it wants · the town joins · Neighbours: wants, joining. Built (Neighbours 05, `src/life/lights/lighthouses/mole/`): the nearest town after Home's to its place is held to her bread (`towns/wants/loaves/`; apples if she bakes) and never asked to join for gold; given it, the light is contested and its relight is the word at her berth; relit, she joins with the joining's moment ("Her harbour joins you"). `ready=mole`.
  6. **The Red Fort** · the Red Sails' fort · no gold, a war · 5 longships, 20 men · the sea fight, then squads landed · fort, harbour, raids end · Fighting: fleet, squads. Built (Lighthouses 08, `src/life/lights/lighthouses/red-fort/`): number 6 is the nation's own fort and beacon (no tower of its own, never bought, no Relight); five longships lie at their berths by its jetty (home water round the harbour, its mouth and the landing; they come out to her ships in it), sunk ones stay sunk in the folder's bag, and all five down "Their harbour is open: land your squads" is said once; the `red-fort` garrison of 20 holds the gate behind a timber wall. Both beaten, the Red Sails are beaten: no raid again, the fort and harbour hers, relit free and at once with the gift line. Old saves where the old fight beat them load lit. `ready=red-fort`, `red-fort-landing`, `red-fort-won`. Played through once the fleet follows her helm (Fighting 11).
  7. **The Iron Wall** · Iron Fleet · 2,500 gold · heavily walled off, guns do nothing · go round: a bridge from the islet behind · 2 Cannon pieces · Fighting: squads
  8. **The Anchorage** · Iron Fleet · 3,000 gold · simply a great many enemies · a fleet and a galleon · their flagship comes home · Fighting: fleet command
  9. **The Sealed Light** · Grey Court · 4,000 gold · capped in stone, no way in · a power from above breaks it open · a Monument piece · Fighting: bought powers. Built (Lighthouses 09, `src/life/lights/lighthouses/sealed-light/`): a tower of the Grey Court's pale dressed stone with a smooth dome over its lantern, its door walled up and a grey pennant; while sealed the tag within 24 columns says "Capped in stone: only a power from above breaks it" with the Big One's price, and there is no Relight. The Big One dropped within 6 of it breaks it (the power's own `broken`), kept in the folder's bag for good: once the fireball lifts the cap cracks, its seaward half falls in view and rubble lies at the foot, the lantern open to the sky; then the Relight is offered at 4,000. She leaves the helm, opens Tools, taps the Big One (bought on the tap) and clicks by the tower. Relit, the Monument comes to her tray ("From the Grey Court: a Monument"). `ready=sealed-light`, `sealed-light-broken`, `sealed-light-won`.
  10. **The Gate** · Grey Court, nearest the capital · 5,000 gold · the Court itself · tribute or war, her choice · a pilot for the Great one's waters · Neighbours: standing
- **The four gifts**, the same every time, given by the chain and never by a lighthouse's own code: the sea within 30
  columns is lit for good; the land within 16 comes out of the mist and can be built on at once, and building spreads it
  to 45 (a nation's fort clears 60); its one named gift comes home, once; the next is pointed out.
- **The Great Lighthouse** wakes when the tenth is lit: ten beams meet on it. Its boss fight is its own order, after
  Fighting's fleet command. Relit, all the sea is lit, land within 154 columns clears, and play goes on as free building.
- **The slot.** One lighthouse is one folder, `src/life/lights/lighthouses/<name>/`, of `<name>.rules.ts`, `.show.ts`,
  `.lines.ts`, `.scene.ts`, `.test.ts`, found by name; adding one edits no shared file. The chain gives it its place
  (number, column, where to lie off), its state (dead, contested, lit), the tally of the price being paid, and the
  relight with the four gifts. It tells the chain its number, its price in gold and carried things, whether the price
  may be paid now (its guard and trick) and its gift. It must make true: never lost for good; dead, contested and lit
  told apart from 20 columns; guard and trick read without words; an old save reads it dead and untouched. A number
  no folder claims is a plain lighthouse at its price, so the campaign can always be finished.

- **Garrisons (Fighting 09a, merged 2026-12-13).** A lighthouse held by men claims them with
  `ctx.claimGarrison(id, {x, z}, men, 'none'|'timber'|'iron', gate)` (gate `{x, z}` shut, `{x, z, open:
  true}` an open side, or null) and is ready when `garrisonBeaten(ctx, id)` (from
  `@/empire/lights/fighting/rules`). 6: `'red-fort'`, 20 men, timber, a shut gate. 7: `'iron-wall'`, 20
  men, iron, open at the bridge's end; 7 lays the bridge. Stone: `claimStone` and `broken` (08a) for 9.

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
