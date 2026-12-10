# Jobs (branch `lights/1-jobs`)

## Running note

**Done**
- **The frame on one world** (`src/empire/jobs/frame.ts`, `index.ts`, `types.ts`): no session, no
  `src/empire/api.ts`, no regions or bounties. It needs the view, the stage and a `JobsEmpire` (the part of
  the contract's `Empire` it uses: `jobPaid`, and `kept('jobs')` asked below). The shell makes it once there
  is an interface (`startLightsJobs` in `src/app/lights.ts`) and calls `jobs.step(dt, real)` once a frame;
  the HUD is put away (`ui.hud.hide`) while a job runs. Harvest, shearing, herbs, honey, the dive, the cannon
  and the helm still compile but are not registered.
- **Fishing re-pointed** (`fishing.ts`, `catch.ts`, `angler.ts`, `rocks.ts`): from the rocks at the landing
  (`shoreRock`: the shore column near the fire with the most open water in front, rock first; the hand sits
  over whoever fishes there, else over the rock) and from a pier (anyone fishing). Fish by season, time of
  day and rain only. Each catch pays `jobPaid('fishing', catchQuality(worth), cell)` (quality 0 for a sprat's
  worth to 1 for a halibut's; a chest is 1; a boot and a bottle pay nothing). The longest wait for a bite is
  9 s (a fish swimming from far off hurries). The caption shows the gold that came back, or "nothing more
  for it today" when the rules pay 0.
- **Felling** (`axe.ts` the rules, `felling.ts` the drawing, `felled.ts` the regrowth, `woods.ts` the trees):
  the hand over any standing tree in the light (at most three tree hands, nearest the middle of the view).
  From your own eyes at the trunk's foot, on the side you looked from: a press swings the axe (bites
  0.13 s later); a beat after each bite the tree creaks and sways away; it is back 1.0 s after the bite: a
  bite within 0.11 s of that is deep (notch +1), within 0.25 s fair (+0.5), else it glances (+0.15, a
  bright tick, the axe kicks back). The first bite, or one after the tree has settled, is fair. Notch 5:
  it groans (the eye is drawn up to the crown), leans your way for 1.7 s: step aside (A/D, arrows, the
  stick, a sideways swipe) and it falls past you; stood under, it falls just beside you, you duck, and the
  fell is worth ×0.6. Crash: leaves burst, birds go up, dust along the trunk; `jobPaid('felling', quality,
  cell)` and one sawn timber lifts off the trunk for each block paid (up to 8). Quality = the mean of the
  cuts (deep 1, fair 0.6, glance 0.2) × the step. On the beat it takes six bites, about 12 s in all.
- **The felled tree** is never erased: its structure is lifted (`stage.liftStructure`) and hidden, a stump
  drawn; after 1 minute of clock time the same tree shows scaled small about its foot (the sapling) and grows
  back over 5 minutes, then the lift is let go. Kept by cell under `kept('jobs').felled` (clock ms).
- Tests: `axe.test.ts` (beat window, the count of cuts, lean and step aside, the fall, regrowth, saving,
  pay), `rocks.test.ts` (the rocks on 5 generated landings, fishing's pay, what fish depend on),
  `angler.test.ts` (as before, plus the 9 s wait).
- Dev page: `/src/empire/jobs/dev/play.html?empire=new&seed=3&job=felling` (or `fishing`, `none`).

- Merged `lights/1-rules` (the rules' first cut): its `createEmpire` satisfies `JobsEmpire` as it is
  (`rocks.test.ts`: fishing pays gold, felling blocks, a clean fell more).
- Played at 1440×900 and at 390×844 with real touch (a tap on the hand, taps on the beat, a sideways swipe):
  pictures in `prague/.context/lights-1-jobs/` (`desk-*`, `phone-*`).

**Next**: when the Interface owner's shell is joined, pass its Empire (`empire: () => lightsRun.empire`)
instead of the stand-in in `src/app/main.ts`.

**Numbers**: felling on the beat: 6 bites (the first fair, five deep), quality 0.93, about 12 s from the
first swing to the crash, 4.6 s more for the timbers before the job ends. The stand-in paid 6 blocks; the
rules' first cut pays `fellBlocks × (0.5 + q)` tapering after a few goes. Fishing: a bite within 9 s
always (it came within 12 s of the cast in both runs, the cast's flight included); a mackerel of 36 cm paid
6 gold, a chest 40 (stand-in).

## Requests

### To the Interface owner (`lights/1-interface`)

The jobs are wired in `src/app/main.ts` between the marks `── Jobs owner (Stage 1, marked) ──` and
`── end Jobs owner ──`, plus one marked line in the frame loop (`jobs?.step(dt, real)`, right after
`session?.frame(dt, real)`). What to call and when:

0. **Your branch already makes the Empire** (`LightsRun.empire` in your `src/app/lights.ts`): at the
   join keep my `startLightsJobs` and pass `empire: () => lightsRun.empire`; my `syncJobs` and the
   `jobs?.step` line in `main.ts` go with your wiring. Our two `main.ts` changes touch the same
   `syncJobs` block (the retired session's), so expect a small conflict there.
1. Once the interface exists and `lightsBoot`/`lightsRun` are set (the first frame does it in
   `syncJobs()`):
   `startLightsJobs({ boot: lightsBoot, run: lightsRun, view, parent: ui.el, hud: ui.hud, shape: () => game.shape, empire: () => <the Empire>, track })`.
2. Every frame, before `life.update`: `jobs.step(dt, real)`.
3. When the empire goes (leaving Empire): `jobs.dispose()`.
4. **Replace the stand-in**: `const jobsEmpire = standInEmpire()` is there only until the shell makes the
   Rules owner's `Empire`; pass that one instead (`empire: () => empire`). The real `Empire` satisfies
   `JobsEmpire` as it is.
5. While a job runs the frame calls `ui.hud.hide(true)` and `hide(false)` after; the tray, the count and
   The town asks must hide with it (they do through `lc-hud-hidden` today).
6. The count on the HUD should move when a job pays: the jobs call `jobPaid`, which (in the real
   Empire) emits `changed` and `blocks { why: 'felling' }`. Nothing else is needed from the jobs.

### To the Rules owner (`lights/1-rules`)

1. **A small place for the jobs' state in the snapshot**: `kept(owner: 'jobs'): Record<string, unknown>`
   on `Empire`, returning the same plain JSON object every call, saved in `snapshot()` and given back by
   `createEmpire(seed, saved, now)`. The jobs keep `{ felled: { [cellKey]: clockMs } }` in it (a few
   dozen numbers at most). Without it felled trees grow back on reload.
2. `jobPaid(job, quality, at)` is called with `job` = `'fishing'` (pays gold; quality 0–1 is the catch's
   worth) and `'felling'` (pays blocks; quality 0–1 is how clean the fell was). A chest on the line is
   `'fishing'` at quality 1. The jobs show exactly what comes back, 0 included.
3. The words: the jobs say **gold** as zh 金币, ja ゴールド, ko 골드, fr or, de Gold, es oro, pt ouro,
   tr altın; please use the same (or tell me yours and I will follow) and add them to the glossary.

4. Your first cut's three chapter goal lines (`src/empire/lights/chapters.ts:28–30`) are not yet in the
   eight locale files: `tools/translate/lines.test.ts` fails on them after merging your branch.

### To the Town owner (`lights/1-town`)

1. **A settler fishing from the rocks** in chapter 2: stand them at `shoreRock(terrain, size, plan.landing.fire)`
   (`src/empire/jobs/rocks.ts`; column `x, z`, looking along `heading`, a person's heading) with the fish pose
   (`goal.pose === 'fish'`, lingering, no errand, as the pier's angler): the hand goes over them, and the job
   sets them aside while the player fishes in their place.
2. Nothing in the town should erase or move a felled tree: it is still a tree block.

## Play notes

What still feels weak (plainly):

- **Felling, the chopping view is crowded.** A tree's crown starts about at eye height, so from an axe's
  reach the crown fills the top third of the picture, and the next tree or the plant at the foot often
  fills a corner. It reads, but it is close and green. A wider lens for this job, or standing a little
  further and lower, may help; Derek should judge it in the real game.
- **The fallen crown covers half the picture at the crash** on a desktop; the timbers rise in front of it
  and fly up, but they are small against it. On a phone, during the lean the eye looks up into the sky.
- **The rhythm is learnt by eye and ear only** (sway, creak, chock). The sounds were never heard here
  (headless): they are synthesized like the fishing's, but their balance is untested.
- **The trunk lies across the stump at notch height** after the fall (it hinges there): believable, but
  the join is plain.
- **The rocks** on seed 3 are a sandy point at the stream's mouth, not rock: `shoreRock` prefers rock but the
  landing there has none near the fire.
- **The hand over the rocks** shows with nobody there until the Town owner stands a settler on them.
- Fishing itself is unchanged from the first build and reads well (cast, float, bite, fight, the catch held
  up with what it paid).
