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
