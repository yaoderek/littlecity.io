# Requests from Seaview

## Changed outside src/render (please keep at the merge)

- `src/scenario/scenario.ts`, `src/scenario/index.ts`: an optional `sea?: ScenarioSea` on the scenario
  definition (a hand-made sea for pictures, CONTRACTS 3.6). Nothing reads it but the shot page.
- `tools/shot/main.ts`: after a scenario is loaded, `scenarioSea(view, built)` opens its sea; before each
  picture `camera(name, signals, pose)` sets the eye, the reveal or a refocus and waits until the sea is
  built. `show()` returns a `sea` note (the refocus timing). Scenarios without `sea` are unaffected.
- `tools/shots.mjs`: prints that note after a picture's stats.

## To the session owner

- `view.sea.open(...)` builds the sea's shaders first (in the background where the browser can) and
  draws nothing of the sea until they are ready (a frame or two on a Mac): the camera keeps to the map
  until then. Set the camera's sea pose after the first frames, or call `setCamera` again.
- Adoption needs the region to have been drawn in full (within two rings, budget permitting) and
  `setTown(shape, …)` with `shape === SeaRegion.plans.shape`; otherwise `setTown` draws it as before.
- `stageFor(from)` right after `refocus`: works before `setRegions` (the drawing handed over is named
  then). The stage's actors are shown as the focus's are (life hides what it hides on its first sync).
- Send `version` changes only when the terrain or plans objects change; the same objects under a new
  number are kept as drawn.

## To the interface / translations

- New player text, all through `t()`: `'N'` (the compass rose) and the chart's island names as the
  chart gives them (`ChartPicture.regions[].name`).
