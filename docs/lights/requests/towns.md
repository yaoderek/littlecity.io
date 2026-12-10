# Towns (Stage 3, chapter 4 "Not alone") — running note

Branch `lights/3-towns` (worktree `wt-lights-3-towns`): the trunk with chapter 3 joined, plus `lights/3-rules`.

**See it:** `?empire=new&seed=3&chapter=4` (a throwaway at chapter 4: the boat repaired, the dead beacon relit,
2,000 gold). The smoke stands over the mist toward the first town at once; the trader's cog comes in about 45 s
later and beaches by the fire with a "Trade" bubble; `__lc.towns.sail('town-1')` takes the helm and sets a course
for the town's pier (met when seen: a bell, its name, its banner run up).

## The coordinator's pass (cost, what was not seen, the pier)

**Cost** (seed 3, chapter 3, at the landing, zoom 2.4; the trunk measured by the same probe, `.context/towns/perf.mjs`;
"now" from the last run, `.context/towns/look2.mjs`, which takes it first in a clean page):

| | trunk | first cut | after the profile's fixes (run 2) | now (run 4) |
|---|---|---|---|---|
| frames a second | 60 | 60 | 60 | 60 |
| life a frame (ms, mean) | 0.21 | 0.69 | 0.40 | 0.69 * |
| drawing a frame (ms, mean) | 0.20 | 0.29 | 0.29 | 0.59 * |
| an edit and its frame (ms) | 24.7 | 38.1 | 27.1 | 20.3 (a house placed 21.3) |
| world generation (ms, in the page) | — | ~1,500 (Node) | 563 | 524 |

