# Navigation (getting round an empire)

## Running note (for whoever picks this up)

Branch `empire/nav`, worktree `.context/wt-empire-nav`. Derek said moving round Empire was "absolutely
horrible". The single island's controls were still in charge: left drag orbits, right drag pans, a right
click erases, and the wheel sizes a held piece. He also saw noclip from weird POVs, and glitching.

**State: built, checked, committed. Nothing pushed.** `tools/turn.sh gpu node tools/nav-check.mjs` passes
42 of 42 checks.

- `src/render/camera.ts` (tests in camera.test.ts):
  - anchorPose: a zoom or turn about a pixel, exact at any height, also while the flat map rises and turns.
  - slidePose.
  - liftPose: slides the target along the line of sight. The picture stays the same and the pivot moves.
  - glide: draws back on long trips.
  - `SEA_PITCH_MIN` 24 over the sea.
  - `__lcClipWide`: a knob for the clip check only.
- `src/ui/gestures.ts`: the 'map' scheme (`sink.scheme()`), plus `twist`, `fling` and `rightClick`. Tests
  are at the end of gestures.test.ts.
- `src/ui/pointer.ts`, map scheme only:
  - The wheel zooms 12% a notch. Shift + scroll sets the size and never zooms.
  - A press that became a drag is not heard by later canvas listeners. Before this, the chart's card opened
    at the end of every pan on the map.
- `src/render/api.ts` + `src/render/index.ts`: `view.nav` (shown, drawn, aim, move, size). The change is
  additive, and only nav.ts calls it.
- `src/ui/nav.ts` + `nav.css`:
  - Keys, glides and fling.
  - The pivot lifted to the ground under the middle of the screen.
  - The compass and the home button, under the left corner buttons.
  - The island's name, for 2 s whenever it changes.
- Wired in `src/ui/interface.ts`:
  - The sink.
  - Escape.
  - frame().
  - The key hints (H home, M map).
  - Empire's length hint and stepper title.
  - The one-time hint on a right click.
  - Clicks on the flat map no longer reach the hidden town.
- 11 new lines, in all nine languages.

Checked:
- Free build's gesture, camera and interface tests pass, as do the e2e tests interface, held-length,
  length-hint, hand, empire and empire-save.
- 27 Free build scenario pictures (hello-town, grown-town-1, tall) are byte-identical to the base commit
  e010584c.

### What the clipping was

- **The planes never cut anything.** The orbit camera's clip planes (seaClipReach) enclose everything at
  every legal pose. To test this, each pose was drawn twice in a browser, with the planes as they are and
  2.5 times wider, and the two pictures compared. The poses: pitch 10 to 85, zoom 0.25 to 14, 55-storey
  towers, and targets over other regions. That comes to 165 poses, and none showed a cut.
- **What read as noclip was the point of view.**
  - At pitch 10 the view grazes the ground: a hill or tower in front stands across everything behind it, and
    cliffs face you edge-on.
  - The view turned about a point at sea level, often deep under a hill. Whatever was in the middle of the
    screen swung sideways as you turned, so the camera seemed to swing through the hill. Before and after
    pictures: `.context/empire-nav/pivot-old.jpg` and `pivot-new.jpg`.
- **Fixed:** the pivot is now the ground under the middle of the screen, and the pitch never goes below 24
  over the sea.
- The chase and helm cameras belong to fly mode and the voyage, not to this work.

## Requests to other owners

- **Interface (pieces.ts):** Raise's tray hint says "scroll for a wider brush". In Empire the wheel zooms, and
  the brush is Shift + scroll or [ ]. Not changed here: the tray's words are yours.
- **Voyage (src/ui/empire/sea):** your chart card opens on the clicks of a double-click on the map, so after
  the glide down "Sail there" is left over the island. Could the card ignore the second click of a
  double-click, or close once the map is gone? Drags no longer reach it (pointer.ts stops them).
- **Seaview (src/render/sea):** two renders in one frame (the same time) draw the player's ship and some
  floating things only in the first. It is not seen in play, where there is one render a frame. It does
  suggest the fleet's visibility depends on time having passed since the last frame.
- **Seaview:** the camera's box is the rectangle round the inked regions, so the view can pan over mist
  inside it. H, Esc and M always bring the player back.
