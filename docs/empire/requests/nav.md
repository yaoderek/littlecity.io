# Navigation (getting round an empire)

## Running note (for whoever picks this up)

Branch `empire/nav`, worktree `.context/wt-empire-nav`. Derek: moving round Empire was "absolutely horrible":
the single island's controls (left drag orbits, right drag pans, right click erases, the wheel sizes a held
piece), noclip from weird POVs, glitching.

Done so far (each its own commit):

- `src/render/camera.ts`: anchorPose (zoom or turn about a pixel, exact at any height, through the flat
  map's rise and turn), slidePose, liftPose (target slid along the line of sight: same picture, new pivot),
  glide (draws back on long trips), SEA_PITCH_MIN 24 over the sea. Tests in camera.test.ts.
- `src/ui/gestures.ts`: the 'map' scheme (sink.scheme()); tests at the end of gestures.test.ts.
- `src/ui/pointer.ts`: the wheel in the map scheme (12% a notch, Shift + scroll for size); a drag's lift is
  not heard by later canvas listeners (the chart's card opened at the end of every pan on the map).
- `src/render/api.ts` + `src/render/index.ts`: `view.nav` (shown, drawn, aim, move, size). Additive, only
  called from nav.ts.
- `src/ui/nav.ts` + `nav.css`: keys, glides, fling, the pivot lifted to the ground under the middle of the
  screen, compass, home button, island name. Wired in `src/ui/interface.ts` (sink, Escape, frame, hints).

Next: nav-check script (`tools/nav-check.mjs`), Free build pixel compare, touch on 390x844, timing tasks.

## Requests to other owners

- **Interface (pieces.ts)**: Raise's tray hint says "scroll for a wider brush"; in Empire the wheel zooms and
  the brush is Shift + scroll or [ ]. Not changed (the tray's words are yours).
