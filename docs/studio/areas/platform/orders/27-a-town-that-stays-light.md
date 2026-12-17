# Platform 27 A town that stays light: people, and real play's lag      (core)
Branch: `studio/platform/27-town`   Worktree: `prague/.context/wt-studio-platform27`   From: lights/main (latest)   Port 5397.
Model: Opus 5.5.

## Derek, 2026-12-16 (his words)
"Still massive performance improvements to be had … There's a ton of random people that spawned in my city, and I think
it's a kind of lag in my game."

## The work
1. **The people**: find why a grown Empire town fills with people (settlers' skiff landings, homes counted, the crowd's cap
   on the big chart, people of other towns or scenes, the mend's hands, raid survivors…): count people over 20 minutes of
   play from `?empire=new&seed=7` through the guided start to a fleet (a script driving the start, or scenes `harbour-full`,
   `dock-fleet`, `bread-sold`), and their cost per frame. Bring the crowd to a sensible number for the town's homes (the
   Free game's own cap and density are the reference) and make far or hidden people sleep; no one appears out of nowhere.
2. **Real play's lag**: profile the play Derek does (building at home with a fleet in the bay, sailing out, a fight, coming
   home) on the built game at ×1 and ×2 with `tools/empire-speed.mjs`, `tools/profile-frames.mjs`, `tools/page-memory.mjs`;
   fix the top costs (Platform 23–25's leftovers: `see`, generator steps, GC; plus whatever the new content added: towers,
   patrols, sea life, storms, the Iron City). Goal: home building and sailing hold 60 fps with no frame over 50 ms after the
   start; numbers before/after per route.
Platform 26 is deleting cut mechanics at the same time (it will also save time); keep your edits off the code it removes.

