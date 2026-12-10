# Voyage (Stage 2) — running note

## The helm: drag looks, clicks act (2026-12-10)

- `19047a9f` "Helm: drag looks, clicks act" and the follow-up: at the helm the cursor stays free (the frame's
  `freePointer`, marked in `src/empire/jobs/{frame,input,types}.ts`). A drag with either button (or a finger off
  the stick) orbits round her: all the way round, the eye's height 8°–72°, the wheel zooms 0.55×–2.8×; a drag
  never steers. After a drag the view holds 3 s, then eases back behind her over ~1 s only while she moves or
  turns; stopped, it stays. The chase eye's own care (rising over land, holding a beacon) gives way while the
  player looks. Default chase eye higher (up 5, back 9) so the open water round her shows.
- A plain click (under 8 px) is cast through the helm's eye (`src/life/lights/sea/eye.ts`): an interface button
  under it (the finds' salvage and mend pills, a card's buttons) is clicked; else the relight pill; else the
  town's tap targets; else open water: `onHelmClick(point)` in `start.ts`, unused, for ships' guns.
- The finds' pills and names are now placed through the helm's eye while it draws (`seenOnScreen`, marked in
  `src/ui/lights/index.ts`). E or Enter does the nearest thing in reach; a ring pulses once over it as it comes
  in reach; the beacon's relight has its own pill. Hints in nine languages.
- Seen with real input on `ready=voyage` (drag, "Sail there" with W held, the wreck's pill clicked from the helm:
  salvaged; on to the beacon, E: relit) and `ready=beacon` (drag, E: relit). Pictures:
  `.context/lights-2-voyage/helm-voyage/`, `helm-beacon/`.
- Not done: a find's or town's card opened from the helm (cards are hidden while a job runs and placed by the
  builder's camera).

## Derek's pass (2026-12-09 night): WASD, faster, a swath explored

- `5dfe6a86` **WASD**: W forward (full way in ~1 s), S slows, stops, backs at 30%; A/D steer (30°/s even
  stopped); let go and she glides to a stop in ~2 s. No sail setting anywhere: the sail fills and furls with her
  way. Drag still steers; the stick: up forward, down back, sides turn. Space: the bow's view. Hints in nine
  languages ("W and S: forward and back. A and D: steer.").
- `94079fe3` **Faster**: 2.6 columns a second, 45°/s under way, 30°/s stopped; the wind never slows her, a
  following wind +15%; "Sail there" the same, easing off over its last 7 columns; the chase eye follows her turn
  twice as fast. Cove to beacon steered along the seaway, 8 winds: seed 3 33–36 s, seed 7 29–32 s, seed 11
  46–50 s; held keys in real time on seed 7: about 30 s. Nothing passed through on any run.
- `5c6217a0` **Explored for good**: `field.look(x, z, 16)` swept along her way (`sweep`, at most 1.5 apart,
  every 1.5 columns of way), seen kept in the save. Tests: a straight 60-column run at 5 frame lengths leaves no
  unseen column within 14; her whole voyage on seed 7 is seen 14 either side.
- **Dead stretches** (rays from her berth, a minute's sailing, nothing (other land, reef, find) within 16):
  only straight out from the cove toward the near corner, where the generator keeps the first two bands 48 from
  the edges and so leaves a ~36-column strip of empty sea. Seed 3: 225° 43 cols (to 55,20), 247° 34, 270° 27;
  seed 7: 180° 29 (to 14,94), 202° 37, 225° 47 (to 20,56); seed 11: 202° 30, 225° 37, 247° 42, 270° 46,
  293° 53 (to 81,14). Along the coast and toward the beacon nothing is over 25. Proposal (for whoever owns the
  generator now): two or three small things in that outer strip, 15–35 from the edge (a reef with a wreck, an
  islet with a shoal, the bottle), by letting reefs and islets of the landing band keep MARGIN_LAND (12)
  instead of MARGIN_HOME (48).

## Art-2 fix pass (2026-12-09, after merging trunk with Round A)

Pictures: `.context/lights-2-voyage/hand-seed7/` (the repair strip `001`–`016`, a first voyage sailed by held keys
in real time `018`–`043`, arrival `044`, the relight strip `046`–`067`), `.context/lights-2-voyage/seed3-*.png` and
`seed7-*.png` (the set pieces, "Sail there", lying beside the wreck, the beacon held in view, the spread after
the lamp). Tools: `src/life/lights/sea/testing/hand.mjs` (keys held, real time), `look.mjs` (fast).

| Fix | State |
|---|---|
| 6 input | done: the mouse steers only dragged 8 px with its button held; a click does nothing; Space alone (a key: `JobInput.space`, marked in `src/empire/jobs/{types,input}.ts`) is the bow's view; "Sail there" ends only on a steering key, the stick or a drag, and says "You have the helm" |
| 5 lying | done: a wreck's hull and rocks are solid with keep-off (`WRECK_KEEP` 2.3); left within a find's reach she stays (no mooring to a beach); "Sail there" plans its way round the land, ends within reach with the sail down; tested on 3 seeds |
| 17 hints | done: the relight hint only for an unlit beacon; "Land ahead" only while she makes way under sail |
| 2, 13 the eye | done (my part): chase eye up 3.6, back 8.5, 1.4 to port, looking 3 columns ahead of the bow; rises over land between it and her; near a beacon it draws back and up to hold her and the lamp. The sky over the mist and the sea's reach are the Look owner's |
| 2 the yard | done: yard and sail braced 25° to the wind's side |
| 9 the bow's eyes | done: an eye over the stem-head, the sail not drawn; the last tweak (stem smaller) is not looked at |
| 3 repair | done: three settlers walk down, mend (hammers), the mast; they push her stern first straight down the sand (1.5 s), a ring, a settle; then one steps aboard and she makes her way out; she never turns on the sand. The view eases to the wreck only if it is small or off the middle |
| 3 relight | done (my part): the view eases to hold boat and lamp; the dinghy lowered from her side; the settler carries a lantern on a pole and a warm DOM point (10 px) that never shrinks; he goes in at the tower's foot; the rules' price and the Finds owner's lamp at the top of the climb; the light spreads 1.3 s after (`RELIT_SPREAD_MS` in the shell); the wheel waits until he is back aboard. Gold is still taken at the lamp, not on the press (the rules' `relight` lights the lamp at once) |
| 4 lantern | done: a lit lantern at the masthead. The lamp's ring and pool are the Look owner's |
| wind | done: a red pennant streams downwind; faint streaks drift with the wind; speed 0.4 + 0.6 × downwind (1.6 before the wind, 1.1 across, 0.65 into it); slowest turn 20°/s |
| 14 cloth | done: one canvas tone, two pencil seams, the red band, belly 0.15. Some light-grey rectangles still show on the cloth's lit side in the pictures (the renderer's shading, not the mesh) |
| 15 wake | done: a V of short strokes off the bow and a trail astern, sinking away in 2 s; no rings |
| 16 cove | done: her berth needs open water over 120° and room to swing; the launch path brings her out |
| 17 two wrecks | done (small change in `src/world/big/finds.ts`): an islet's wreck or shoal is not placed within 12 of another find |
| a pinned boat | found and fixed: bow and stern against land she could not turn; now she is eased off the way that lets her turn |

