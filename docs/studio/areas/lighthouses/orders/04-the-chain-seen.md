# 04 the chain seen: names, prices, the two to choose between                      (core)
Model: Fable   Branch: studio/lighthouses/04-the-chain-seen   From: lights/main once 02, Sea 03 and Sea 04 have merged
Starts: after 02, and after Sea 03 and Sea 04 (it changes one pill and the map's marks, which they hold).
May run beside 03. Browser: yes (one short run).

## What the player gets
Every lighthouse has a name and a price she can read before she commits to it. From the fourth on she sees
two to steer for, the easier one under the beam and a harder, richer one under a thinner mark, on the
horizon and on the map. Far off in the last corner a taller dark tower stands: the Great one.

## Done when
Seen in the built game at 1440 × 900 in the prepared scene **`?empire=new&ready=chain`**
(`src/life/lights/lighthouses/chain.scene.ts`: seed 7, `from: 'voyage'`, numbers 1, 2 and 3 lit by being
written into the save it starts from (`relit`), not paid for, so the scene holds whatever the prices become;
3,000 gold; the player at the helm 14 columns west of number 4 and heading for it), with these pictures in
`.context/lighthouses-04/`:
- **`helm.png`: two to choose between.** Number 4 pencilled dead ahead above the mist with the beam
  resting on it (Sea 03's beam, unchanged); a second, thinner, paler beam from the same lit lighthouse
  resting on the far one (`farLighthouse()`), which also pencils in above the mist at any distance. The two
  cannot be mistaken for each other at a glance. Drawn in new `src/life/lights/lighthouses/far.show.ts`.
- **`off.png`: its name and its own price.** Lying off number 4 (within 6 columns) the pill reads
  "Relight Wreckers' Rock · 1,200 gold": the gold of the one she lies off (`lighthousePrice(id)`), not the
  next one's. Short of gold it reads "Relighting Wreckers' Rock takes 1,200 gold".
- **`map.png`: the chain on the map.** Each lighthouse seen or pointed out has a mark: lit warm, dead
  dark; the next one ringed with its gold beside it (1,200), the far one in a thinner ring with its gold
  (a fort shows crossed swords and no gold), the Great one a larger mark in the far corner once seen.
- **`great.png`: the Great one.** Sailed to within far sight of it (the scene may move the boat), it
  stands twice the height of a lesser one, dark, and is told from them at a glance.
- **Lines.** New `src/life/lights/lighthouses/chain.lines.ts` (`defineLines('chain', …)`, nine languages):
  the eleven names (Firstlight, The Dry Lamp, The Fallen Tower, Wreckers' Rock, The Mole Light, The Red
  Fort, The Iron Wall, The Anchorage, The Sealed Light, The Gate, The Great Lighthouse), the two pill
  lines above with `{name}` and `{gold}`. "A dead beacon" and the old pill lines go where they are replaced.
- A test beside the scene (`chain.scene.test.ts` or the scene tests' way) holds what the scene sets up:
  three lit, the next is number 4, the far one is not null. Targeted tests pass; free-build digest unchanged.

## Yours to touch
New files in `src/life/lights/lighthouses/` (`far.show.ts`, `chain.lines.ts`, `chain.scene.ts`, tests);
the relight pill and its too-poor line in `src/life/lights/sea/start.ts`; the lighthouse marks in
`src/ui/lights/finds.ts` and its css; the one place a beacon's height is chosen in
`src/life/lights/finds/finds.system.ts` (the Great one); the glossary rows for the eleven names
(`docs/empire/glossary.md`).

## Read
The brief's top (`docs/studio/areas/lighthouses.md`), `docs/studio/areas/sea/orders/03-the-sea-seen.md`
(its Result: where the shapes and the beam are drawn), `src/life/lights/sea/met/driftwood/driftwood.scene.ts`
(a scene found by name).

## Not in this order
Loading, carrying, the contested look, the gift shown (05). Any lighthouse's own folder (06). Sea's beam,
lamp and shapes themselves. The Great one waking.

## Director's notes (2026-12-13, after Sea 04 merged at `a9768cf7`)
- Sea 04 replaced the helm's pills with **one ring and one word** ("E Relight · 400 gold"): acts are
  files in `src/life/lights/sea/acts/` (read its README and `relight.act.ts`). The name and the price go
  in that word, not in a pill: "Relight Wreckers' Rock · 1,200 gold". `sea/start.ts` may no longer hold it.
- Each lighthouse now has stone steps and a ring bolt (`landingFor` in `src/life/lights/sea/landfall.ts`),
  and a pennant goes up where the rower lands, which today is the shore nearest her, not the steps. Make
  the rower land at the steps when there are steps (Sea's ask: `shoreFor` takes the landing), and have
  your scene lie her beside them. Add both files to "Yours to touch" for that one change.
- Prices are re-set: number 4 is 1,200; give the scene 1,500 gold, not 3,000.
- Port 5314. Worktree `/Users/yaoderek/conductor/workspaces/littlecity/prague/.context/wt-studio-lh4`.

- At the start (trunk `14a39691`): the acts folder now also holds `castaways.act.ts` and `gun.act.ts`;
  `acts.test.ts` keeps a hand-written list of the act files, so a new act adds its name there. Home 05 is at
  work in `src/ui/lights/` (the guide, the almanac) and Platform 06 in `src/app/lights-ready.ts`,
  `src/app/ready/**` and `src/world/big/**` (it moves the prepared scenes to a new landing): keep to
  `finds.ts` and its css in the first, and edit nothing in the second; write your scene the way
  `driftwood.scene.ts` is written today.

## Result   (the builder fills this in, then stops)

Pictures are in `.context/lighthouses-04/` (the built game, 1440 × 900): `helm.png`, `helm-look.png`, `off.png`,
`map.png`, `great.png`, `map-great.png`, and two trial pictures in `try/`.

### Done
- **The scene.** `?empire=new&ready=chain` (seed 7, from `voyage`): numbers 1, 2 and 3 written lit into the save,
  1,500 gold, she is at the helm 24 columns west of number 4 with her bow to it, and both beams are played.
  Two more for the pictures: `chain-off` (lying beside number 4's steps) and `chain-great` (46 columns off the
  Great one). Test: `chain.scene.test.ts` (three lit, the next is number 4, the far one is not null).
- **The lines.** `chain.lines.ts`, nine languages: the eleven names, `chain.relight` and `chain.takes` with
  `{name}` and `{gold}`. The glossary has rows for them in every language section.
- **The act's word** (`off.png`): lying off number 4 the one word reads "Relight Wreckers' Rock · 1,200 gold"
  (the page's own `sea.debug().act.word` says the same). Short of gold it is "Relighting Wreckers' Rock takes
  1,200 gold" (`chain.scene.test.ts`; not pictured).
- **The far beam** (`helm.png`, `helm-look.png` with the look dragged 9 degrees to port): number 4 dead ahead
  under Sea's own beam, unchanged, and from the same fire a second beam a third as wide, cream and not gold, with
  a soft pencil edge, resting on The Mole Light, whose dark tower stands above the mist while the beam rests
  there, at any distance. The wide warm wash and the pencilled thread are not mistaken for each other. Tests:
  `far.test.ts`.
- **The map** (`map.png`): lit lighthouses warm, dead ones dark; Wreckers' Rock in a firm pencil ring on a warm
  wash with a coin and 1,200; The Mole Light in a thinner ring with a coin and 1,500; a fort gets the thinner
  ring and crossed swords and no gold (test only, `chart.test.ts`: no fort is next or far on seed 7 yet).
  `map-great.png`: the Great Lighthouse, once seen, is a taller mark (48 against 30) with two galleries. Both
  beams are drawn on the map too while they rest.
- **The Great one** (`great.png`): twice the height of a lesser one in the world and half as broad again, dark,
  and as a far shape twice the height with a broad lower stage, a second gallery and a finial.
- **The rower at the steps.** `VoyageHost.landing(id)` gives the steps; `shoreFor` uses them when there are
  any, else the nearest shore as before. Test in `voyage.test.ts`.
- **Checks.** Typecheck clean, eslint clean on the changed paths, Free build line still
  `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`. Targeted tests: see the last line of this Result.

### Not done, or weaker than asked
- **The far tower hides beside lit Firstlight in `helm.png`.** From the only open water west of number 4 the
  far one (97 columns off) stands within one degree of Firstlight (60 columns off), so the thread seems to end
  at Firstlight's own tower and the small dark far tower is hard to pick out. The channel there is too narrow
  to move her sideways. From 52 columns off (`try/helm.png`, `try/helm-look.png`) the two stand apart, but
  Haverstock town fills the picture and number 4 is small, so the scene was left at 24. Somebody should look at
  this picture before the order is called seen.
- She lies 24 columns off number 4, not closer, because Sea's far shape thins away inside 22. At 24 the picture
  shows number 4's own tower in the world as much as a pencilled shape above the mist.
- Both beams are passing things, as Sea's is (swing 3.2 s, rest 7 s, fade 3 s). The scene plays them from
  home's fire for the picture; in play they set out when a lighthouse is relit and at no other time. Nothing
  keeps the two to choose between on the screen at the helm after the beams fade; the map does.
- The far tower fades in as Sea's do; it is not drawn on stroke by stroke.
- The rings, the gold and the larger Great mark are a layer of the page over the map's own marks
  (`finds.ts`), not part of the map's renderer. A ringed lighthouse's name is written by that layer, so the
  renderer's own name is blanked for it. A fort's ring would cross Nations' own name for the fort once it is
  explored. Not seen in a picture: a fort as next or far, and the Great one lit.
- The far beam is brighter than first written: added light alone did not show over pale land and water, so the
  core is laid on as paint (0.85) inside a pencil line. It is still a third the width and paler in colour.
- One line outside the listed pill in Sea's `start.ts`: `standing()` makes the Great one's far shape twice the
  height (`GREAT_TALL`). The Great one's lamp parts in `finds.system.ts` stretch with the tower.
- `npm run perf:edit` was not run (the far show draws every frame only at the helm while a beam or the Great one
  shows).
- `map.png` was taken one build before the far beam got its pencil edge; the marks are unchanged since.

### The names other areas call
- `src/life/lights/lighthouses/chain.ts`: `nameOf(n)`, `lighthouseName(empire, id)`, `chaseOf(empire, id)`
  (`'next' | 'far' | null`), `relightWord`, `relightTakes`, `GREAT`, `GREAT_TALL`, `GREAT_WIDE`.
- `far.show.ts`: `rehearseFar()`, `farDebug()`, `farStrength`, `FAR_BEAM`; the system is
  `lights.lighthouses.far`, its canvas `[data-ui="far-horizon"]`.
- `chart.ts`: `chainMarks(empire, marked)`, `CHART`, `ringSvg`, `greatSvg`, `SWORDS`.
- `chain.scene.ts`: `CHAIN_SCENE`, `chainAt(kit, to, off, from)`, `helmAndBeams(lc)`.
- Lines: `chain.name.1` to `chain.name.11`, `chain.relight`, `chain.takes`.
- `VoyageHost.landing?(id)`; `window.__lc.ui.lights.finds.debug().chain`; the layer `[data-ui="chain-marks"]`.

### Traps
- Lines need `addLines(lines.byLang)` in a unit test, or the key comes back.
- `nextLighthouse()` and `farLighthouse()` give `{ id, x, z }` with no `n`; `lighthousePrice(id)` gives
  `{ gold } | null`, not a number.
- The far show keeps its own copy of Sea's eased sight (90, doubled with Space) and knows nothing of fog.
- A horizon drops a thing that is not handed to it every frame.
- `finds.marks()` gives an empty name for a ringed lighthouse on purpose.
- In pictures `press:Escape` and `click:text=Leave` do not leave the helm; `js:(window.__lc.jobs.frame.leave(),1)` does.
- Seven scene tests started together on the shared Mac all time out at 60 s. Run scene test files with
  `--no-file-parallelism`.
- A pale beam drawn as added light is invisible over the pale town and water. Sea's own is faint there too.

### Asks
- **Sea:** share the eased sight and the fog on `SeaShow`, so the far show need not copy them.
- **Sea:** decide whether the two beams should rest for as long as she is at the helm with a next and a far one,
  not only for ten seconds after a relight. Today the choice is seen at the helm only then.
- **Sea:** own the Great one's height line in `standing()`, and have `standing()` include a fort's lighthouse.
- **Platform:** `SceneHandle.sea` to carry `rehearse`, so a scene need not cast for it.
- **Interface / the map's renderer:** draw the rings, the gold and the larger Great mark in `mapmarks.ts` itself,
  and let Nations know when its fort is ringed so the two names do not cross.
- **Director:** the old shared lines "A dead beacon", "Relight · {gold} gold" and "Relighting the beacon takes
  {gold} gold" are still the fallbacks for a world with no chain; say whether they may go.
- **Director:** look at `helm.png` against `try/helm.png` and say where the scene should lie her.

Targeted tests at the end: 22 files run together gave 152 passed and 7 timed out at 60 s (the first scene test
in each of seven scene files, all started at once); those seven files run one at a time passed, 43 of 43.

## Director's notes (2026-12-13, after the merge)
- Seen by me: `off.png` (the word with its name and price reads well), `map.png` (lit warm, the next in a
  firm ring with its price, the far one in a thin ring: clear at a glance), `great.png` (the Great one's
  shape above the mist: good). `helm.png` is busy and the far beam is lost against Firstlight: the scene
  stays where it is; the cure is when the beams show, not where she lies.
- Ruled: the two beams show for their thirteen seconds after a relight **and again each time she takes a
  helm** while there is a next one; never all the time. An Ask of Sea, with order 05.
- Ruled: the old shared lines ("A dead beacon", "Relight · {gold} gold", "Relighting the beacon takes {gold}
  gold") stay: they are what an old save with no chain reads.
- Found in `great.png`: at the helm with no gun fitted, a drifting hulk wears a ring and the word "No gun".
  A foe should wear nothing until she has a gun. Goes to Fighting after 02b returns.
- The Asks stand on the board: Sea (the eased sight and fog on `SeaShow`; the Great one's height in
  `standing()`, a fort's lighthouse in it), Platform (`SceneHandle.sea.rehearse`), the map's renderer
  (rings, gold and the Great mark in `mapmarks.ts` itself; a fort's name and ring not crossing).
