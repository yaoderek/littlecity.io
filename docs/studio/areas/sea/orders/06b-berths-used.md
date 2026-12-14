# 06b berths used: every ship lies at a berth, the harbour seen                    (core)
Model: Opus   Branch: studio/sea/06b-berths-used   From: lights/main at 040a92d9 or later
Starts: when a browser is free. May run beside 03, 04 or 05 (it keeps to the ships' folders). Browser: yes.

## What the player gets
The home pier looks like a harbour: every ship that is in lies alongside at her own berth, none on top of
another and none on the pier, and one casting off or coming in keeps to her lane and waits her turn.

## Done when
Seen in the built game, pictures in `.context/sea-06b/`. Read order 06 and its Result first: the rule
(`src/empire/lights/sea/berths.ts`, tested) exists and nothing uses it.
- **The fleet at berths.** The fleet's idle ships at the home pier and at a yard's quay lie where `berths()`
  puts them (today `yardMooring` / `quayLie` in `fleet.system.ts`). A ship casting off or coming in follows
  the rule's lane and holds off until `laneClear`. A ship fresh off the slip goes to a berth. A ship in an
  old save lies at a berth when the save opens; none is lost.
- **The settlers' sail and the trader's cog** take their berths from the same rule: one call each
  (`src/life/lights/landfall.system.ts`, `src/life/lights/towns/trader.ts`), named in the Result.
- **Scene `ready=harbour`** (a `harbour.scene.ts`, one file; it must set the water itself, see 06's trap):
  the home pier with the first boat, a skiff, two cogs and a trader's cog all in, and one cog casting off
  within ten seconds. `06b-harbour.png` from above; `06b-cast-off.png` mid-way. A test that no two hulls'
  boxes overlap at any moment of the cast-off as drawn (the positions the life layer uses, not only the rule).
- **The yard's look, two leftovers.** The drying sail is a sail: a belly, seams, a soft edge, not a white
  board (`06b-sail.png`, close). A quay shows one crane, not two (the base dock dressing draws its own on
  long docks: keep the yard's, hide the other for a quay of a yard, in Empire only).
- **Said once.** The objective "launch a ship from a shipyard" and the almanac's shipyard entry say what a
  yard is made of in the player's words (a long dock into the water, a dock along the shore, a small house
  and a tall one, set touching), in nine languages. No new build-bar buttons: the yard is a combination,
  found like every other building.
- **Measured.** The cost in milliseconds of the first ship leaving a pier (the known stall in
  `planDeparture`, `src/rules/life/ship-routes.ts`): measure and write it in the Result. Do not fix it.
- `ready=shipyard`, `ready=launch` and `ready=route` still open with no page error. Targeted tests,
  typecheck and eslint on your files. Free build's digest unchanged.

## Yours to touch
`src/life/lights/ships/**`, `src/empire/lights/sea/berths.ts` and its test, `src/parts/lights/shipyard-pieces.ts`,
the one berth call in `landfall.system.ts` and in `towns/trader.ts`, `src/life/lights/ships/scenes/harbour.scene.ts`
(new), the shipyard's lines (a `*.lines.ts` beside the code for new ones; the shared language files only to
reword the objective and the almanac entry), `docs/empire/glossary.md`.

## Not in this order
The ship's card, "Take the helm" for any ship and "Send her to…" (06c). Fixing the departure stall.
If at turn 110 the scene and its test are not begun, stop and name what is left as the Ask.

## Result   (the builder fills this in, then stops)

**Done.**
- *The fleet at berths* (`src/life/lights/ships/fleet.system.ts`, new pure `src/life/lights/ships/harbour.ts`).
  An idle ship at the home pier, or at a yard's slip, lies where `berths()` puts her: `harbourLies` passes over any
  place that is in something solid, out of the player's light, or within 0.5 of another hull. The other hulls are
  the first boat, the trader's mooring, her sisters and any craft that has lain still for 1 s. `yardMooring` and
  `quayLie` remain only as the fallback for when no berth fits.
  - Casting off: she follows `berthWayOut`, sideways into her side's fairway and then stern first past the pier's
    end. She uses the fleet's Keeper and holds while `laneClear` says no.
  - Coming in: `berthWayIn` takes her to the lane's end, up the fairway and in sideways. She waits short of the
    lane while it is busy.
  - A ship fresh off the slip settles to a berth at the slip.
  - On any open (old saves too) every ship settles after 0.3 s, once every other craft afloat is known. The ships
    come from the rules, so none can be lost.
  - If a craft comes to lie on her later (the trader moored after her), she finds her berth again and moves there.
- *berths.ts, for real worlds' short piers.* Seed 7's home pier is 3 long and the yard slip is 6, so before this
  every ship anchored. Now the first berth on each side may overhang the pier's end, and the anchorage lies beyond
  the longest berth. There are three new tests in `berths.test.ts`.
- *Trader's cog.* `traderBerth(pier, fits)` in `src/life/lights/towns/trader.ts` is one `berths()` call for kind
  'trader', tested in `trader-berth.test.ts`. Her route's end is still set in `towns/start.ts:141` (see Asks).
  The settlers' sail is untouched.
- *Scene `ready=harbour`* (`src/life/lights/ships/scenes/harbour.scene.ts`). It sets the water itself, calls the
  route cog home, launches a skiff, puts a Lighthouse by the pier's land end and adds one Dock to the pier (4
  long). It plays on until the first town's trader is moored and puts every ship at the quay. Five seconds after
  the page is up it sends cog 1 on her route again.
  - `06b-harbour.png`, from above: the first boat alongside the pier's south side, the trader's cog beyond her,
    cog 1 at the north berth, the skiff off the pier's end and cog 2 at anchor. No two hulls touch.
  - `06b-cast-off.png` and `06b-cast-off-later.png`: cog 1 steps out sideways with her sail set and runs out
    clear of every hull, from about 5.5 s to 8 s.
  - `harbour.test.ts` covers the cast-off. For piers 3 and 4 long it lays two cogs and a skiff with `harbourLies`
    beside the first boat. It then walks every berthed ship's cast-off through the fleet's Keeper at the fleet's
    pace, frame by frame. At every frame her hull keeps a gap > 0 to every other hull and does not go into the
    pier or land, and she is out within 10 s. It also covers `pierOfHead` and `pierOfYard`.