\* Run 4's drawing doubled against run 2 though nothing touching drawing changed between them: the Mac was busy
(another owner's browser in the queue); the life number moved with it. Counted instead of timed (Node, the same
world and the page's waking reach of 48 at the landing): of the world's 445 behaviours 70 are awake there (the
home island's own), and none of the towns' 60 residents walk. The first cut's life cost was the towns: their
behaviours (chimneys, flags, sheep, gulls, small boats) and harbour ships ran everywhere, and with nobody at home
yet the crowd's cap of walkers was filled from the towns' residents 60 columns off.

What changed, from two CPU profiles of the page (`.context/towns/profile.mjs`):
- **Life follows the view in Empire** (`src/life/focus.ts`: `setLifeFocus(x, z, wake)`, `asleepAt`): the page
  gives a waking reach (the view's half-diagonal on the ground + 24 columns; 120 from the helm's or fly's eye).
  Beyond it a behaviour is not stepped (`src/life/runtime.ts`: it keeps its pose and takes up where it was), a
  harbour ship sleeps where it is and no visit begins at a far berth (`src/life/ships/visit.ts`), and the crowd
  keeps a far town's people indoors (`src/life/people/crowd.ts`; they step out of their doors when the view comes
  near and the crowd is chosen again). Without a reach (Free build, the island) nothing sleeps.
- **One water mask per town plan** (`src/rules/life/waterway.ts`): every rowboat and fishing boat of the towns made
  a whole-map mask on every edit (64 ms over 12 edits).
- **Her route** is made again only as she sets out from home, not on every edit (it read the whole sea: ~4.5 ms
  an edit).
- **The mist field** is made again only round what changed (`mistFieldPatch` in `src/render/mist.ts`, the same
  bytes to one step: `mist.patch.test.ts`), not the whole 256 map's three blurs on every light change.
- **The map's land** is repainted after a pause of 0.7 s in building, or at once when the map is asked for, not in
  an edit's frame (`src/render/index.ts`).
- What is left in an edit is shared engine work: the district's facts (content keys, leftovers, grass), the
  berths, the mist patch, the light and the rules' look.
- Generation (~0.5 s in the page): about five town-maker runs per world (each grown island is checked for its
  houses, pier and clearing before it is kept); not cut further.

**Found on the way**: the chapter-N throwaways (`&chapter=3/4`) restored the rules with `baseSeq` 0, so every piece
of the world (the towns' too) counted as spent: −271 blocks, the "0 Blocks" in every earlier picture. They now
take the world's pieces as free, as a new empire does. A real empire was never affected.

**Seen** (`.context/towns/shots/look2-seed3-*.png`, a town built by the script: a pier of three docks and three
two-storey houses by the fire, settlers come by boat, the pier staffed):
- `04-trader-at-pier-plank`: she lies at the player's pier (her route made as she set out), "Trade" over her;
- `05-crew-down-the-plank`, `06-crew-ashore`: her crew on deck, down the plank with crates, to the pile by the fire;
- `07-load-hands-out`, `08-load-carried-aboard`: the town's people carry the fish aboard (stops told, 32 gold paid);
- `00-smoke-from-shore`, `01-smoke-close`: the smoke over the mist, but it still read as a stack of discs (big
  dark puffs fade only at their very rim). Changed after: each puff three concentric shells at low opacity,
  rising evenly so they overlap. **Not seen** since (no runs left).
- `02-helm-chase`, `03-helm-own-eyes`: six seconds out she was still in the cove heading away from the town: the
  smoke is not in these pictures. **Not seen from the helm.**

**The pier** (`src/life/lights/towns/landing.ts`, tested): a dock of the player's at the sea's level on lit water
with water beside its head (or off its end) she can reach from the open sea; else the landing beach. Her crew
stand on her deck whenever she is drawn (they never appear); lying in, her gangplank slides out (0.8 s) from the
gangway nearest the shore (or her bow) to the pier's deck or the sand, and they go down and up it.

## Done

1. **Towns in the world** (`src/world/big/towns.ts`, called by the generator; `WorldPlan.towns`). Three, each a
   small island of its own (generator 2, drawn 18–22 across) with a whole town grown on it by the base game's
   town maker (`planTown`), moved onto the big map: `town-1` with its middle 21–29% of the way across and its
   berth inside the skiff's band (the boat of chapter 3 reaches it), `town-2` and `town-3` in the survivors' band
   (31–50%), asleep under mist. 30–60 house blocks each, docks at the sea's level, every building within 12 of
   the middle (a jetty's far end past the clearing is left off). Each `{ id, name, x, z, landmass, seed, makes,
   wants }` plus `character`, `berth` (open water beside its pier), `banner` (its tallest roof), `cells`. Names
   from a seeded list of plain old names (proper names, not translated). The islands are reserved right after
   the first wild island, before the bands fill the sea (there was no room left after); the finds keep off them
   (no beacon, ruin or reef by a town; a wreck only if there is no other room); on the rare seed where they leave
   the finds no room the towns are reserved again elsewhere. The bottle's chart now shows the first town.
   Tested on 20 seeds (`towns.test.ts`): placed, its own island, not in or seen from the home light, no find in
   its clearing, a cog's way over open water from every berth to the cove, the skiff's way to the first.
2. **Their clearing** (`src/empire/light.ts`): `townLight(t)` (reach `TOWN_REACH` 12) with the flag
   `Light.town` (the ally's seam: drop it and the light is the player's). The field keeps a second count:
   `theirs(x, z)`, `ownLightsAt(x, z)`; a town's light tethers none of the player's small lights; `lightsOf(…,
   towns)` leaves the towns' own buildings out (their lighthouse lights nothing of the player's); `mayBuild`
   refuses any edit there with `THEIRS_REFUSAL` "This is their town." (a raid's `setRuin` still goes). The shell's
   `landMask` (rules, jobs, gate) reads `ownLightsAt` (and `theirs`), so nothing of the player's counts there.
   A town's light joins the field the first time its middle is seen, and stays (`run.townsLit`).
3. **Smoke on the horizon** (`src/life/lights/towns/towns.system.ts`): from chapter 4 until met, a column of soft
   woodsmoke puffs rising from the first town and leaning with the wind, drawn over the mist (a mist wash with
   param c −1, which the overlay leaves out of the mist: see "outside my folders"); on the map a soft wisp.
   Met (`start.ts`): when the town's middle is seen (the boat's 14, or clear land's 8): `meet(id)`, a ship's bell,
   "A town of survivors: {name}" (the helm's caption at the helm, else a toast), its banner run up; the smoke is
   no longer fed and its last puffs rise away.
4. **The banner**: a pole on the tallest roof near the middle, the banner in the stance's colour (`BAND_CLOTH`:
   red, grey, white, green, gold) with the town's own colour at the hoist, turned downwind; bare until met; on a
   change of stance the old one is hauled down and the new one run up (1.1 s + 1.6 s).
5. **The trader's boat** (`trader.ts`, pure, tested): the base game's merchant cog (0.8 size) on a smoothed way
   over open water from her town's berth to the player's landing beach (water touching the player's lit land
   nearest the fire, with room round it). `home → out → moored → back`, timed to the rules: she sets out so she
   comes in as `visitDue` reaches 0 (hurrying up to 4 col/s if the call is sooner than her way), moors once the
   rules have her here, casts off on `traderLeft`, comes about if a call comes while she goes home, and with a
   route open (friendly) plies it between calls (20 s at home, touches 8 s at the shore). A "Trade" bubble over
   her while she lies in with deals left. Her blocks for sale are crates on her deck; sold, two of her crew carry
   them ashore to the pile by the fire, one each a trip, and the Blocks cards fly from each one set down. A load
   bought: the town's people (the board, as `ripe.system` does) take up a crate each at the producer and carry it
   to the shore by her; the rules are told at each stop (`LoadPlay`, tested: once each, in order, nothing lost),
   the coin rises there; with nobody to carry, the crates go along at a walk's pace. A load still queued when she
   leaves is told in full at once.
6. **The shell** (marked blocks): `src/app/lights.ts` sets the towns, lights them once seen, reads the land
   mask without them, opens `&chapter=4` with the beacon relit, and imports the grower (below);
   `src/app/main.ts` starts the towns after the sea, steps them each frame, hands the map the smoke, and gives
   `__lc.towns`.
7. **Tests**: `src/world/big/towns.test.ts` (20 seeds), `src/empire/light.towns.test.ts`,
   `src/life/lights/towns/trader.test.ts`, `src/life/lights/towns/loading.test.ts`,
   `src/render/worldmap.test.ts` (a town's light unmarked, the smoke marked).

## For the Interface owner (`src/ui/lights/**`)

- **Her card.** `startTowns(…)` takes `openTrader?(): void`: pass it from the shell (`src/app/main.ts`, the Towns
  block) and the bubble over her opens your card instead of the stand-in (which does her next deal). Read
  `empire.traderHere()` (`{ town, deals, leaves }`) and do a deal **only through `towns.deal(index)`** (the
  `Towns` object, also `window.__lc.towns.deal(i)`), never `empire.deal` directly: it calls the rules and plays
  the deal (crates carried aboard, blocks carried ashore). It answers what the rules' `deal` answers
  (`{ ok: false, why: 'gold' | 'done' | 'gone' | 'nothing' }`; `fish: true` = the next fish caught by hand while
  she is here pays the load).
- **A town's card on the map**: `WorldPlan.towns` (name, character, makes, wants, berth) and
  `empire.towns()` (met, standing, stance, route, visitDue); the banner's colours are `BAND_CLOTH` in
  `src/parts/lights/towns.ts`. "Sail there": `window.__lc.towns.sail(id)` (the helm, her course set for the
  town's berth). Gift: `empire.gift(id, gold)`.
- **Met**: the rules' `met` event. I ring the bell and say "A town of survivors: {name}" (the helm's caption, or
  a toast); replace the toast with your own name tag if you like (then drop `tell` in `meet`, `start.ts`).

## For the orchestrator

- Join order: none needed; my edits to others' files are small and marked.
- `touched(play)` on any input (raids) is the shell's/Interface's, not wired here.
- **Saves made before this stage**: the generator's wild bands moved (the towns' islands are reserved first), so
  an empire saved earlier opens on a changed sea: its own town and the landing are the same, but ruins it
  saved stand where the old islands were, and it has no town pieces. Nobody plays Empire yet; say if a
  migration is wanted.
- **Cost** (`.context/towns/perf.mjs`, 1440×900, seed 3, chapter 3, at the landing, same scene on the trunk):
  60 fps both; life 0.69 ms a frame (trunk 0.21), drawing 0.29 ms (0.20); an edit with its frame 38 ms (25).
  In Node, with and without the towns' pieces (`createDistrictResolver`, `lightsOf`, the rules' `see`, 12
  edits): resolve 2.9–3.6 vs 2.7–3.0 ms, light 0.1–0.4 vs 0.05 ms, see 11.5 vs 11.4 ms: the edit itself is
  nearly unchanged; the browser's difference is drawing and life. The life cost is the base game's behaviours
  of the towns' dressing (chimney smoke, flags, the harbour's ship visits: a galleon calls at a harbour town)
  running while the towns are out of view; my own systems cost nothing out of view (the cog at home is not
  posed, the banners are posed only when they change, smoke only for the unmet first town). Culling life's
  behaviours by distance from the view is the Engine's (life follows the view only for walkers today).
- World generation: about 1.5 s a world now (was 0.4–0.7): about five town-maker runs per world.

## Changed outside my folders (all marked "Towns")

- `src/render/shaders/surface.ts`: the overlay leaves a mist wash with param c < −0.5 out of the light's mist
  (a town's smoke told of over the mist). Free build's fingerprint unchanged (`node tools/digest.mjs`).
- `src/render/api.ts` (`MistMask.smoke`), `src/render/worldmap.ts` (`chartMarks`: a town's light unmarked, a
  `smoke` mark), `src/render/worldmap-pass.ts` (the wisp), `src/render/index.ts` (marks repainted when the mask
  handed changes).
- `src/world/big/finds.ts` (mine now with `src/world/big/**`): the finds keep off the towns' islands.
- Tests that make empire worlds import `@/life/lights/towns/grow` (the town maker handed to the world, which may
  not import it): `src/empire/voyage/voyage.test.ts`, `src/empire/jobs/rocks.test.ts`,
  `src/empire/lights/room.test.ts`, `src/life/lights/beach.test.ts`; `finds.test.ts`'s fragment check now
  expects the first town (within reach).
- Translations: "This is their town.", "A town of survivors: {name}", "Trade" in all eight locale files.

## Weak / next

- Not seen: the smoke after its last change (three-shell puffs), and the smoke from the helm.
- The crates on her deck are a plain stack.
- Pictures: `.context/towns/shots/` (seed 3): `seed3-04-trader-moored-bubble.png`, `seed3-05-crew-carrying-blocks-ashore.png`,
  `seed3-08-town-met.png`, `seed3-10-banner-changing-2.png`, `seed3-11-banner-friendly.png`,
  `seed3-smoke-from-shore.png`, `seed3-smoke-close.png`, `seed3-map-smoke.png`.
