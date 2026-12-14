# 08c the storyteller: a lantern out of the dark, a building told                (card)
Model: Opus   Branch: studio/home/08c-the-storyteller   From: lights/main at the 08e merge or later
Starts: when a browser slot is free. Browser: yes, port 5351. About 70 turns: stop at 90, Result written.

## Why
Home 08 made the visits slot and the tide; its Result left the storyteller as a card. Derek wants a town that
is visibly alive, and a reason to look for the next building that is told by somebody, not a list.

## What the player gets
When the town has found five buildings and one more is on offer but unfound, at dusk a figure with a lantern on
a staff comes along the shore out of the dark. People leave their doors for the fire. Tap him: he tells of one
unfound building; its drawing is pinned with a ribbon on the almanac's left page and its plot is pencilled on
the ground. He sits the night at the fire and walks off up the shore at dawn. It happens again at each five more.

## Done when
Seen at 1440 × 900, every picture opened, in `.context/home-08c/`. A commit after each line.
1. **The visitor** in `src/life/lights/home/visits/storyteller/`, the slot's five files (read the slot's README
   and `_template/`, and how `visits/tide/` did it). Called by a fact: five found with one more offered and
   unfound, then each five more; never twice for the same count. He comes at dusk along the shore, off hulls and
   piers (use `voyage.hulls()` and the pier's spot to keep clear), seen for 8 seconds or more. His words on a
   paper tag, through `t()` or `storyteller.lines.ts` in all nine languages.
2. **The telling.** One tap on him: one unfound building, chosen by the almanac's own next-offered order, gets
   a ribbon on its drawing on the almanac's left page, and its plot is pencilled on the ground where the
   almanac would place it. The save holds only the ribbons (old saves read none). No price, no gold.
3. **The night.** He joins the fire circle through `visitorsOf(stage).come('storyteller', 'fire')`, sits the
   night and walks off up the shore at dawn. If nobody taps him he still leaves at dawn and comes back the
   next dusk until told.
4. **Scenes and pictures.** `ready=storyteller` opens at dusk with him coming along the shore. Pictures:
   `08-lantern-coming.png`, `08-telling.png` (the town gathered), `08-ribbon.png` (the almanac page).
5. Targeted tests (the storyteller folder, `src/life/lights/home/visits`, `src/empire/lights/home`), every-scene
   for your scene by seed, typecheck, eslint on your files, the Free line
   `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` unchanged.

## Yours to touch
`src/life/lights/home/visits/storyteller/`, a ribbon field in the save (one, optional), the almanac's left page
to draw a ribbon, the pencilled plot through whatever the almanac already uses to pencil.

## Not in this order
The lamplighter and the windows (08e). The bell's ringing picture.

## Result   (the builder fills this in, then stops)
