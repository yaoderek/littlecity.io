# Nations (Stage 5a, chapter 6 first half): running note

Branch `lights/5-nations` (worktree `wt-lights-5-nations`), cut from the trunk with Stage 5a's rules in.

## Done so far

1. **Their land** (`src/world/big/nations.ts`, `WorldPlan.nations`, tested on 20 seeds in `nations.test.ts`): placed after
   everything else (landing, towns, finds unchanged: tested), on the best headland of the generator's own Red Sails band
   landmasses (share 0.51–0.64), the yard levelled (built out over a little water where it must), a beach of sand with a
   walking way up to the gate, one or two piers with berths and moorings (at least five places, six usually), places to
   haul a ship out, a harbour mouth with a cog's way home, two or three outposts on islets stamped round it. Their pieces:
   a watchtower (two tower blocks), a longhouse and huts (thatch houses), the piers (docks). About 0.06–0.09 s more a world.
2. **Alive** (`src/life/lights/nations/nations.system.ts`, art `src/parts/lights/nations.ts`): palisade with a fighting
   walk and ladders, the gate (shut; opens when taken), the old empire's great beacon (the Finds owner's beacon art, 1.15×),
   watchfires on the outposts and in the yard, their banners, drying racks; longships in harbour by `strength`, one or two
   hauled out on cradles while weakened; lookouts walking the walk (by the garrison: 4 / 3 weakened), guards at the gate,
   crews hammering and carrying. Nothing is made until the fort is first within the waking reach; nothing stepped beyond it.
3. **Noticing** (`start.ts`): from chapter 6, the first time an explored or clear column lies within 40 of their waters,
   `notice('red-sails')`; when it is news: their horn (the raid's long call), watchfires flare (a warm bloom over the cloud
   too), the harbour's sails shaken half out and taken in (7 s).
4. **Assaults**: on the rules' `assault`, its ships cast off from their berths one by one, row out, sail a way over open
   water to a point 32 columns from the town's treasury, drawing abreast as the raid's fleet comes out; there the Defence
   raid takes them (seam `LightsRaids.assault`, up to five ships), each let go as the raid makes it; its end goes to the
   rules' `assaultOver` once. Nowhere to land: they sail home. Their sail is on the map from the moment the first casts off.
5. **The map**: once explored, the fort (`fort:red-sails`, tappable) with its name "The Red Sails’ fort" (nine languages);
   a taken fort is drawn lit with a gold banner.

## For the Battle owner (`src/life/lights/battle/**`)

Read `plan.nations[0]` (`WorldNation`, `src/world/big/nations.ts`). Columns are integers; "points" are world units
(a column's middle is +0.5); yaw as the raid's vessels (0 faces +z, bow along (sin yaw, cos yaw)).

- **Their ships in harbour**: `berths` (points, best first; `pier: true` alongside a pier, else moorings), `SEA_Y` for y.
  `berthPose(n, i)` in `nations.system.ts`. The harbour shows `strength` ships at the first free berths.
  **When their ships come out for your sea fight, call `setBattleShips(stage, 'red-sails', n)`** (`nations/show.ts`): I stop
  drawing the first `n` that lie there (draw yours from those berths: same pose, no pop); `0` gives them back.
- **The harbour's mouth**: `mouth` (column, open water): a cog's way runs home from it; their ships come out past it.
- **The landing**: `beach` (sand, terrace 1) and `landing` (the open water beside it, where boats come in); `way`: columns
  from the beach up to just outside the gate (each step one column, at most one terrace).
- **The gate**: `gate` (point on the ring, `dx, dz` the way out). The palisade is a ring of `radius` (5) round
  `(x + 0.5, z + 0.5)`, its fighting walk at `WALK_Y` (0.62) over the yard's ground (`level` × CELL_H).
- **The beacon**: `beacon` (its foot, world units); relight there. When the rules' `beaten` comes I play the beacon
  catching (spark, flare, steady; beam at night), haul their banners down and run the player's up, open the gate.
- **The garrison**: `walls` (14 points on the walk) and `yard` (12 points). **When the landing begins call
  `setGarrisonAshore(stage, 'red-sails', true)`**: my lookouts and guards are not drawn; yours are.
- `tower` (column of the watchtower), `huts`, `racks`, `hauls`, `outposts` if you want them.

## For the Interface owner (`src/ui/lights/**`)

- The fort's mark is `fort:red-sails` (`MistMask.forts`, tappable) once its ground is explored: open its card there
  (`empire.nations()`, "Send the fleet"). Its name: `fortName(id)` in `src/life/lights/nations/start.ts`.
- The noticed moment: the rules' `changed` + `nations()[i].noticed`; or listen for my moment: `window.__lc` (not yet).
  Your one line goes there.

## Changed outside my folders (all marked "Nations")

- `src/life/lights/raid/raid.system.ts`: `LightsRaids.assault(e, hooks)` (an assault played as a raid, up to five ships,
  its end to `hooks.over`, never `raidOver`; ids kept apart by sign).
- `src/life/lights/ships/start.ts`: `ShipsHost.others()` (their ships part the cloud near the view, explore nothing).
- `src/life/focus.ts` `setKeptIn` / `keptInAt`, `src/life/people/crowd.ts` (one line): their huts' people stay indoors.
- `src/render/api.ts` (`MistMask.forts`, `sails`), `src/render/mapmarks.ts` (arts `fort`, `fort-taken`, `sails`).
- `src/app/lights.ts`: `setNations` at boot; a held fort lights nothing of the player's (its middle and harbour as a
  town's clearing in `lightsOf`); `beaten`'s great light joins the field as the beacon catches. `src/app/main.ts`: start,
  frame, the map's marks, the lamps.
- `src/world/big/empire-world.test.ts`: the band's one fort; their pieces are sound (as a town's).
- Free build's fingerprint unchanged (`node tools/digest.mjs | grep -v '^empire\.' | shasum` = 78d81893…, as the base).