First voyage steered (test helmsman along the seaway, 8 wind bearings): seed 3 69–108 s → now ~85–120 s at 1.6;
seed 7 53–102 → ~60–115; seed 11 89–143 → ~100–160. By held keys in real time on seed 7: 74 s cove to beacon with a
fair wind. **How it feels** (seed 7, keys held): the coast slides by, wrecks and ruins come out of the mist every
10–15 s; the pennant and streaks make the wind readable and turning across it costs speed, so the choice of
course is real but small; still no reason to trim the sail. Open water is quicker and less dull, but the top
half of the screen by day is still mist (the Look owner's sky).

Not done: fix 7's rough sea (wave marks, pitching, darker mist), the 20 blocks flying to the hull, hammer
puffs and planks going on one at a time, the chapter line and "Found!" tags held back after the spread
(the interface's and the Finds owner's), the slits lighting in the tower (Finds).

Branch `lights/2-voyage` (worktree `wt-lights-2-voyage`), merged `lights/2-rules`, `lights/2-finds` and
`lights/main`. Pictures: `.context/lights-2-voyage/seed<N>-*.png` in the worktree, from
`tools/turn.sh gpu node src/life/lights/sea/testing/look.mjs --seed 3,7,11` (the real app, 1440×900,
`?empire=new&seed=N&chapter=3`: real clicks on the repair, wheel, chest and relight bubbles; the sailing itself
stepped quickly in the page by the boat's own rule through "Sail there").

**See it:** `?empire=new&seed=3&chapter=3` (a throwaway opened at chapter 3 with 60 blocks and 2,000 gold; any
`chapter=N` ≥ 2). Hammer bubble over the wreck → she is mended and floats out to her berth → wheel bubble → the
helm (W/S sail, A/D or a drag steer, Space the helm's own eyes, Leave) → sail along the coast → a wreck (the
Finds owner's chest bubble) → the dead beacon → Leave beside it → "Relight · 900 gold" → a settler rows ashore,
climbs, the lamp catches, the light spreads over that shore.

## Done (35 tests: `src/world/big/finds.test.ts`, `src/empire/voyage/voyage.test.ts`; the world's own updated)

1. **Finds in the world** (`src/world/big/finds.ts`, called by the generator; `WorldPlan.finds` and
   `plan.seaway`): the dead beacon on a headland of the wild landmass nearest home by water (inside the
   skiff's band); the seaway (open water ≥ 3 off land, hugging the coast) from the cove to it; two wrecks on
   reefs (2–4 rock columns stamped in the sea) at about 0.4 and 0.75 of the way; 1–2 shoals and the chart
   fragment (it `shows` the first survivor town's landmass) just off it; ruins on the 3 nearest wild
   landmasses as real `marble` and `pillar` blocks, blasted (stage 3, some pillars 2), near a shore; the hut a
   wooden house fallen in; the timber; a wreck or shoal by each wilds islet in the band. None in the home
   light; nothing at sea seen from the start. Tested on 20 seeds.
2. **The boat** (`src/empire/voyage/{sailing,voyage}.ts`, pure): wrecked until `boat.repaired`; then floats
   off the beach where the wreck lay and makes her own way out of the cove to a berth with room to swing.
   Sailing copied from the lattice build onto world columns (her real hull 3.1 × 1.25: land, docks — any
   block at the water's level — and the last 4 columns are shores); top 1.5 col/s; the rough sea turns her
   back where the skiff's band ends (share 0.275 → 0.30, never past). `field.look` every 0.75 columns; every
   find that has come to be seen is told to the rules (`found`). `reached`: nearest find within 6 of her bow,
   middle or stern. Leaving the helm within 8 of a beach, a dock or her berth she comes in to lie there.
   "Sail there" (`setCourse`): she steers herself to a find until the player steers. Relight: the gold
   checked, a settler rows ashore (3.5 s), climbs (3 s), the rules' `relight(id)` takes the price at the lamp
   (their `relit` adds the light), the lamp catches (1.6 s). Saved in the record's `state.voyage`.
3. **At sea** (`src/life/lights/sea/`): the mended boat (the wreck's own hull, a whole mast, a tiller, pale new
   planks), launched from the wreck's place; the sail raised and lowered from the yard (a bundle furled,
   brailed under the helm's eyes); bobbing on the swell, the bow lifting with her way, heel to leeward and out
   of a turn; wake rings astern and off the bow; a helmsman at the tiller; the dinghy and rower for the
   relight. Her **lamp** on the light field (reach 4.5, id `boat`): what she is beside shows in colour.
   Bubbles (paper, like the hand buttons): repair over the wreck, the wheel over her, Relight with its price.
4. **The helm** (`src/empire/jobs/helm.ts`, registered by the sea's glue): chase view (low behind her, lagging
   her turn, pulling back and widening with her way, riding the swell) and the helm's own eyes on Space; one
   hint line; each find's name held up as it comes out of the mist.
5. **Relighting**, end to end with the real rules: chapter 3's goal met, chapter 4's line appears.

## Numbers

| Seed | Beacon from the fire | Seaway (cove → beacon) | Steered along the seaway (test, wind 0.8) | "Sail there" via wreck-1, real app (wind 0.7) | Home by "Sail there" |
|---|---|---|---|---|---|
| 3 | 51 columns | 99 columns | ~110 s | 53 + 125 = 178 s | 179 s |
| 7 | 59 | 81 | ~75 s | 38 + 78 = 116 s | 173 s |
| 11 | 65 | 132 | ~110 s | 92 + 110 = 202 s | 222 s |

"Sail there" goes the planned way over open water (≥ 3 off land) and sails half before it is set full, so it is
slower than a player who sets full sail and cuts close. The rules' pacing model assumed 60 s to the wreck and 90 s on to the beacon: these are near it.

## Changed outside my folders (all marked "Voyage (Stage 2)")

- `src/app/lights.ts`: `setFinds(plan.finds)` at boot; `empire.lights()` added to the great lights at boot and
  each `relit` light when it fires (`addGreat`); the boat's lamp (`setBoat`, `BOAT_LAMP`) and the land mask
  without it (`landClear`, `landMask`: the build gate, the rules' `see` and the jobs read it, so the lamp
  clears nothing to build, mend or work); `keep()`; `?empire=new&chapter=N` for looking.
- `src/app/main.ts`: `startSea` after the jobs, `sea.frame` each frame, `__lc.sea`; `findsSource` gets
  `boat()` and `sail()`, and its `mist()` leaves the lamp out; `setMist` passes `finds` (the map's pins).
- `src/ui/lights/finds.ts`: `PINS_IN_DOM = false` (the map draws the found finds itself now).
- `src/empire/light.ts`: `LightField.lightsAt(x, z)` (how many lights reach a column).
- `src/life/lights/landfall.system.ts`: the wreck is put away once the boat is repaired.
- `src/render/api.ts`: kept both `marks` (Finds) and `finds` (map) on `MistMask` at the merge.
- Translations: my 16 lines and the Rules' chapter 4 line in all eight locale files.

## Weak / next

- The boat's lamp is drawn with the light's soft ring at its edge, so it reads a little like territory.
- She lies in the cove when brought home by hand (moored to the beach nearest), not always at her berth.
- Diving on a wreck is the Finds owner's rowing boat, not a dive mini-game yet.
- At the helm the Finds owner's "Found!" tag is placed by the orbit camera: under the helm's eyes only my
  caption is right.
- The rower is small at map zoom; the lamp's catching is the Finds owner's fire.
