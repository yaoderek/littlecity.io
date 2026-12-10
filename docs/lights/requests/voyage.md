# Voyage (Stage 2) — running note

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
