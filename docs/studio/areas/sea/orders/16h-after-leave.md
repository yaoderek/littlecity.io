# 16h after Leave, and the pills in their places            (fix card, by eye)
Model: Opus   Branch: studio/sea/16h-after-leave   From: lights/main at f31f9cec or later
Starts: now. Browser: yes, port 5343 (the only browser agent; Home 12c runs beside with no browser). About 80
turns: stop at 100, Result written.

## Why
Four small wrongs seen on the preview, each in front of the player: after Leave she comes to rest about 1.1
columns short of her berth, against the pier; the W/S keys' hint stays on the page after Leave; off a lighthouse
the relight pill ("Relight", the flame) stands over her mast, not over the light it relights; at her pier the
shipyard's price tags ("Gun · 250 gold" and the others) sit piled over her sail.

## What the player gets
Leave the helm and she glides onto her berth and lies there; the keys' hint goes with the helm; the relight pill
stands over the dead light; the price tags stand clear of her hull and sail, side by side, readable.

## Done when
Seen in the built game at 1440 × 900, every picture opened, in `.context/sea-16h/`. A commit after each line.
1. **Look first** (ten turns at most): `ready=duel-lost` (seed 7, lose, row home, Leave), `ready=beacon`,
   `ready=gun` at her pier. `before-*.png`, a line each in the Result.
2. **Her berth after Leave.** She lies within 0.5 columns of her berth after Leave from anywhere in her home
   water, never through the pier (Sea 19's solid). If the berth itself sits where she cannot lie, move the berth
   (Sea 03d's `homeBerth`) for new saves only, and say so. `berth-after-leave.png`, and a test of the rest.
3. **The keys' hint** leaves with the helm (find what puts it up; it goes when the helm is left, Esc or Leave).
   `hint-gone.png`.
4. **The relight pill** over the light it relights (`src/life/lights/sea/start.ts`, `relightB`, about line 759),
   held there as the view moves; the "Carry up" pill keeps its place. `relight-pill.png`.
5. **The price tags** at her pier stand clear of her hull and sail, in one row, none over another.
   `price-tags.png`.
6. Targeted tests (`src/life/lights/sea` with `solid-check.test.ts`, `src/empire/voyage`, `src/ui/lights`
   where you touched), typecheck, eslint on your files, the Free line `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`
   unchanged. Old saves load; worlds already made stay the same.

## Yours to touch
`src/life/lights/sea/**`, `src/ui/lights/shipyard.ts` and its css, `src/empire/voyage/**` only for a fix a
picture proves (named in the Result), the scenes in `src/app/ready/` you need.

## Read
`docs/studio/HOW-TO-WORK.md`. The Results of `12-she-moors-at-her-berth.md`, `16g-alongside-in-the-creek.md`
and Fighting's `05g-mended-after-a-lost-fight.md` (the 1.1 columns short).

## Not in this order
Fleet orders. The salvage boat's oars. The seed 7 give behind rock pillars.

## Result   (the builder fills this in, then stops)

### Look first
- `before-duel-lost.png`: after Leave she lies off the pier's end crossways, short of her berth; the mend and helm
  pills stand over her; the keys' line is still laid out in the page under the toolbar (faded, not gone).
- `before-beacon.png`: "Relight Firstlight · 400 gold" stands over her boat, not over the lighthouse tower.
- `before-gun.png`: the scene opens with her 26.6 columns out at sea (48.5, 122.5; berth 58.3, 97.8); no gun tag
  until she is at her pier, only the build bar's prices show.
