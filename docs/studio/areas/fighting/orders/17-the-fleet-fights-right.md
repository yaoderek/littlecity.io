# Fighting 17 The fleet fights right: her ships take damage, a free aim, T to pick a target      (core)
Branch: `studio/fighting/17-fleet`   Worktree: `prague/.context/wt-studio-fighting17`   From: lights/main (latest)   Port 5398.

## Derek, 2026-12-16 (his words)
1. "I think there's a glitch where my ships in my fleet genuinely can't be sunk or damaged."
2. "For fleet combat, make it so that you can move your cursor out of the aiming circle, but the aiming circle stays
   restricted within that range."
3. "Add maybe press T to target specific ships, to direct your fleet a bit more."

## What the player gets
1. **Every ship of hers takes hits and can sink**, followers as well as the one at the helm, from every enemy (Grey Court
   broadsides, Red Sails brigs, tower guns, the kraken's slam, sloops, raiders): find why they don't (Fighting 15 added
   mending ashore and hull upgrades; the foes may aim only at the helm's craft, or followers' hulls may not be in the hit
   test, or damage may be applied to an id that is never the follower's), fix it at the cause, with a test that a
   follower takes a broadside and sinks when its hits run out. Sunk is gone for good (Fighting 12).
2. **A free cursor, a clamped aim**: at the helm the pointer moves anywhere on the screen (the system cursor or a small
   crosshair); the aiming circle follows it but stops at the edge of her guns' reach (along the line to the pointer), so
   aiming past range never jams the view or the circle.
3. **T picks a target**: T targets the enemy ship nearest the pointer (or cycles to the next in sight on a second
   press): a clear mark on it (a ring and a small flag over it), and her whole fleet focuses fire on it and steers to
   bring guns to bear; T with nothing near clears it. A key-cap on the helm's keys line says "T target". The fight's
   mission/hint teaches it once ("Press T over a ship: your fleet fires on it").

## Every order of this batch
Model: Opus 5.5. No hard turn cap; high quality bar; commit after each unit, no attribution lines. Read
`docs/studio/HOW-TO-WORK.md`, `STUDIO.md` §3 and `FIRST-PRINCIPLES.md` first. Browser only through `tools/turn.sh gpu`, at
1440 × 900. Free build unchanged: `node tools/digest.mjs | grep -v '^empire\.' | shasum` prints
`78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`; `tools/free-graph.test.ts` passes. Every player line through `t()` /
`*.lines.ts` in nine languages, same change. Empire old saves need not be kept (must open without throwing). Targeted
tests; typecheck via `tools/turn.sh heavy npm run -s typecheck`. Prepared `ready=` scenes for what you change; pictures
from the built game in `.context/<order>/`, opened before saying a thing is in. Other agents run beside you in
`prague/.context/wt-studio-*`: never touch their worktrees; small edits to their files only when needed, said in the Result.
Write the Result at the end of the order: what changed, scenes, pictures, what is not done, tests, Asks.

## Result (2026-12-16, branch `studio/fighting/17-fleet`, from b8c917a4)

**Done.** Played in the built game (`vite build`, preview on 5398, `tools/turn.sh gpu`, 1440 × 900 at 1x, seed 7). The
scripts move the mouse and press T as Derek would (`.context/fighting-17/*.mjs`).

**Why her fleet seemed unsinkable (found before fixing)**
- The duel itself hurts and sinks a following ship. In `grey-patrol`, lying still, her galleon took 12 hits and sank.
- But two enemies only ever struck her ship at the helm:
  - **Red Sails brigs.** Their quarry is "her ship at the helm if it sees it", and both brigs laid their guns on it
    (`prefer`). In `red-pair`, her cog four columns off took 0 hits in 45 s while her frigate was sunk.
  - **The kraken.** Its blows fall only where her helm ship lies.
- The Grey Court's "weakest" usually picked her helm ship too, since hulls were level.
- A follower showed nothing when hit, and at its last hit it vanished in one frame. So hits that did land read as no hits.
- A save bug: the duel's `read` dropped an upgraded ship's hits past its kind's own (a galleon at Hull 2 with 13 hits of
  14 loaded whole), because the "crippled before order 12" check counted no upgrades. A ship that took real damage came
  back whole after a reload.

**The fix**
- **Red Sails:** the leader still rakes her helm ship, and its mate rakes the nearest other ship of hers (else hers).
  Tested: the mate's `prefer` is the cog, and the cog is hit and sunk.
- **The kraken:** its blows go round her ships, two at each (the warning, then the one that hurts). The order is her
  helm ship, then each ship of her fleet an arm reaches. Tested: a cog lying beside her is struck.
- **A follower going down:** at its last hit it is seen by no foe and lies still. It settles by the stern and lists over
  3 s (the fleet pose's `sink`, drawn by Ships), then leaves her ships for good. Its going down is saved
  (`duel.going`), so a reload never brings it back whole.
- **Old saves:** the crippled check moved into `install`, where Hull upgrades are known. Tested.
- New test `fleet/fleet-hits.test.ts`: a following cog takes a broadside laid on it, sinks at its last hit, settles
  and is gone; a save taken mid-sink; the Red Sails pair; the kraken.

**A free cursor, a clamped aim** (`src/empire/jobs/helm.ts`, `src/life/lights/sea/start.ts`)
- At the helm the mouse moves a small pencil crosshair, four ticks, over the screen. The aim circle follows it. Past her
  reach the circle stops at the reach, on the line from her toward the crosshair, with the dotted reach arc as before.
- The view turns only when the crosshair is pushed past its box (`CURSOR`: ±40% of the width, 34% up and 38% down from
  the middle), and only by the rest of the push. A still mouse is still a still view, with no turn speed and no dead
  middle.
- A click fires at the circle. E and clicks on things use the crosshair point.
- Seen:
  - The crosshair moved inside its box with the view still (yaw 0).
  - Pushed 144 px past the edge, the view turned 18.6°.
  - Over the horizon, the circle stood at her reach.

**T picks a target** (`src/life/lights/fighting/target/`, and `focus` in `fleet.rules.ts`)
- T picks the enemy ship nearest the crosshair, if one is within 220 px. Pressed again over that same ship, it picks the
  next ship in sight; with only that ship in sight, it keeps it. T with no ship near the crosshair clears the target.
- Every gunned ship of hers within 40 columns leaves her line for her station round the target, side on, and fires at
  it first. This holds even for a target past the 18 columns where her ships fight by themselves (tested on an unarmed
  hulk 30 off). When the target is beaten or gone, it is let go.
- **The mark:** a gold ring on the water round its hull, wider than the foes' red rings, and a small gold pennant on a
  staff just right of its red pin. The pennant drops in once. Gold is her colour (the map's conquered waters).
- **Teaching:** the first time her ships fight beside her, "Press T over a ship: your fleet fires on it" is said over
  her ship, once a game (`fleet.taught`, saved).
- **The keys line:** with an armed ship and other ships of hers, it reads "W/S sail · A/D steer · click fires · T target
  · Esc frees mouse". "Mouse aims" is dropped because the crosshair shows it, which keeps the line as long as before.
- All lines are in nine languages (`target.lines.ts`).

**Scenes**
- `?empire=new&ready=fleet-target`: her frigate, a galleon and a cog in the West Shallows. A Red Sails pair is 24
  columns off, and its second brig is already her fleet's target.
- `?empire=new&ready=fleet-sinking`: the Grey Court patrol is close off her bow. Her galleon lies off her starboard bow,
  one hit from its last, and goes under in view within about 5 s.
- Both are tested as the shell opens them (`target/target.test.ts`).

**Pictures** in `.context/fighting-17/` of this worktree. I opened each one.
- `target-picked.png`: the second brig with the gold ring and pennant beside its pin, the crosshair, the T line and the
  keys line.
- `target-switched.png`, `target-closing.png`: T over the other brig. Her galleon and cog have turned on it.
- `target-cleared.png`: after T over empty water, no ring or flag.
- `crosshair-past-reach.png`: the crosshair top right, past her reach. The circle is held at the reach on the line to
  it, with the reach arc.
- `crosshair-inside.png`: the crosshair out to the right with the view unturned (`red-pair-lone`).
- `fleet-sinking-1.png`: her galleon heeled and settling, with splashes beside the Grey Court frigate.
- `fleet-sinking-2.png`, `fleet-sinking-3.png`: down by the stern, then under with wreckage.
- `fleet-sunk.png`: gone, with wreckage left.

**Checks**
- vitest passed: `fighting/target` (3), `fleet/fleet-hits` (4), `fleet/fleet.test`, `duel` (16, two updated for the
  settling ship and the new bag field), `foes` (red-pair, grey-navy and the rest), `kraken`, `sea/acts`, `empire/jobs`,
  `app/ready/scene.test.ts`, `src/i18n`, `ui/lights/debug.test.ts` and `tools/free-graph.test.ts`.
- The kraken scenes test timed out once under load (73 s). It passes alone.
- `fleet.scene.test.ts` `fleet-fort` fails, as it does on the base (Fighting 16's Ask 3).
- Typecheck is clean, and eslint is clean on every changed file.
- The Free digest is `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` before and after every commit.
- `perf:edit` was not run: nothing here runs on an edit. The per-frame work added is one projection of a 40-point ring
  and one DOM transform.

**Files outside Fighting's folders** (small; owners named)
- Jobs/Voyage:
  - `src/empire/jobs/helm.ts`: `CURSOR`, the crosshair, `cursor()`, and the target's `screen` and `pick`.
  - `input.ts` and `types.ts`: KeyT becomes `target`.
- Sea:
  - `src/life/lights/sea/start.ts`: `aimPoint` is the crosshair, the crosshair element, `screen` and `pick` for the
    helm, and the keys line with T.
  - `sea.css`: the crosshair's look.

**Not done, and judgement calls**
- **No hull bars for her own ships.** A hit on a follower shows only splinters and a flash, and its sinking is the only
  big sign. A small "your fleet" card like the patrol's (each ship's hull bar, the target starred) would make damage
  plain. I left it out to keep the helm uncluttered beside Sea 26's mini-map.
- **The crosshair changes the feel of 10d.** Small mouse moves now move the crosshair, not the view. Turning needs a push
  past the box. The box size is one number (`CURSOR`); the playtest panel does not show it yet.
- **"T target" on the keys line** shows whenever she has another ship, even before they cast off. The keys line itself
  is said once a session, as before.
- **Balance:** her ships now share the Red Sails' fire, so her helm ship lasts longer and her fleet loses ships. Not
  retuned; Derek plays it first.

**Asks**
1. **Sea 26 (merge):** it also edits the helm's keys line and `helm.ts` (S to leave). Merge both keys lines into one:
   "S leave" and "T target" together.
2. **Director, for Derek:** is the crosshair box right? It is ±40% across, with the view turning only past it. Does he
   want a "your fleet" hull card at the helm?
3. **Platform** (`src/ui/lights/debug.ts`): a Camera row entry for `CURSOR.across` if Derek wants to tune it live.
