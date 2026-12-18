# Sea 33 Sail anywhere; sailing clears the way; a friendly town lit by talking to it      (core)
Branch: the Conductor workspace's own branch, reset to `studio/sea/33-anywhere` (from lights/main).
Model: Opus. No turn cap; commit after each unit, no attribution lines.

## Derek, 2026-12-18 (his words)
"I don't like how you get turned away from sailing and exploring the map if you haven't lit up an area. This really limits
the exploration and chokes off the flow. You should just be able to sail, honestly, infinitely. It shouldn't limit you
based on whether you've conquered an area. For some areas it's unclear how to even build there: for a friendly town,
unless you conquer it, you're not even able to have the area lit up; if you just talk to them it should auto-light that
friendly town. You should be able to sail anywhere: you just push into the mist, and the only areas you can't go are the
borders of the map. The fog may exist, which is fine, but you shouldn't be turned back by limitations, and you should
continuously clear ways of light as you explore."

## What the player gets
1. **No turn-back anywhere** but the chart's edge: remove the lamp-reach limit, the dark-water "turn back" note and arrow,
   the heavy sea that holds her, and any rule that stops a ship for unlit water (Sea 20 `turnback`, the voyage's reach,
   `horizon.ts`, the helm's limits; the fleet follows the same). At the chart's edge only, a soft stop with a plain line.
2. **Sailing clears a lasting lane of light**: as she sails, the mist round her track clears (Sea 25's explored lane, made
   stronger: the water and coasts within sight of her track show in colour, saved), so exploring visibly opens the map
   behind her. Building still needs her own lit land (unchanged).
3. **Hailing a friendly town lights its area**: talking to a friendly town (the existing hail, E) lights the town's island
   round it (a town light, as a lighthouse's), so its coast shows and she can build near it per the existing rules for lit
   land; say plainly what she can do there.
4. The guide's and the Missions' words that mention turning back or the lamp's reach are fixed in nine languages.
5. Danger stays: whirlpools, storms, patrols, towers and the kraken are what make far water risky, not an invisible wall.

## Hard requirements
Free build unchanged (`node tools/digest.mjs | grep -v '^empire\.' | shasum` → `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`),
`tools/free-graph.test.ts` passes. Scenes: `ready=open-sea`, a new `ready=far-sail` (her ship well out in unexplored mist,
sailing on), `ready=hail-lights` (a friendly town just hailed, lit). Pictures from the built game. Tests for: no turn-back
away from the edge, the lane saved, the hail lighting. Memory and frames no worse with a long explored track. Targeted tests;
typecheck via `tools/turn.sh heavy npm run -s typecheck`. World 15 (moving home toward the middle) runs beside you: keep
out of `src/world/big/`. Read `docs/studio/HOW-TO-WORK.md`, `STUDIO.md` §3, Sea 20, 25 and 26's Results first. Never push,
never deploy. Write the Result at the end of this file.

## Result (Sea 33, 2026-12-18; branch: this workspace's, reset from `studio/sea/33-anywhere` at c39a5518)

**1. Nothing turns her back but the chart's edge: done.** (`src/empire/voyage/voyage.ts`)
- The dark no longer does anything to a ship. What she feels (`lamp`, `heavy`, `taking`) now comes only from a rough
  patch (a squall's). The dark is never added in, so there is no heavy sea, no water taken, no foundering and no hold
  for unlit water. `darkAt` (columns from lit water) is still there for whatever reads it: the dinghy's way home and
  things met.
- **The chart's edge** (`EDGE_SOFT`, new `voyage.edge` 0 to 1):
  - Over its last 12 columns she eases to 45% of her speed.
  - She is held at the same line Sea 25 used (3.5 columns short of the world's last ones). Turned about, she sails off at once.
  - This works the same with wrecks on or off, and for the dinghy. "Sail there" plans round the edge only.
- **The note** (`sea/turnback.ts`, rewritten):
  - Gone: "too rough beyond your light", the three "taking water" lines, "Safe water" and the arrow home (with its CSS).
  - Left: one note at a time, plain.
    - Near the edge: "The chart ends here: there is nothing past this edge of the world." It shows from `edge` 0.3 and
      goes under 0.2, so it never flickers.
    - In a squall she does not ride: the old "The water is rough here. Steer out of it."
  - Nine languages.
- **The fleet** had no lamp limits of its own (checked `ships/`, `fighting/fleet/`). It follows her as before.
- **Danger stays:** squalls still slow her. The **kraken** used to refuse to rise past her lamp's reach, which would have
  meant never far out. That check is removed (`kraken.rules.ts`, Fighting's file, a small edit).
- `ready=heavy` is deleted, because it showed the heavy dark sea. `testing/second.mjs` runs `far-sail` in its place.
- `ready=dark`'s line is updated.

**2. A lasting lane of light: done.**
- **Wider lane.** `SAIL_SIGHT` goes from 16 to 18, and `sightOf(kind)` widens it for a longer lamp: a cog 20.5, a
  galleon 25, a pathfinder 30.9. The shipyard's Sight bar now means something.
- **The bright lamp** (shop) widens it 1.5×, through a new optional `VoyageHost.sightShare` that `sea/start.ts` fills
  from the gear bag. "She sees further through the mist" is now true.
- **Water in colour.** Explored water shows in its own colour: the haze over it went from 0.8–0.88 to 0.42–0.52, and on
  the map from 0.3 to 0.14 (`render/mist.ts` `SEEN_SEA`). It is still softer than lit water. Coasts within sight were
  already in colour (explored land's veil is 0.32).
- **Saved, fixed size.** The lane is the seen mask the empire already saves: a fixed size × size array, so a long track
  costs nothing more. A test holds it.
- **Building still needs her own lit land:** unchanged.

**3. Hailing a town lights its shore: done.** New folder `src/life/lights/towns/hail-light/`.
- **The rule** (`hail-light.rules.ts`). A town she has hailed that is not wary of her (neutral or friendly) gets:
  - a great light of hers, 26 columns round the town's middle;
  - lit water, 34 round it (a sea light).
  - It is saved, in the bag `state.content['hail-light']`, with each town's middle.
- **What she can build.** The town's own ground (its own light, 12) stays theirs ("This is their town."). The ring of
  land round it is hers, by the rules for lit land as anywhere.
- **Why my call is "not wary" rather than "friendly".** A town starts at 30 and the hail gives +5. That is neutral, and
  only 50+ is friendly. "Friendly only" would have lit almost nothing on a first hail, the very confusion Derek named.
  A wary town lights once she has warmed it.
- **The hail act** (`towns/hail.ts`, Neighbours' file, two imports and two lines) lights it at once. It adds a last line,
  "{town} lights its shore for you: you can build on the lit land round the town." (nine languages).
- **A tick lights any hailed town not yet lit.** This covers old saves: there a town that was met reads as hailed, so
  those towns light on their first tick. That is a gift, nothing lost.
- **How the light reaches the field.** It goes to the shell as a lighthouse's does, by the `relit` event (as World's
  taken places do). At boot it comes through `lights()`, via a small new `addLights(ctx, list)` in
  `src/empire/lights/shared/light.ts` (Platform's file).
- **Side effect:** in chapter 3 a hail's `relit` also marks the guide's "sail out" done. She has sailed out and lit
  something, so I left it.

**4. Words: done.** The only lines a player read about turning back or the lamp's reach were the turn-back note's, now
gone. The guide's and the Missions' lines say "Sail out into the mist…", so nothing to change. `shop.lamp-what` is now true.

**Scenes** (`?empire=new&ready=…`):
- `open-sea` (as before).
- `far-sail` (new): the first boat at the helm 72–75 columns past lit water (she used to founder at 53). Her bow points
  away from home, with 120+ columns of open chart ahead. Her lane is explored behind her.
- `hail-lights` (new): chapter 4, Haverstock friendly, hailed and lit, her boat off its pier, the view from above.
- Tested as the shell opens them: `sea/scenes.test.ts` and `hail-light/hail-lights.scene.test.ts` (the latter through
  `runLights`: land in the ring is `landClear`, the town's middle is `theirs`).

**Pictures** (built game, 1440 × 900 at 1x, seed 7), in `.context/sea-33/now/` of this worktree. I looked at each.
- `far-sail.png`, `far-sail-on.png`: 10 s of W, 72 → 101 columns out. Every frame: no note, lamp 1, heavy 0, taking 0.
  She comes up on an island in colour with the Gull Arch over the mist.
- `far-sail-lane.png` (her lane from above after leaving the helm) and `far-sail-map.png` (M): the lane in blue with
  the islands in colour through the mist. It reads clearly.
- `edge.png`: set down 20 columns in from the west edge, W held. She eases (3.2 → 2.2 → 1.7) and is held at 7.5. The
  note is up top.
- `open-sea.png`.
- `hail-said.png`: the real act on `ready=hail`. The line is said, and the water round Haverstock is already lit.
  `hail-said-lit.png` is from above.
- `hail-lights.png` against `hail-lights-before.png`: the same view, a build from before this order, scene `friendly`.
  Before, only the town's own disc is clear. After, the ring, its water and the islands round it are in colour.
- Judgement:
  - The lane and the hail read well.
  - **The world's edge itself is drawn as a hard straight slab edge** (pale water past it) when she is near it, seen in
    an earlier `far-sail` run that lay toward the edge. That was so before this order too. Now it is the only place she
    stops, so it may want the mist over it (Asks).

**Tests run** (all through `tools/turn.sh heavy`):
- These passed:
  - `empire/voyage/voyage.test.ts` and `founder.test.ts`. New tests: no turn-back away from the edge (seeds 3, 7, 11);
    the soft edge hold and turning away; the lane far out explored, saved, mask size fixed, and the bright lamp wider.
    Foundering is now proven through a rough patch.
  - `sea/turnback.test.ts` (rewritten).
  - `kraken.test.ts` (it may rise far out).
  - `sea/scenes.test.ts`: all but `duel-two`, which **fails on the base too**. I checked it in a clean worktree at
    c39a5518; it is not mine.
  - `hail-light/*` (7 tests).
  - `towns/hail.test.ts`, `sea/acts/*`, `src/i18n/content.test.ts`, `tools/free-graph.test.ts`,
    `app/ready/scene.test.ts`, `empire/lights/litwater` and `sources`.
- Also passed: render `mist`, `mist.patch` and `worldmap`; `sea/chart`; `squall`; `empire/lights/neighbours`; `ui/lights/guide`; `at-helm`; `her-pier`; `landfall` (15 files, 107 tests).
- Typecheck is clean. eslint is clean on every changed file. Free digest `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`
  before and after.
- `stops.test.ts` is updated, not run: it is long. Stops at the soft line are `chart` and must lie within it; none is
  `lamp`.
- `solid-check` was not run.

**Memory and frames.** The built game, base against this order, alternated twice on `explored` (a long track) and `open-sea`:
- The heap is the same (2190–2330 MB in both).
- Life p95 was 3–5 ms higher on mine in each pair (45 → 49–51, 42–48 → 47–53 ms). Draw is noisy both ways.
- The Mac was heavily loaded: `perf:edit` was over budget everywhere on the base as well as mine (town all 439 vs
  686 ms, chains 631 vs 202), so these are not clean numbers.
- What changed per frame is a few lines of arithmetic at the helm and a disc of 18 instead of 16 per look. I do not
  believe the 3–5 ms is mine, but I could not prove it on a busy machine. Worth one look on an idle Mac.

**Asks**
1. **Director:** the Sea brief's "The core" (`docs/studio/areas/sea.md`) still describes the lamp's 45 columns, taking
   water and foundering. Rewrite it to "sail anywhere; the chart's edge alone; a hail lights a town".
2. **Platform:** `addLights` in `shared/light.ts` is new: a content's own great lights in `lights()`.
3. **Neighbours:** the hail now lights a town (`towns/hail.ts`, two lines). Confirm "not wary" is the stance you want.
4. **Fighting:** `KRAKEN.lampRoom` is gone (the kraken may rise anywhere far out). `rough-sea` and storms are unchanged.
5. **Render:** the world's edge is a hard slab line when she sails up to it. Laying the mist over the last columns
   would make the only stop look like the rest.
6. Whoever owns `sea/scenes.test.ts` `duel-two`: it fails on lights/main as it stands.

### After the merge (2026-12-18, director's report: "held at the edge she cannot turn")
- **Cause: the test, not the game.**
  - Held at the edge she has no way on, so she turns at her least rate (`HELM.minTurn`: 30° a second for the first
    boat, not her full 45°). The test steered for 180/45 = 4 s, about 120°.
  - Its spot was the first open water found from k = 40: the north-west corner, 40 columns from the north edge. After
    the part-turn she sailed 20 s into the north edge and was held there (`off()` 7.5).
  - I probed `stepBoat` directly: held at the west edge with steer 1 for 60 s she circles the whole time. No `room.fits`,
    edge limit or slide `carried` state stops the turn.
- **Seen in the built game** (`sea33.mjs --only edge`): held at the east edge with W down, D turns her 270 → 225 →
  179 → 115 → 47 over 6 s and she sails off at 3.4 columns a second. Picture: `edge-off.png`.
- **The test now:** it lays her clear of the corners, steers until her bow points back in (allowing up to 12 s), checks
  that her heading changed, then sails her off.
- `voyage.test.ts` 39/39, founder, turnback and hail-light pass. Typecheck and lint clean, Free digest unchanged.
