# Platform 43: smoother before launch

## The result (2026-12-30)

Two pieces. **No frame-rate gain is proven**: the Mac was too busy (load 25 to 100, up to 17 GB of swap) for the before/after timings to mean anything, and the order was closed there. What is measured is the work itself.

| | Before | After |
|---|---|---|
| Garbage that lasts, sky view (MB a second; it is what forces the long memory pauses) | 9.9 | 6.1 |
| Life's catching up with new land, share of the page's time in the sky view | 11.7 % | 8.9 % |
| Of that, going through all things with a behaviour | 4.7 % | 3.1 % |
| Cutting the Great Lighthouse into stones, longest first step, best of the runs (Node) | 25 ms | split in many (no step in that place over 6 ms) |

One run each. The numbers of the first three rows were taken before the last three changes of piece 1 (hidden things, the pools' order, far foes): those were not measured alone.

Timings of the sky view, unprofiled, by turns, in frames over 30 ms: 784 before and 831 after with the Mac at its busiest; then 455 before and 80 after as it calmed. They say how busy the Mac was, not what the change does.

## What was slow (2560x1440, High, the unchanged game, a quiet Mac, profiler on)

| Moment | Frames over 30 ms | Worst | Page's work: median, 95th, 99th |
|---|---|---|---|
| Sky view | 82 of 2842; 216 of 2694; 64 of 2815 | 267 | 10 to 12, 19 to 24, 27 to 40 |
| Biplane at plane-fortress | 71 of 1975 | 100 | 9.0, 18.9, 30.5 |
| Missile at the Great Lighthouse | 156 of 1276 | 150 | 15.0, 28.1, 45.4 |
| Biggest town (pan, zoom, house, field, blast) | 106 of 2235 | 300 | 10.5, 20.8, 31.5 |

The longest frames in every one were the browser clearing memory, 83 to 194 ms. In the sky view about half of the garbage that lasts came from life catching up as a district came near or went: 88 times in 35 seconds, the people's part alone about 23 ms each.

## What was mended

1. **New land coming into view.** Haunts, posts, bikes, boats, lamps, garrisons and things with a behaviour are read of a district once and kept (`propsOf`, `actorsOf`, `socketsOf` in `resolve/parts.ts`), not of the whole world each time. In Empire a haunt that is as it was stays the same object. Things not drawn because they are hidden wait aside until shown (big maps only). A pool keeps its order as things come and go. With nobody at a helm, foes far from her fleet are not made only to be passed by.
2. **The lighthouse's stones** are cut in smaller steps while the missile flies in. The stones are the same to the last corner (hash compared).

## Looked into, and not a cause

- Finishing a whole hand-over of a district in one frame (`leaveFollowing`): never happened in the run watched.
- The 110 ms seen once in `fall/cut.ts` was in a function of three lines: more likely the Mac than the game. The coarse steps beside it were real.

## Open

- A house in the biggest town: 236 ms once in `contentKeys` on the page's thread, not seen in the other run.
- The missile's blow at a wonder: 41 ms once in `looseAfter`; the rules looking the world over after it, 47 ms once.
- Garbage still lasting: things new to the view (`dressMore`), the thumbnails' `take`, the town handed over from the worker.
- The wide sky view was looked at before and after at full size (2560x1440) and is the same; no town close up was compared.
- Not measured: the walled city, plane-blimp, missile-flight, sea and town still or moving, 1440x900 at 2x.
- To settle it: `tools/turn.sh alone node tools/slow-frames.mjs sky --brief --bare --dist <build>`, before and after by turns, on a Mac with nothing else running.
