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

### Done
- **Look first** (bfafbf5f): the three before pictures, above.
- **Her berth after Leave** (51b56712): after Leave she goes round and in, the way she comes in alongside
  (`wayInTo`, `intoBerth` in `src/empire/voyage/alongside.ts`, the coming carries `moor`), never through the pier.
  The berth itself was not moved. Proved by `berth-after-leave.png` (she lies on her berth at the pier's side),
  so the fix is in `src/empire/voyage/` as the order allows. Test "after Leave she lies at her berth (Sea 16h)" in
  `voyage.test.ts`, seeds 3, 7 and 11, within 0.5 columns.
- **The keys' hint** (a8862130): hidden (visibility) once it has faded, by Esc or Leave; it no longer lies in the
  page under the toolbar. `hint-gone.png`, `hint-gone-helm.png` (and `keys*.png`, the hint up at the helm).
- **The relight pill** (5e96a619): stands at the lamp of the light it relights and stays there as the view moves;
  with that light off the screen it stands over her, as before, so it is never lost. "Carry up" keeps its place.
  `relight-pill.png`, `relight-pill-out.png` (zoomed out), `relight-pill-moved.png` (zoomed in).
- **The price tags** (106547b9, bc1ecfaf): the kit's and the load's tags at her pier stand in one row above her
  masthead, laid side by side in their crates' order and centred over them, none over another, none over her
  hull or sail; each stalk leans from its tag's middle down to its own crate (`--lean` in sea.css), so a tag
  still points at the crate it prices. `price-tags.png` (boat-oil): "Lamp oil · 60 gold", "Spyglass · 80 gold",
  "Grapnel · 80 gold" in one line at y 76, clear of the quest card; "Gun · 250 gold" stays left of her bow.

### Not done
- The gun's own tag (`acts/gun.show.ts`, its `PriceTag`, shared with Fighting's `duel.show.ts`) keeps its place;
  in `price-tags.png` it already stands clear of her and of the row, so it was left alone.

### Pictures
`.context/sea-16h/`: before-duel-lost, before-beacon, before-gun, berth-after-leave, keys, keys-helm,
keys-leave, keys-leave-helm, hint-gone, hint-gone-helm, relight-pill, relight-pill-out, relight-pill-moved,
price-tags. Scripts: shoot.mjs, relight.mjs, tags.mjs.

### Tests run
- `npx vitest run --project unit src/life/lights/sea src/empire/voyage`: 34 files, 314 tests passed (with solid-check.test.ts; run before the tagY removal, which only drops an unused function)
- `npx tsc --noEmit -p .`: clean. eslint on start.ts and the voyage files: clean.
- Free line `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`: unchanged.
- No save format touched; worlds already made are not regenerated (the berth is not moved).

### Traps
- start.ts's frame closure already has a later `const r`; a second one fails the vite build ("Identifier `r` has
  already been declared") and the preview keeps serving the old dist. Grep the build log for "error during".
- `ready=gun` opens with her at sea, so her pier's tags are shot on `ready=boat-oil`.
- The tag stalk's `--fly` is shared with the gun's PriceTag; the new lean is its own var (`--lean`) so the gun's
  tag is untouched.

### Asks
- None.

## After the merge (director, 2026-12-14)
Merged. The Free line unchanged, typecheck and eslint clean; voyage, sea, fighting and ships: 79 files, 506 passed.
Seen on the preview: `.context/director/d-boatoil.png` (the three price tags in one row, each stalk to its crate)
and `d-beacon.png` ("Relight Firstlight · 400 gold" over the lamp). The Gun tag's stalk ends on open water by her
bow: left as it is (a small card if Derek notices).
