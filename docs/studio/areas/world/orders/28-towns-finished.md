# World 28: the towns finished

Asked: Marmora's crowd; the four things of World 26 nobody had tried, tried in the running game; the buffers at a port at phone size.

## Results

**The crowd.** `towns/ports/marmora/crowd.show.ts`: 200 people in bright clothes on the arena's ledges and rim while a challenge's ship is out, turned to her ship; arms up for 11 seconds at a win, then they go. At phone size 0.1 ms a frame, 60 frames a second; none with no fight or past 75 columns.

**Marmora's three fights**, sailed by a script with the real keys and mouse, one level of each upgrade, at rest by the moles between rounds until mended (the game does that by itself in ten seconds or so):

| Ship | First | Second | Third, 95 hits as it was | Third, 50 hits as it is |
|---|---|---|---|---|
| Frigate | 9 s, 12 of 12 left | 26 s, 12 of 12 | not tried; lost bare, and with two levels lost at 11 to go | won in 37 s, 4 of 12 left |
| Galleon | 6 s, 12 of 12 | 53 s, 5 of 12 | not tried; lost bare, and with two levels nearly won in 70 s | won in 46 s, 5 of 12 left |

One run each: the numbers are a guide. Without the rest between rounds the third is mostly lost. The galleon's third was begun with a whole hull, not after its second. The waters of the fight are smaller and further east, off the guns of the two towers near. A stray ball of hers on the town during a fight no longer wrongs it (`gamesOff`, neighbours/memory.ts). The sea serpent rose at Marmora's moles between rounds: it now begins nowhere within 56 columns of a town's middle.

**War drum.** Three cogs following: 3.62 s between shots without it, 2.88 s with it. **Signal fires.** Off Longwatch, five enemies 103 to 117 columns off, on the rim of the small chart and on the map; none without them. **Pilgrim's lantern.** A frigate: 500 gold shown without it; 250 shown and 250 taken with it. Nothing to mend in the three.

**The buffers** are not the ports'. Three runs each, after three collections:

| MB of buffers | after 4 s | after 13 s |
|---|---|---|
| Marmora | 264, 263, 261 | 262, 262, 262 |
| Drumhill | 216, 216, 217 | 219, 219, 219 |
| Sky village, no ports in the game | 207, 206, 206 | 211, 278, 278 |

Two things make a single reading swing. What is dropped but not yet collected: 50 to 140 MB in the first seconds. And the 64 MB (67 million bytes) empty block that `Rest` (src/core/rest.ts, Platform 33) takes to bring the browser to look, and gives back: it is the whole of the sky village's step from 211 to 278 (seen in its snapshot), and by its size of Marmora's lead too. The block's pages are never touched, so it costs a phone no memory. For Platform: count after three collections, and leave out blocks held by `Rest.taken`.
