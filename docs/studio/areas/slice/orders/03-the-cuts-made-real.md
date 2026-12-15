# Slice 03 The cuts made real      (core)
Model: Opus   Branch: studio/slice/03-cuts   From: lights/main (Slice 02 merged)
Browser: yes, one, port 5377. World 04 runs beside on 5375 and owns `src/life/lights/wonders/` and the chart.
About 130 turns, stop at 150.

## Why
`docs/studio/FIRST-PRINCIPLES.md` "Cut (gone, not hidden)" lists what goes. Much still shows: from her first
harbour today a "Take on 10 apples" tag and "A barrel washed in" are on screen. Derek: "everything is confusing".
A new player should meet only the eight lines of the plain loop.

## Delete (code, tags, scenes, guide entries, tests: gone, not hidden)
1. Take-on, give and the alongside-pier rules; the tide keepsakes ("A barrel washed in"); the storyteller, the
   lamplighter and the fire circle as mechanics (a fire may still burn as scenery).
2. The salvage boat, the tow and the heave-to remains Slice 02 left (`finds.system.ts`, `main.ts`, the voyage
   tow: see Slice 02's Asks in `02-one-blast.md`).
3. Squads, landing with E and the garrison; fit-outs (spyglass, grapnel).
4. Wishes, chains, the Flag and the almanac where anything is left after Slice 01b.
A scene (`ready=`) that only showed a cut thing goes; its old link opens the nearest kept scene. **Old saves must
load**: a save's cut fields are read and dropped, never thrown on (a test loads one old save of each kind you
touch). Keep: gold per second, the coin, the helm and mouse aim, the fleet, sinking and buying another, the mist
and relighting, raids, the blast, wreckage, the wonders' lights.

## Also
- The helm view in `blast.png` (`.context/slice-02/` of Slice 02, now removed; re-take it) shows a hard horizontal
  cut line across the sea and opens low. Mend it.
- The fleet's pathfinding has no limit (Slice 02's Asks): give it one, so an unreachable aim can't stall frames.

