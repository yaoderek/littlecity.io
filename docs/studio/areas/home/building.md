# Building again (Home 43): where it stands

Order of 2026-12-29, after Derek's "the new building with road connect is HORRID": lag, building in conquered places, the road rule.
Live: the saving and the undo (v225), conquered places (v226), the road rule (v227). The last push is the lag of fields, rows, large
buildings and undo, and the pay that always shows.

## How it works now

- **Saving** (`src/app/shelf.worker.ts`, `src/world/big/save.ts`): the record is made a little each frame and written by a worker. A page
  left in the middle of a write stays 0.4 s so that its own last write gets in. The format, the key and the record before are as they were.
- **Customers** (`src/empire/lights/home/roads.ts`): a house within `NEAR` (5) squares of a shop is its customer; a road brings those
  further off. `paidTo`: each customer adds at least what it is worth, never less than the old rounded pay.
- **In the hand** (`works-ui.ts`, `roads-ui.ts`): one figure, by the same sum as the pay (`wouldEarn`). It lifts off the piece only once
  that piece is laid.
- **A click with a piece in hand** lays it or says why not. A thing on the town that opens a card must be marked `card: true` in its tap
  target, or it takes that click: a met town's was not, and nothing could be built within 8 squares of its middle.
- **An edit in a big town** (`src/resolve/districts.ts` `fewParts`): only the districts touched are looked at. Several floors at once, or
  an undo that puts something back, have those districts read again in the world's order, not the whole world divided anew.
- **A drawn row** (`src/ui/interface.ts` `flushRun`): the squares crossed are laid together, every third frame. Free lays one by one, as before.

## Measured

2560x1440, high, the built page alone on Derek's Mac, one run each. Frames over 33 ms while a piece is held, laid, drawn in a row and
taken back. The tool's own memory clean-ups between the parts (about 250 ms) are not counted.

| late-empire | before this push | after |
|---|---|---|
| Field | 9, longest 67 ms | 0 |
| Mint | 13, longest 100 ms | 1, 67 ms (before the last changes) |
| Path | 1, 50 ms | 0 |
| Dock | 1, 50 ms | not run again |
| Tree | 0 | not run again |
| Counting house | 1, 50 ms | not run again |
| Glassworks, windmill | not measured | 0 (before the last changes) |
| House, many taken back | 6 (66 pieces) | 1, 50 ms (36 pieces) |

Zoomed out over the big town (`--zoom 0.6`): House 1 (50 ms, before the last changes), Field 1 (67 ms). Path in road-town, a tree in
golden-town and a Dock in harbour-full: 0. Memory over 66 Houses laid and taken back: the page's own 367 to 389 MB, its whole process
1,210 to 932 MB.

## What is left, and why

- One frame of 50 to 67 ms now and then in the biggest town. A field laid on the home island has the roofs' and the ground's keys of
  that whole district made anew (`resolve/facts/content-keys.fact.ts`, 20 to 30 ms). It would have to be made square by square: Platform's.
- An undo beside a shore still draws its ground anew in one go (`syncLand`, 10 ms) on top of a full frame.
- Not measured: first-road, erasing with the right button, the runway, the great market and the brickworks, a slower machine than the M5.
- The first seven seconds of a late empire: the gold a minute climbs as the far towns are counted. Not touched.

## Tools

- `tools/slow-frames.mjs build:<scene>:<piece> --dist <build with --sourcemap> [--many 60] [--zoom 0.6]`: the numbers above.
- `tools/save-proof.mjs --old <build> --new <build> [--closes 12 --worst]`: that no town is lost. Run it before any change to saving.
- `src/resolve/districts-delta.test.ts` runs only with `LC_FULL=1`; `tools/check.sh` does not run it, the full gate does.