## Every order of this batch
No hard turn cap; high quality bar; commit after each unit, no attribution lines. Read `docs/studio/HOW-TO-WORK.md`,
`STUDIO.md` §3, `FIRST-PRINCIPLES.md` first. Browser only through `tools/turn.sh gpu`, 1440 × 900. Free build unchanged:
`node tools/digest.mjs | grep -v '^empire\.' | shasum` prints `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`;
`tools/free-graph.test.ts` passes. Player lines in nine languages. Visual changes judged by full-size frames beside the
Free game's own (`little-city-quality-bar-visuals`). Targeted tests; typecheck via `tools/turn.sh heavy npm run -s
typecheck`. Other agents beside you in `prague/.context/wt-studio-*`: never touch their worktrees; small edits to shared
files said in the Result. Write the Result at the end of the order: what changed, numbers, scenes, pictures, not done, Asks.

## Result

Branch `studio/platform/27-town`, from 3dd7994a. Commits 82cca324 (the households), 9ca8ec98 (far retirees gone at once),
then the mending cache and door table, then the tools and this Result. Nothing merged, pushed or published. Free digest
`78d81893…` before and after every commit; `tools/free-graph.test.ts` passes. No world-making file touched.

### The people: the cause
Counted on built games (`vite build --minify false`; `.context/p27/dist-before` = 3dd7994a, `dist-a4` = this branch)
with the new `tools/people-count.mjs`: the crowd (`__lcPeople`) by mode, and every figure made by `stage.spawnMesh`, found
by the stack of the call that made it. Three causes, the first two the crowd's (src/life/people):
1. **The crowd walked every bed, not the town's people.** It walks the plan's residents (L21: ceil(cells ÷ 2) a house,
   every `house` in the joined dressing, up to 60 nearest the view), while the rules count only those who have arrived
   and live in her own homes (`awake()`, the homes filled in the order built). harbour-full: HUD **28 people, 67 walked**.
2. **Churn at the shore.** The 60 are chosen again whenever the view moves 32 columns (and on every dressing). Those no
   longer chosen walked off into the sea and faded; newcomers walked up out of the water from the town's arrival point
   ("people appear out of nowhere"). Panning from home: 15 → 48 walking off at once, and the homes of other islands
   walked as the view passed (48 people of a far town). At night in dock-fleet 33 of 67 were walking off.
3. Other drawn figures, not the crowd: carriers of the chain links (`work/carry.system.ts`, 11 to 13 walking in
   harbour-full), the five Red Sails longships' 15 crew posed every frame wherever they were (`longship.show`, 21 ms a
   second of oars), settlers off the skiff (4, they belong), yard and ship crews (hidden while not wanted).

### The fix
- `Empire.households?()` (new, optional, `src/empire/lights-api.ts`; one line in `home/rules.ts`: the rules' own
  `reach.filled()`): each of her homes → how many live there. The people system hands it to the crowd
  (`CrowdOptions.households`, read through the `src/life/lights/empire.ts` seam; Free never sets an empire).
- The crowd (`crowd.ts`): with households it walks only resident *k* of a home while *k* < that home's count; the rest
  of the joined world's houses (other islands, wonders) walk nobody. The cap and density stay the Free game's (60, a
  resident per two cells). `recount()` chooses again without a new dressing when the rules' answer changes (asked every
  0.5 s). A newcomer to a home (settlers moved in) is first seen at **its door** (`settleIn`); one come near as the view
  moves is about their day at the waking reach's edge, past the view's. One no longer wanted while the home stands
  (`retiring`) walks home and in at **their own door**; inside, or out past the view's edge, they are gone at once,
  unseen. Nobody walks into the sea or up out of it (the mischief's ashore people off a sunk ship still do: they came out
  of the water). The rules' first answer, a moment after the page's first dressing, is the town as it was (5 s).
- Far longships sleep (`longship.show.ts`, `asleepAt`): not posed past the view's edge; a sinking runs to its end.
- Same results, less work (Free code too): the town's builders read which buildings are being mended once a change, not
  over every piece of the world each frame (`mischief/response.ts`, 8 to 13 ms a second on the chart); the crowd's door
  table built in one pass (it made a new list a door, the whole chart's graph, each sync).

### People, before → after (built game, 1440 × 900, ×1)
| scene | before: crowd made / out of doors / walking off | after |
|---|---|---|
| harbour-full, HUD 28 → 32 people (settlers landing) | 34 → 67 / 50–54 / 0 | **28 → 32 / 23–28 / 0** |
| harbour-full, the builder's view panned away 40 s | 77–83 / up to 71 / 15–48 | **28, then 20, 16, 10** (her own, going home) / 0 others |
| dock-fleet (night), HUD 32 | 67 / 36 → 19 / 33 → 15 | **32 / 3–5 / 0** |
| bread-sold | 6 / 1–5 | 5–6 / 1–5 |
| home `?empire=new&seed=7` (start) | 0 | 0 |

The other figures are as before but the longships' (asleep when far). The people system's share of a frame (CPU
profile, 200 µs sampling, ms a second): home with the fleet, panned 32 → 21; sailing out 30 → 7.5; the fight
(grey-patrol) 29 → under 6.5 (no longer among the top six systems). All life systems: 143 → 129, 186 → 159, 162 → 144.

### Real play's lag, before → after (×1, `tools/empire-speed.mjs --quality 0`, 15–20 s, profiled)
| route | frame gaps over 50 ms / worst | JS frames over 25 / over 50 |
|---|---|---|
| home with a fleet, the builder's view panned (dock-fleet `--pan 300`) | 7 / 367 → **4** / 383 | 10 / 2 → 25 / 1 |
| sailing out from home (dock-fleet `--sail ahead,300`, the helm's own pace) | 8 / 383 → 11 / 600 | 10 over 40 → 17 over 40 |
| a fight (grey-patrol `--sail ahead,100`) | 63 / 317 → 67 / 483 | 49 over 50 → 71 over 50 |
The Mac's load average was 8 → 15 → 32 across these pairs (other sessions); the after runs came later and under more
load, so the frame numbers are not a reading of this change; the per-system times above are. **The goal (60 fps, no
frame over 50 ms) is not met** and could not be judged here. ×2 was not run: at load 15–32 nothing at ×2 reads (23's trap).

### What is left (measured: what the long frames were made of)
- The fight: `growShapes` → `resolveShapeSteps` / the shipyard rule's `partSteps` (up to 64–79 ms a frame, in 47 long
  frames of 20 s), `see` (up to 57 ms; Platform 26 is changing `look.ts` now, so left), three's `setup`/`needsUpdate`
  (VAO, up to 121 ms), `stepStructure` (up to 63), the stream, GC (0.4–0.7 s inside long frames).
- Home and sailing: `see` 12–18 ms each dressing, `stepStructure` 14–51, `resolveShapeSteps` 28–34, the pool's whole
  sends (`syncCard` → `sendWhole` 26–38 ms), gulls' `survey` (20 ms a second while sailing).
- The chain carriers (`carry.system`, 11–13 figures) and the workers' walkers are Work's, which Platform 26 is cutting;
  untouched.
- No script drives the guided start for 20 minutes; the scenes stood in (the order allowed it).

### Pictures
`.context/platform-27/` in this worktree: `before-` and `a4-harbour-full-{0,20}.png`, and `compare-harbour-full-town.png`
(the town, 2×, before above after: the same town, its square and streets with fewer stray figures, none on the open
grass). `.context/p27/shots/`: the counting runs' frames (dock-fleet at night: lit windows, the few owls out).

### Tests run (through `tools/turn.sh heavy`)
Typecheck clean; eslint clean on every changed file. vitest: `src/life/people` (with the new `households.test.ts`: only
those living walk; Free walks every resident; a newcomer is first seen at their door; one no longer wanted goes home and
in, never to the sea), `src/empire/lights/home`, `src/life/lights/fighting/foes/longship`, `src/life/mischief`,
`src/life/lights/lands/harbour-full.test.ts`, `tools/free-graph.test.ts`: all pass. `perf:edit` not run (over budget on
lights/main already, Platform 24/25; nothing on the edit path changed but the cheaper door table).

### Traps
- A crowd's newcomer used to be placed before the bikes were synced; `settle` / `started` keep that order (the
  going-home test caught it).
- `reach.filled()` keeps its Map while nothing changed, so the people system compares by identity.
- Tools: `tools/people-count.mjs` (`--sites`, `--pan`, `--zoom`, `--shots`; its stack-taking wrap makes it no speed
  reading), `tools/profile-systems.mjs` (a saved profile by life system).

### Asks
- **Rules / director:** `households?()` added to `src/empire/lights-api.ts` and one line in `src/empire/lights/home/rules.ts`
  (next to `homeTowns`); `TownEmpire` picks it in `src/life/lights/empire.ts`.
- **Platform 26 / Work:** if the chains' carriers and the workers stay, their walkers should come from the households too.
- **Fighting:** the longship sleeps when far (`longship.show.ts`, one guard).
- **People owner (Free code, same results in Free):** `crowd.ts` (households, recount, retiring; the door table),
  `people.system.ts`, `mischief/response.ts` (the mending set kept per town).
- **World / Look / Render:** the shape steps (`partSteps`, `resolveShapeSteps`), `stepStructure`, three's VAO setup and the
  pools' whole sends are the frames over 50 ms left; judge on Derek's unloaded Mac.