## Done when
Pictures at 1440 × 900 in `.context/slice-03/`, opened: `home.png` (her first harbour: nothing on screen but the
loop's own things), `helm.png` (no cut line), `town.png`. A list in Result of what was deleted, with line counts.
Targeted tests, every-scene on seeds 7 and 12 for every part touched, old-save loads, eslint, Free line
`78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` unchanged, nine languages (deleted strings deleted in all nine). A
commit after each item.

## Asks

## Result   (the builder fills this in, then stops)

Stopped at the turn limit. Items 1, 2 and 3 are deleted for real. Item 4 and the helm view are not done.

**Deleted, by commit**

- `27fb4b7b` Item 1 (99 files, +203 −5571). Deleted: take-on, give and the alongside-pier rules; the town wants; the tide's keepsakes; the storyteller, the lamplighter and the fire circle as mechanics. Also deleted: the visit and moment decks that only they used, with their tags, scenes, guide entries, tests and strings in all nine languages. Old saves' cut fields are read and dropped. Old `ready=` links for the cut scenes open the nearest kept scene.
- `a292f1e2` Item 2 (18 files, +58 −1357). Deleted: the salvage boat with its davit, road and heave-to; the Esc recall; the voyage's raise and tow. A wreck's bubble now takes her crates at once, as E does. A save's raised-hull flag is read and dropped.
- `e2d7537c` Item 3 (92 files, +300 −4671). Deleted: squads, the barracks' training, landing with E and the fort's garrison.
- `7b832b8f` Item 3, fit-outs (24 files, +115 −245). Deleted: the spyglass, the grapnel, the lookout and the glass you held Space for. Far sight is now one 90 for every craft. Salvage needs nothing aboard. The kit is oil only. An old save's glass and grapnel, on her kit or on a sunk hull, are read and dropped, with a test.
- `54206020` The fleet's way round (3 files, +51 −4). `wayRound` gives up after 60,000 looks (`ROUND_LOOKS`) and takes the nearest point it reached. A new test covers a closed ring and a wall. The duel test now follows item 1's cut hold.

In total about 11,850 lines are deleted and 730 added.

**Pictures** (1440×900, built game on port 5397; 5377 was held by a stale slice01c preview). I opened each one.

- `.context/slice-03/home.png` (`ready=harbour`). Her harbour, with nothing from items 1–3 on screen. Item 4 still shows: wish bubbles over the houses and the Flag in the tray.
- `.context/slice-03/town.png` (`ready=town`). Same as home: wish bubbles and the "Pick the Flag" hint (item 4) are still there.
- `.context/slice-03/helm.png` and `helm-turned.png` (`ready=open-sea`). These show the cut line still there (see below). They are the before pictures, not a fix.

**Tests**

- Targeted unit tests for every file touched pass. For the last two commits that was kit, finds, steps, scenes, acts, hulk, firstlight, duel, fleet, budget and keepoff-budget. Sim, content and i18n pass too.
- `tsc` is clean, and eslint is clean on the changed files.
- The Free digest printed `78d81893…` after each item.
- every-scene on seeds 7 and 12 was **not finished**. The runs queued behind other sessions and timed out at about 235 s with no summary. The same thing happened to `solid-check.test.ts`.

**Left over**

1. Item 4 is not started: wishes, chains, the Flag and the almanac. This includes `src/ui/lights/almanac.ts`, the `wish*`, `chain*` and `almanac` scenes, `flag-moment.ts`, the Flag in the tray, and the wish bubbles you can see in both pictures. It needs its own run.
2. The helm cut line is not fixed. What I found: in `ready=open-sea` (eye at y≈6.8, pitch −19°, fov 56) a hard horizontal line runs across the sea at about y=195 of 900. It stays at the same screen height after a 100° turn. So it sits at a fixed angle about 2.2° below level, about 100–180 columns from the eye: a distance ring, not something in the world. The likely causes are the sea-mode haze ramp `uHazeAt = (SEA_EYE_FAR·0.3, ·0.92)` (from about 480 columns, in `src/render/index.ts` ~2386) and the `LIGHT_MIST` far settling (`cpp`/`far_`) in `src/render/shaders/composite.ts` ~606–660. Test it by setting each one flat in turn. The "opens low" part did not show in my run: zoom 1 opened at pitch −19°.
3. The barracks building stays as scenery, and the sim keeps its long house.
4. `red-fort.show` keeps an unused `shape` field.
5. Some studio docs, and FIRST-PRINCIPLES' cut list, still name squads and the other cut things.
6. The neighbours bag keeps an old save's hold until it is read, and then drops it.
7. every-scene on seeds 7 and 12 and `solid-check` still need a run on a quiet machine, or in CI.

### Item 4 (Slice 03b, `studio/slice/03b-wishes-flag`)

The wishes, the chains, the Flag and the almanac are deleted for real. 105 files changed: 857 lines added, 4,680 removed.
- **Deleted:** `almanac.ts/.css/.lines`, `flag-moment.ts`, `flag.system.ts`, `flagview.ts`, `answer.ts`, `guide/chain.lines.ts`, `guide/offer.ts`, `guide/town-name.ts`, the `wish`, `first-mill` and `almanac` scenes, their tests, and `public/guide/flag.webp`.
- **Also removed:** their guide steps, their logbook to-dos, the Flag in the tray and in Empire's almanac entries, and their strings in all nine languages.
- **Kept:** the Free game's own almanac and its Flag piece.
- **Old saves:** they load and drop `wish`, `chain`, `flag` and `almanac` from the once list, along with `flagOffered`, an owned or bought Flag, and the Flag's price (`ideas.test.ts`).
- **Old links:** `flag`, `wish` and `wishes` open `town`; `first-mill` opens `first-block`; `almanac` opens `second-block` (`lights-ready.test.ts`).
- **Other changes:**
  - Chapter 2's goal is now 12 people and a stall earning (`of: 2`).
  - The Fallen Tower's gift is now a Monument.
  - The pride line asks for "a monument".
  - The guide and logbook point at the Logbook.
  - `red-fort.show` lost its unused `shape`.
  - FIRST-PRINCIPLES, STUDIO.md and `areas/home.md` say these things are gone.
- **Picture:** `.context/slice-03b/home.png`, taken in the built game (`?empire=new&ready=harbour&seed=7`, 1440x900, port 5381). It shows no wish bubble, no Flag in the tray and no almanac button; the page has no "wish" or "flag" text. The bubbles over the homes are the kept ripe bubbles.
- **Checks:**
  - `tsc` is clean, and eslint is clean on the changed files.
  - The Free digest is `78d81893…`.
  - Targeted tests pass: steps, todo, towns-todo, words, debug (both), debug-save, ideas, chapters, empire, ledger, goods, finished-goods, loaf, fallen-tower, town, second-block, lights-ready, guide, i18n and content.
  - `first-roof.test.ts` (multi-seed) timed out on a loaded machine and still needs a run; its only change is a removed almanac check.

**Asks**
1. `ready=town` and `ready=away` now open in chapter 3. Their people and earning stall already finish chapter 2, now that there is no Flag to raise. The tests now expect this. The away return pays 2,059 (the bound is now 2,200).
2. The Sawpit and Quarry recipes still need a Flag block. The Flag block kind is kept as towns' scenery, but a player can no longer place one, so these two yards cannot be built. They need a different marker in a follow-up.
3. Kept on purpose: the economic links (gold per second), the lighthouse chain (`CHAIN`), the ripe bubbles, and Nations' flag colours.
