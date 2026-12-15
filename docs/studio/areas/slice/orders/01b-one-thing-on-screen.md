# Slice 01b One thing on screen: no wish bubbles, no clutter, the camera on wonders, wonders over the mist   (core)
Model: Opus   Branch: studio/slice/01b-one-thing   From: lights/main (Slice 01 merged)
Browser: yes, one, port 5377. World 03 runs beside on 5375 and owns `src/world/big/` and `src/life/lights/wonders/`.
About 130 turns, stop at 150.

## Why
Read `docs/studio/STUDIO.md` section 0, `docs/studio/FIRST-PRINCIPLES.md`, and Slice 01's order and Result
(`01-sail-to-a-wonder-and-light-it.md`: items 2 to 5 are yours). Its `lit.png` shows the problem: lighting a lamp, the
screen also holds a chapter card, a "Found!" card, a goal card, "Drawing your town" over a pencil sketch, "From its
store" and the keys' line over the build bar. Derek: "everything is confusing nothing makes sense".

## Build, in this order
1. **No wish bubbles** (Slice 01 item 3, as written there).
2. **One thing on screen.** At any moment at most one card or line asks for attention; the rest wait or go. The
   chapter cards go (the logbook keeps the goal). "Found!" and the goal card don't stack with anything. The keys'
   line never lies over the build bar. Nothing pencil-drawn appears unless she asked for it. Make `lit.png` again:
   the lit lamp and one line.
3. **The camera near a wonder** (Slice 01 item 4).
4. **Wonders over the mist** (Slice 01 item 5), and the seen-but-unlit place lost in mist (Slice 01's Asks: the
   lighthouse named by the tag must be visible).
5. **The wonders' lights start dark**, lit with E for gold, priced growing outward (Slice 01 item 2; its plan is in
   its Result).

## Done when
Pictures at 1440 × 900 in `.context/slice-01b/`, every one opened: `town.png` (the first town, no bubbles, no
stacked cards), `lit.png`, `light-e.png` (the lighthouse visible beside its tag), `tree-helm.png` (the whole tree),
`home-far.png` (wonders over the mist from home). Under Result: every icon or card still shown in the first ten
minutes and what a click on it does. Targeted tests, eslint on your files, every-scene by seed (7, 1, 12, 23) for the
scenes you touch, Free line unchanged, nine languages for anything said. A commit after each line.

## Asks

## Result   (the builder fills this in, then stops)
