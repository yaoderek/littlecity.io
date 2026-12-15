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
