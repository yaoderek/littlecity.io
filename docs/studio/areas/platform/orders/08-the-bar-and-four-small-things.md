# 08 the bar and four small things            (fix, by eye)
Model: Fable   Branch: studio/platform/08-the-bar-and-small-things   From: lights/main
Starts: when a browser is free and nobody is in the bar's files. Browser: yes. About 60 turns.

## What the player gets
An Empire's bar that shows gold and people and nothing else, with every price whole; a works scene that
opens on the works; and a guide that does not lose its place.

## What the director saw
- Every Empire picture with the bar: gold, people, and a smiling face with a number (87, 89). Derek ruled on
  2026-11-30 that the bar shows population only: no happiness score.
- `.context/director/l3-chains.png` in `wt-lights`: `ready=chains` on the new landing opens with half the
  screen grass and the bread chain at the lower edge.
- The bar's last price (the Light, 300) is clipped at 1440 × 900 once a fourth priced piece is offered.
- Platform 07's Ask: `main.ts` drops the guide's `job` when a scene opens, so the guide starts a step back.

## Done when
Seen in the built game at 1440 × 900 and 1024 × 700, pictures in `.context/platform-08/`:
- **No happiness number in an Empire.** The face and its number are gone from an Empire's bar, with the
  gap closed; nothing else reads it to the player in an Empire (the guide, the almanac, a town's card: look,
  and name what you found). Free build's bar is exactly as it is. `08-bar.png`, `08-free-bar.png`.
- **Every price whole.** With five priced pieces on offer the last price is whole at both sizes. `08-prices.png`.
- **`ready=chains` opens on the works.** Field, mill, bakery, stall and the orchard lane fill the middle of
  the screen on seeds 7, 1 and 12; no more than a quarter of the screen is empty grass. `08-chains-7/1/12.png`.
- **The guide keeps its `job`** when a prepared scene opens (a test), and the scenes that set a step open on it.
- **`ready=town` pays through `jobPaid`** like the game does (a test), in place of setting gold by hand.
- Targeted tests (`src/ui/lights`, `src/app/ready` for the scenes touched), typecheck and eslint on your
  files, the Free build line unchanged.

## Yours to touch
The Empire's part of the bar (say where the switch is), `src/app/ready/**` for `chains` and `town`, the four
lines of `main.ts` about the guide's `job`. Not `src/ui/lights/guide/**` or `almanac*` while Home 05c runs.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/platform.md` above its Log. Platform 06's and 07's Results.

## Not in this order
The stalls (a ship setting out, a scene opening, a hulk sinking): a later order. New scenes.

## Result   (the builder fills this in, then stops)

## Director's notes (2026-12-13, before the start)
- Home 05c has merged (the almanac is one sheet; `src/ui/lights/index.ts` gives it the fire's place). The
  guide and the almanac are still not yours: Home's orders are in them. If the happiness number is read
  to the player there, name the place in the Result and leave it.
- Seen since: on seed 12's `ready=fitout` the bar shows the face with 54; on seed 23 the face alone.
- Home 04's opening hides the gold count until the first sale: the bar's gap must close in both states.
- Home 04b and 05d have merged: a fresh `?empire=new` plays a 12 s storm with the bar hidden
  (`lc-hud-hidden`); take every picture from a prepared scene (`&ready=…`), which never plays it. The
  plot's chip now reads the piece's name and "+3 Blocks" (not yours).
- Sea 10 runs beside you in `src/life/lights/sea/**`; Fighting 09a in `src/empire/lights/fighting/**`.
