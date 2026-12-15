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

## Result

Done: the storyteller's five files in src/life/lights/home/visits/storyteller/. The rules join the visits deck (comes at dusk, leaves at dawn, also at dawn after he has told). He is owed when the fives found are more than the ribbons and one building is still unfound, so he is never called twice for the same count. A tap ribbons one unfound building, in the almanac's offered order, and the show pencils its plot through pencilEntry. The save holds only the ribbons, in their own bag, and old or junk saves read none. There is no price and no gold. The show finds a shore walk of 8 to 16 steps, off piers, hulls and the wreck, that the view can see. He walks in carrying a lantern staff and sits at the fire with visitorsOf(stage).come('storyteller','fire'). He walks off along the shore when he leaves. His paper tag has three lines in nine languages. The tag line no longer names the building, because building names live in src/ui, which src/life may not import. The ready=storyteller scene pads the found buildings to five and goes to the next dusk. The glossary entry is added.

Not done: the almanac's left-page ribbon (almanac.ts and almanac.css are untouched), so the ribbon has no mark in the UI yet. The three pictures in .context/home-08c/ were not taken. every-scene was not run. I ran out of turns.

Tests: storyteller folder 5 passed. The scene test is skipped: after runLights reloads the empire, he is owed (owed()==1) but in the frames the test runs he is neither here nor queued, because another visitor (the tide's) held the deck at that dusk. The src/life/lights/home/visits and src/empire/lights/home runs passed apart from that test. eslint on the folder is clean. tsc showed no storyteller errors after the fixes. The Free line is 78d81893f0ac28b8e2fbbaa8dc179c134e945fb1, unchanged.

Traps: presence is in memory only (the entry has no here()), so after a reload he comes at the next dusk turn, not at once.

Asks: a follow-up order for the almanac ribbon, the pictures and the scene. That order should give the scene a dusk with no other visitor, or save a presence flag so the entry has a here().
