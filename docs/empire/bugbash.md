# Empire bug bash (2026-12-09)

Every bug found by playing the build with real input (Playwright at 1440×900 at 1x, and 390×844 touch),
one line each: what, steps, cause, and the commit that fixed it, or why it is still open. Most serious
first within each pass. Pictures: `.context/empire-bugbash/` (not committed).

Note for the owners rebuilding the controls and camera, and the focus/tray: before the change of scope
two fixes went into files now yours: c981820e (`src/empire/session/index.ts` `follow()` waits while
`host.gliding()`; `Interface.gliding`; main.ts passes it) and 7881dde5 (`src/ui/empire/index.ts`: a piece
whose button is not on the tray is put down). Keep or replace them as your rebuild needs.

## Pass 1: the camera

- **Stuck unable to zoom on an island not yet yours.** Found the town, pan across a channel to a wild island, scroll: nothing zooms. Cause: a stock event there put a House in hand (the "crates opened" rule did not ask whether the island was yours), on no button, and a plain scroll set its run length. Fixed 7881dde5.
- **Escape lands on a different island.** Pan to the corner of the known sea, press Escape: the glide crosses a channel, the focus follows half way, and the view ends over a third island. Cause: the session followed the camera mid-glide. Fixed c981820e (the focus waits for the glide).
- **A screen of nothing but mist.** Pan as far as you can toward a corner of the known sea: the middle of the view sits on its outermost corner and the screen is all mist. Cause: the pan box was the known sea's outer edge. Fixed 6c5df062 (stops a third of a region inside).
- **The chart's card stays on the island view.** On the chart, drag to pan and let go over an island: its card opens; zoom back down: the card stays pinned over the town. Cause: any pointerup opened it, nothing closed it off the chart. Fixed 2211b45f.
- **Ships drawn whole over the mist, like ships in the sky.** Pan to the Fertile Plain (NW of home, seed 7), tilt to pitch 10: a galleon beyond the island's edge stands over the grey mist. Cause: past the focus region's edge the movers' edge cut is off in Empire and nothing hid them in the unknown sea (the fleet hides its own vessels; the town's harbour ships are not the fleet's). Fixed ba287caa (not yet seen in a picture: needs a harbour ship crossing into the mist).
- **(controls, open, for the camera owner) Shift+drag with House held turned the camera instead of laying a run.** `?empire=new&seed=11`, found, pick House, hold Shift, press on grass at cell (14,34), drag toward (40,34): the view tilted to straight down (pitch 85), nothing placed.
- **(controls, open) In the chart a left drag does not turn and a right drag pans; the view cannot be turned there at all** (yaw stays 45). Probably intended (north-up map), listed for the rebuild.
- **The red ring on the chart is cut straight on its west side.** Zoom out to the chart; the ring round your island has a vertical flat. Cause: the wobble was noise of the angle, which jumps at ±180°. Fixed 52de3fc6.

## Pass 3: building

- **Undo took down the Flag that founded the town and gave it back.** Plant the Flag, press ⌘Z: the Flag is gone, home stays founded with its gift, and the Flag is back in stock to plant on another island. Cause: undo is not gated, and Erase's "last Flag stays" rule never saw it. Fixed 2abd2782 (settling clears the undo history, as a raid does).
- **A square or run with none left does nothing on click.** Hold House, scroll the square up to 4, place it (it runs out at 15 of 16, correct), then click elsewhere: no shake, no price tag. Cause: placeRun never showed a refusal when the gate refused the whole run. Fixed 6577fd1d.
- Checked, fine: Dock refused in channel columns (0–2, 45–47) with "Too deep to build here"; undo after changing island does nothing (history starts over per island).
