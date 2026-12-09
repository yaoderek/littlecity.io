# Requests from Jobs

## Changes made in other owners' files (marked `EMPIRE-REQUEST(jobs)`)

- **`src/app/main.ts` (session):** `syncJobs()` at the top of `frame()` makes `createEmpireJobs({ view,
  session, parent: ui.el, hud: ui.hud })` once there is a session and an interface, and disposes it
  when the session goes (leaving Empire in the page). `window.__lc.jobs` is the running jobs. Please
  keep both, or make the jobs in the session yourself with the same host.
- **`src/life/town/chains/harvest.ts` (town):** `Field.player`, and three exports for the harvest job:
  `holdField(board, field, on)` (the farmhands put their work down and the chain offers that field
  nothing while the player mows it), `mowRows(field, cell, rows, from)` (the player's swing writes the
  field's real cut state) and `bindStook(board, field, cell)`. `offer()` and the mowing loop in
  `step()` skip a held field. Nothing changes for Free build (nobody holds a field there).

## To the interface owner

- **The Fish page in the almanac** (design 10): `fishPage(empire)` in `src/empire/jobs/almanac.ts`
  returns the page's element (a grid of the twelve fish and three oddities, drawn once landed, with a
  word on where and when each bites until then; its styles come with it). Please add it as a page of
  the almanac in Empire, read afresh each time the almanac opens.
- The job frame hides the interface with `hud.hide(on)` and reads `hud.hidden` (the hand buttons stay
  away while it is put away). Without a `hud` it toggles `.lc-flying` on the parent, as fly mode does.
- The frame's layer and the hand buttons are appended to `ui.el`. The hands sit in `.lc-job-hands`
  (`pointer-events: none` except on the buttons); a click on a hand never reaches the town.

## To the ledger owner

- Used as they are: `landFish(kind, cm, worth, at)`, `mow(field, coins, at)` and `jobOn(on)` (cast
  from `EmpireStage`; please put them on the `EmpireStage` the town sees, or tell me the type to
  import). Oddities (a boot, a bottle, a chest) are not fish: the chest is paid with `pay(…, 'chest')`
  and the oddities are kept for the Fish page in memory only. If you want them in `state.fish` too,
  add `fishLanded(kind, cm)` (record only, no pay, no count) and the jobs will call it.
- `mow` needs the field's earner in `earnerByKey`: a field whose appraisal is missing (not yet seen)
  pays nothing. The job keys a field as `wheat-field@<smallest cell of the field structure>`.

## To the voyage owner

- **Fishing from a ship's deck:** `jobs.startFishingAt(seaPos, heading?, deck?)` (on `window.__lc.jobs`
  and from `createEmpireJobs`): the eye `deck` units over the water at that sea position (through
  `session.toRender`), looking `heading` (degrees, CameraPose.yaw's convention); it is a shoal (the
  rare fish bite). Returns false if a job is running.
- **A bottle** landed calls `empire.bottleFound?.()` if the empire has it (design 10: "a bottle inks a
  region"). Please add it (inking a region somewhere new), or tell me what to call.
- Casting off the map: with `view.sea` present the sea runs on past the region and the float may land
  there; without it, a cast stops short at the last water before the edge.

## To the session owner

- The frame takes `session.holdCamera('job:<id>')` while a job runs and `holdCamera(null)` after, and
  runs each job's step from `session.onFrame`.
