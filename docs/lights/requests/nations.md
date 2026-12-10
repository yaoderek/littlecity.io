# Nations (Stage 5a, chapter 6 first half): running note

Branch `lights/5-nations` (worktree `wt-lights-5-nations`), cut from the trunk with Stage 5a's rules in.

## Done so far

1. **Their land** (`src/world/big/nations.ts`, `WorldPlan.nations`, tested on 20 seeds in `nations.test.ts`): placed after
   everything else (landing, towns, finds unchanged: tested), on the best headland of the generator's own Red Sails band
   landmasses (share 0.51–0.64), the yard levelled (built out over a little water where it must), a beach of sand with a
   walking way up to the gate, one or two piers with berths and moorings (at least five places, six usually), places to
   haul a ship out, a harbour mouth with a cog's way home, two or three outposts on islets stamped round it. The world
   gives places only (levelled ground, sand, the islets): **nothing of theirs is a block of the world** (no house, tower
   or dock blocks: those are the survivors' and the player's hands); `nextSeq` comes back as it went in. About
   0.06–0.09 s more a world.
2. **Alive** (`src/life/lights/nations/nations.system.ts`, art `src/parts/lights/nations.ts`): palisade with a fighting
   walk and ladders, the gate (shut; opens when taken), the old empire's great beacon (the Finds owner's beacon art, 1.15×),
   watchfires on the outposts and in the yard, their banners, drying racks; longships in harbour by `strength`, one or two
   hauled out on cradles while weakened; lookouts walking the walk (by the garrison: 4 / 3 weakened), guards at the gate,
   crews hammering and carrying. Nothing is made until the fort is first within the waking reach; nothing stepped beyond it.
   **Their buildings, drawn in their own hand** (finished 2026-12-10): the longhouse at the back of the yard (dark plank
   walls on a stone footing, thatch, boarded gables, crossed gable boards carved as their prows, a red band, two
   shields by the door, a smoke hole), two huts in the yard and one or two by the harbour, the timber watchtower beside
   the gate (braced legs, a railed platform at `TOWER_DECK` 1.75 open at the ladder's head, a plank roof with their
   striped cloth under its eaves, the main banner's pole through its peak, clear of the fighting walk), and the piers
   as timber jetties on piles (deck at `CELL_H`, 0.9 wide, a mooring post at the head). Ships lying in harbour ship
   their oars upright (`Vessel.shipped`) and put them out as they row.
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
  `yard` and `walls` are the garrison's posts: stand yours there. No yard point is inside a building.
- **Their buildings are meshes, not blocks: nothing in the world or the walking graph stops a soldier at them.** Keep
  clear yourself: `longhouse` (point, `yaw` its door's way; 2.7 long across the door's way, 1.25 deep, eaves 0.16
  more), `huts` (points with `yaw`; 0.95 × 0.82; the first two in the yard, the rest by the harbour), `tower` (point
  with `yaw` toward its ladder; 0.98 square, the ladder's foot 0.95 out). The straight way in from the gate to the
  beacon is clear. The piers (`piers`: first column out from the shore, `dx, dz`, `n` long) are water columns under a
  drawn deck at y = `CELL_H`: a figure put there stands on it (mine do); the walking graph does not know them.
- `racks`, `hauls`, `outposts` if you want them.

## For the Interface owner (`src/ui/lights/**`)

- The fort's mark is `fort:red-sails` (`MistMask.forts`, tappable) once its ground is explored: open its card there
  (`empire.nations()`, "Send the fleet"). Its name: `fortName(id)` in `src/life/lights/nations/start.ts`.
- The noticed moment: the rules' `changed` + `nations()[i].noticed`; or listen for my moment: `window.__lc` (not yet).
  Your one line goes there.

## Changed outside my folders (all marked "Nations")

- `src/life/lights/raid/raid.system.ts`: `LightsRaids.assault(e, hooks)` (an assault played as a raid, up to five ships,
  its end to `hooks.over`, never `raidOver`; ids kept apart by sign).
- `src/life/lights/ships/start.ts`: `ShipsHost.others()` (their ships part the cloud near the view, explore nothing).
- `src/life/raid/vessel.ts`: `Vessel.shipped` (0 out, 1 oars upright as when beached; default 0, so the raid's and
  everyone else's vessels are as before).
- (Taken back out: `setKeptIn` in `src/life/focus.ts` and its line in `crowd.ts`: with no house blocks of theirs there
  are no residents to keep in. Both files are the trunk's again.)
- `src/render/api.ts` (`MistMask.forts`, `sails`), `src/render/mapmarks.ts` (arts `fort`, `fort-taken`, `sails`).
- `src/app/lights.ts`: `setNations` at boot; `beaten`'s great light joins the field as the beacon catches (a held fort
  needs no clearing in `lightsOf` any more: it has no blocks to light). `src/app/main.ts`: start, frame, the map's
  marks, the lamps; `__lc.nations` (`world`, `home`, `state()`, `life()`, `marks()`, `fleets()`, `moment()`).
- `src/world/big/empire-world.test.ts`: the band's one fort; their pieces are sound (as a town's).
- Free build's fingerprint unchanged (`node tools/digest.mjs | grep -v '^empire\.' | shasum` = 78d81893…, as the base).

## Scenes (`src/app/ready/nations.ts`, tested in `nations.test.ts`)

`?empire=new&ready=redsails` (chapter 6 by day, noticed, their coast explored, the boat off it), `ready=noticed` (the
same, not yet noticed: they notice ten seconds in), `ready=assault` (their first assault casts off within five seconds).
Looked at in the browser on seed 7 on 2026-12-10 (`redsails`, `assault`): no console errors, life 0.6–1.0 ms a frame.
Pictures: `.context/nations/shots/redsails-fin-s7-*.png`, `assault-fin-s7-*.png`; the script `.context/nations/look.mjs`.

## Checks at the hand-over (2026-12-10, after merging the trunk with the weather fixes, bridges and the barracks)

Typecheck clean; lint clean on the branch's files; `vitest run src/world/big src/life/lights/nations src/app
src/empire/lights tools/translate`: 42 files, 538 tests pass (under a loaded machine two other owners' scene tests can
run past their 60 s; alone they pass in 31 s); Free's fingerprint 78d81893…; `perf:edit` 46 / 48 ms (budget 52; the
trunk the same minute 47 / 45).

## Not done

- **The noticed moment's extras**: no event of mine for the Interface to hang its one line on (the rules' `changed` and
  `nations()[i].noticed` are what there is; `__lc.nations.moment()` plays it again for a look). `ready=noticed` was
  checked by its test only, not looked at in the browser this time.
- **The map**: the fort and the assault's sails only; no marks for the outposts or the edge of their waters.
- **Ships casting off for an assault** leave one by one but their ways out are not kept apart: for a moment one's
  stern can pass through a neighbour's bow by the piers.
- **A ship hauled out on its cradle** (while weakened) was not looked at again after the oars' change (`shipped` is set
  to 1 for her).
- **Ground beside the gate**: the generator levels the yard only; on seed 7 a knoll of higher ground stands just
  outside the palisade by the gate (the way up from the beach passes it, as tested: each step at most one terrace).
- **Their buildings have no doors that open, no smoke, no light at night** beyond the watchfires; nobody goes in or out.
- The other two nations (Stage 5b).
