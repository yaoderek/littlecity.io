# Slice 01 Sail to a wonder and light it: the plain journey      (core)
Model: Opus   Branch: studio/slice/01-sail-and-light   From: lights/main (World 01, 02 merged)
Browser: yes, one, port 5377. World 03 runs beside on 5375 and owns `src/world/big/wonders.ts` and new wonders in
`src/life/lights/wonders/`. About 130 turns, stop at 150.

## Why
Read `docs/studio/STUDIO.md` section 0 and `docs/studio/FIRST-PRINCIPLES.md` first. Derek: "If I just press E and the
lighthouse turns on, that's good enough for me. As long as the gameplay makes sense and it works." And the wish
bubbles: "why is it a pink thought bubble ... a picture of a fish on it. I click it, it does nothing." The world is
built first (World 01, 02); this makes the journey to it plain.

## Build, in this order (stop where the turns run out; say what is left)
1. **E lights a lighthouse.** At any unlit lighthouse a tag "Light it · N gold" (E, Platform 13's `actTag`). E with
   the gold: it lights at once (the existing lighting moment, the mist clears round it). Without: a passing line
   "Need N gold". A guarded one cannot be lit while its guards stand (the existing rule). Delete, code and lines and
   scenes: casks, Carry up, the block price, the oil, the Dry Lamp, the carrier who carries the cask up. Old ready
   links of those open on the plain version. Old saves load (a half-carried price is simply unlit).
2. **The wonders' lights start dark** and are lit the same way (World 01 made them count as lit). Their prices grow
   outward on the chart.
3. **No wish bubbles.** The thought bubble over a home with a good's picture goes: bubble, tap, and its lines in the
   logbook and guide. What it gated is ungated. Then every icon over anything in the first ten minutes either does
   something visible on a click or goes. List what is kept and what a click does, under Result.
4. **The camera near a wonder**: at the helm within reach of a wonder, the view pulls back and up so the whole of
   it shows (World 01's `tree-helm.png` showed only the trunk), and eases back when she sails off. No snapping
   (Derek hates the view snapping).
5. **Far wonders over the mist**: from home and from the open sea, the wonders' silhouettes stand clear above the
   mist (World 02: "far wonders show through it only at their tall tops"). They are why she sails. Keep the warm
   mist's look (`STUDIO.md`, the Sky aesthetic); only let the tall shapes through.
6. **The old Great Lighthouse** and the generated far islands in the 256 corner: the Great Lighthouse moves to its
   chart slot (448, 448); `CHAIN.map` in `tuning.ts` follows the chart.

## Not yours
The wonders' builds (World 03's). Free line `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` unchanged. Lines in nine
languages for anything said.

## Done when
Pictures at 1440 × 900 in `.context/slice-01/`, every one opened: `light-e.png` (the tag at a lighthouse),
`lit.png` (just lit), `home-far.png` (from home, wonders over the mist), `tree-helm.png` (the camera pulled back,
the whole tree), `town.png` (the first town, no wish bubbles). A scene `ready=light-it` (her ship at an unlit
lighthouse with the gold). Targeted tests, eslint on your files, every-scene by seed (7, 1, 12, 23) for the scenes
you touch. A commit after each line.

## Asks

- **The Great Lighthouse's chart slot (448, 448) is open sea.** Moving it there (item 6) needs land made at the
  slot first, which is world-making (`src/world/big/**`, World 03's ground). Who makes that land: World 03, or a
  world order of its own? Until then the Great stays where `placeLighthouses` puts it.
- **At the helm off number 2 (`ready=light-it`) the warm mist covers the lighthouse and her boat.** The tag
  "Light it · 600 gold (E)" reads, but the tower it names is hidden until it is lit (`light-e.png`). The same
  mist-over-the-boat look shows in `ready=chain` (a sea scene I did not change in that way), so it is the mist
  round a seen but unlit place, not the price. The Look or World owner should decide whether a seen lighthouse
  stands clear of the mist before it is lit; it fits item 5 (silhouettes above the mist).
- After E at the helm the game leaves the helm for the lit lighthouse's catch view. For about a second the sea's
  "W/S sail · A/D steer" hint sits over the build bar (`lit.png`, bottom). It is the sea shell's hand-over and
  clears on its own; worth a look by whoever owns the shell's hint.

## Result   (the builder fills this in, then stops)

**Done: item 1** (commit 6bab5224). E at a lighthouse with the gold lights it at once: "Light it · N gold" (E),
"Need N gold" when short; the gold is taken whole at the press, the lamp catches (1.6 s) and the gift comes home.
Deleted: the casks, Carry up (`carry-up.act.ts`, `carry.ts`), the block price, the oil cargo (`CHAIN.carried`,
`CARGO`), the Dry Lamp folder, the pier load tags and the rower's errand (dinghy and carrier in `boat.system.ts`).
The `given:` handles went from mole, sealed-light, wreckers-rock and red-fort. Old ready links `dry-lamp`, `price`
and `price-blocks` open the new `light-it` scene. Old saves with `chain.given` or `chain.aboard` read as
`{ begun }` and load unlit; their gold is whole (`price.test.ts`, `fallen-tower.test.ts`). The scene is
`?empire=new&ready=light-it`: her boat at the helm off number 2 with 2,000 gold (`light-it.test.ts`). The Fallen
Tower is plain gold now; only its gift line is left in `fallen-tower.lines.ts`.

**Not done (left for a fresh order):**
- Item 2: wonders' lights dark and lit the same way, prices by distance. Planned as wonder beacon finds
  (`wonder-<id>` at `plan.wonders[].light`) with their own reach, kept out of `lighthouseNext` and drawn
  without a beacon tower. It touches `src/world/big/**`, so it needs the no-throw and opening tests.
- Item 3: no wish bubbles, and the icon list for the first ten minutes. Not started, so there is no list yet.
- Item 4: the camera pulling back near a wonder.
- Item 5: far silhouettes above the mist.
- Item 6: the Great at (448, 448), the far islands in the 256 corner, and `CHAIN.map`. See Asks: the slot has no land.

**Pictures** (1440 × 900, built game via `vite build` and `vite preview` on 5377, script `.context/slice-01/shoot.mjs`):
- `.context/slice-01/light-e.png`: at the helm off number 2, the tag "Light it · 600 gold (E)". The mist hides
  the tower and her boat (see Asks). The tag is plain and reads well.
- `.context/slice-01/lit.png`: about 3.5 s after E. Number 2 is lit (flame and beam), the gold is 1,401 from 2,000,
  "From its store: 12 blocks" is shown, and the found card names the Fallen Tower.
- `home-far.png`, `tree-helm.png` and `town.png` were not taken: their items (3 to 6) are not built.

**Tests run** (all through `tools/turn.sh heavy`, all pass):
- typecheck (`tsc --noEmit`) and eslint `--max-warnings 0` on every changed file
- vitest: lighthouses folders (light-it, firstlight, fallen-tower, gift, chain, chain.scene, price), mole,
  red-fort (4 files), sealed-light (2), wreckers-rock, `src/empire/lights/lighthouses/price.test.ts`, voyage,
  duel, acts, neighbours, i18n content
- every-scene: seed 7, all six parts. Seeds 1, 12 and 23: parts 1 and 4 (the parts with `light-it`,
  `fallen-tower`, `mole`, `sealed-light`, `red-fort`, `chain-great` and `duel`). Their other four parts were not
  run for lack of turns.
- Free digest unchanged: `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.
- No world-making file was changed (`world/big/lighthouses.ts` only gained the type name `'wonder'`, which is not used yet).

**Kept, on purpose:**
- the `Paid` type, `footLay` and `LighthouseSeen.given/owed`. `footLay` still draws casks and courses for
  what was given, but given is always empty now, so nothing is drawn.
- number 2's chart name "The Dry Lamp" (`chain.name-2`): it is only the place's name.
- the `'moving'` block and the "Let her lie still first" line in `sea/start.ts`
- the rower's state fields in `boat.system.ts` (always null now)
- a bare beacon with no chain number keeps "Relight · N gold"

**Traps:**
- `t()` formats numbers itself: pass raw numbers.
- zsh does not split `$FILES`: feed eslint and vitest a file list through `xargs`.
- every-scene: three files at a time take about 190 s. A glob of six goes past the four-minute limit.
- The voyage's `lit` event fires after CATCH (1.6 s), but the gold is gone at the press.
