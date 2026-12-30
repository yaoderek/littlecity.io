# Platform 42: the walled city's memory

## The result (2026-12-29)

MB of the page's own memory (objects and buffers) after three collections, less `Rest`'s empty block; desktop High, 1440x900, one run each. The town worker's memory is not in it and was not measured.

| Scene | Before | After |
|---|---|---|
| last-inside | 777 at 30 s | 592 at 30 s, 581 at 45 s (before the last small saving) |
| last-stand | 882 at 40 s, 847 at 60 s | 702, 714, 689 at 30, 45, 60 s |
| last-light (every light lit) | 1,794 at 5 s, highest 1,898, 1,591 at 40 s | 536 at 5 s, highest 713, 690 at 40 s |
| last-inside, phone size | 631 at 30 s | 533 at 30 s (first commit alone) |

Frames are as they were, within the spread (two runs each, desktop and phone size). What is left in last-stand is mostly code and small objects.

## What was mended

- **The town's things** are held once, on the card. The page kept a packed copy of each for a lost context; now they are made again instead (`render/card-pool.ts`).
- Long-fallen ruins, districts' water masks, and shapes held many times over are let go or shared.
- **The climb with every light lit** was a bug, not a need. A region's key (`resolve/facts/content-keys.fact.ts`) answered 0 past the edge of the district's box, so a structure whose reach went over it had one key whatever was done to it.
  A damaged wonder kept the hash of an earlier hit, the worker's true hash was another, and the page took that for a fault: it closed the worker and worked every town out itself, holding the tables of 106. Free's box is its whole map, so it never passes an edge.
- `empire_worker_given_up` {why} tells PostHog when a player's worker is given up, once a session. Nothing did before.

## Tried and taken out

Letting two districts' tables go for each one the page dresses, for browsers without a worker: 2,262 MB at the highest before, 2,327 after. No gain. Why not was not looked into; such a browser still climbs.

## Open

The phone-size hitch in last-stand's first 14 s: 83 and 167 ms before, 100 and 217 after (too few runs to call a difference). Its cause is not known. The 417 ms seen once has not come again.