- *Yard look.*
  - The drying sail (`src/parts/lights/shipyard-pieces.ts`) is now drawn the way her sail at sea is: cloth panels
    with a belly, two pencil seams, the red band, and a foot that sags between drawn-in corners with a hem along
    it. `06b-sail.png` shows it close up.
  - One crane per quay: where the world's own harbour crane (J23 `dock-crane`) stands on a yard's quay, the
    yard's timber crane is left off. This is in `yard.system.ts`, so it applies in Empire only (`06b-one-crane.png`).
  - The yard's quay is bare the way 03c made a survivor town's: no container crane, no stacks and no dock workers
    in the pictures.
- *Said once.* Chapter 5's objective now reads "Grow to 80 people and launch a ship from a shipyard: a long dock
  into the water, a dock along the shore, a small house and a tall one, set touching", in all nine languages.
  The key is in `src/empire/lights/shared/chapters.ts`, a one-line change. `06b-objective.png` shows it as four
  lines on the card. `docs/empire/glossary.md` has the yard in the player's words for each language.
- `ready=shipyard`, `ready=launch`, `ready=route` and `ready=harbour` open with no page error.

**Already true at the start:** none of the berth lines. `before-route.png` and `before-launch.png` show the old
places: at the home pier the idle cog lay out at the quay's water, and a launched cog lay off the slip's end, not
at a berth. The stall from "Measured" was dropped, as the director's note said.

**Not done.**
- The almanac's shipyard entry is not reworded. Empire's almanac (`src/ui/lights/almanac.ts`) shows no words for
  a building, only its recipe drawn from `recipePieces(entry)` (`src/life/lights/shore/pencil.ts`). The shared
  `how` line in `src/guide/entries.ts` is Free build's (three-wide docks and a warehouse), and changing it would
  change Free. See Asks.
- The crane is kept the other way round from the order. The order said keep the yard's and hide the dock's. The
  dock's crane is part of the ground's mesh, built by Free's rule J23 and `dock-crane.part.ts`, and nothing in my
  files can hide it in Empire only. So the yard leaves its own off instead, and the quay still shows one crane.

**Pictures** (`.context/sea-06b/`):
- `06b-harbour.png`, `06b-cast-off.png`, `06b-cast-off-later.png`
- `06b-sail.png`, `06b-one-crane.png`, `06b-objective.png`
- `before-route.png`, `before-launch.png`, `c-route.png` (route: the cog at the north berth, the first boat at the
  south), `c-launch.png` (the launched cog berthed at the slip), `z-launch.png`

**Tests run** (all through `tools/turn.sh heavy`):
- `src/empire/lights/sea/berths.test.ts`
- `src/life/lights/ships/` (harbour, keepoff, way, yard, director, ply)
- `src/life/lights/towns/trader-berth.test.ts`, `trader.test.ts`
- `src/life/lights/sea/solid-check.test.ts`
- `src/i18n/`

All pass. `tsc --noEmit` is clean and eslint is clean on every file I touched. The Free digest is
`78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` before and after.

**Traps.**
- Real piers are short (3 and 6 long), so every berth used to be refused.
- On a ship's first frame the trader's cog is not yet afloat in `voyage.afloat()`. Hence the 0.3 s wait before
  settling, the reservation box at her mooring, and the re-settle.
- The water out along a lengthened pier is in the mist unless a light reaches it, so the scene places a
  Lighthouse.
- A pier of 5+ dock columns brings Free build's visiting cog and galley (L39 and L40,
  `src/life/ships/harbour.system.ts`) to the player's pier in Empire, and they lie over her ships. That is why the
  harbour scene keeps the pier at 4.

**Asks.**
1. Free visitors in Empire (`src/life/ships/harbour.system.ts`, L39 cog and L40 galley). In Empire they call at
   the player's pier once it is 5+ docks long and lie over her ships. Hide them in Empire the way freighters are
   hidden.
2. Neighbours 04: end the trader's route at `traderBerth(pier, fits)` (`towns/trader.ts`) instead of the quay's
   water (`towns/start.ts:141`). Until then the fleet keeps a box clear around her mooring.
3. Almanac: if Empire's almanac should say the yard in words, or draw the four-piece yard, that belongs to
   `src/ui/lights/almanac.ts` or `pencil.ts`. The words are ready in the glossary.
4. Crane: if the yard's own timber crane is wanted rather than the dock's, J23's `dock-crane` needs an Empire-only
   skip on a yard's quay. That is a Free rule, so it must keep the digest.
5. Short home piers: with a 3-long pier only two hulls fit alongside and the rest anchor. A longer starting jetty
   would show the harbour better.

## Director, before the start (2026-12-14)
Written before Sea 12 to 21. Since then: her own berth is `homeBerth` (03d, 12); every craft keeps off every
other (18, `keepoff.ts`); nothing goes through a pier (19, `voyage/solid.ts`); lanes reach from any pier (19c to
19i); an idle ship saved in a quay is moved out (19c); the departure stall is fixed (Platform 09, 09b). Read
their Results first (`12`, `18`, `19c`, `19e`, `21`), say in the Result which lines were already true when you
started (with a picture), and do the rest. Drop "Measured" (done by Platform 09). The crane line: 03c made a
survivor town's quay bare; check the yard's quay the same way. The settlers' sail stays as it is (Sea 09 is
retired: every home is lived in at once). Browser: yes, port 5346, the only browser agent. About 120 turns:
stop at 150, Result written. Neighbours 04 waits on the trader's berth from this order.

## After the merge (director, 2026-12-14)
Merged. The Free line unchanged, typecheck and eslint clean; ships, empire/lights/sea, towns, voyage, solid-check and
every-scene seed 7: 34 files, 176 passed. Seen on the preview: `.context/director/d-harbour.png` and
`d-harbour8.png` (`ready=harbour`: the first boat alongside, the trader's cog, two cogs moored clear, one casting off
between the two frames, nothing touching). Seen there too: the shipyard's price tags float out among the other
ships, "Gun · 250" under the trader's "Trade" chip and stalks across a hull: card 16i. The Asks: the trader's route
to `traderBerth` goes to Neighbours 04; Free build's visitors at a long pier, the yard's own crane, the almanac's
words and a longer first jetty stay as Asks.
