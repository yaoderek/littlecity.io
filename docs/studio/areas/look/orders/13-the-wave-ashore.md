# Look 13: the wave that carries her ashore

The opening film, 24 to 31 s. One wave from the crest to the beach, never changed for another; the film is as long as it was.

## How it is made

- **`films/ink/breaker.ts`**: the wave's section at each age: peak, thrown, hollow, falling, broken, run out. Three sections stand along the crest (by
  the eye, at her, beyond her), each its own age, so the lip comes down along it and not all at once.
- **`opening/trailer/breaking.ts`**: when it is how old, how high, how far in; her place on it (she is hung on its own water, so her hull
  is always in it); and the bay: drawn off, wetted, the last thin sheet and its lace. The lip strikes at 26.5.
- **`films/ink/glsl.ts` WALL_SUM, `films/ink/water.ts` `heapAt`**: broken, the body itself heaves up in billows. The two are the same sum twice: what
  is laid on the water by the processor must know where the card puts it. Change both.
- **White water** is billows (large, soft, blue in their shadow, few lines), with small curls only on brows and edges. By the eye there are fewer and larger.
- **`trailer/landing.ts` `ground`**: the drawn beach asks the land itself what is sea, sand or neither.

## What was learned

- Many small drawn curls read as shells or feathers, however white. Mass first; a line only where a mass ends.
- Nothing loose may come between the eye and her, up to her mast's top (`clear` in `breaker`), and no water within her hull: it is cut out in her own shape.
- The storm's own sea went on under the bay, unseen, and hid its floor. It is not drawn once the morning has opened.
- An array spread for each of 3000 pieces and a megabyte thrown away a frame were two thirds of its cost.

## Seen and measured

- **The film** in one take with its sound: `tools/turn.sh gpu node tools/film/take.mjs --label final13 --dist <build> --sound <mix>`; `--from`/`--to` takes a part.
- **She** is seen all the way: of 175 moments from 22.8 to 31.5 s the wave's body touches the line to her at one (23.4, on the crest, one of two lines).
  Counted without loose foam, which is kept off that line by `clear`. The eye is never in the water.
- **The score** had its one great blow at 25.3, where the old wave fell; it falls at 26.5 now, after a held breath, and the storm's sounds with it
  (`tools/music/opening.py`, `storm.py`). Length and all else of the music are the same.
- **Speed** (built game, this Mac, in use by others too). 2560x1440: no late frame from 23.5 to 31 s, in the old film nor in this. A phone's page with the processor
  four times slower, 23.5 to 31 s: 3 late frames of 33 ms, the film before 25 in the same sitting (none in another). The first build of the wave had 54; it is why
  a phone draws less than half as many pieces, larger, and why nothing off the page is reckoned.
- **Start**: begins 2.7 s in against 2.6 (1440 lines), 6.8 against 7.3 (the slow phone), one run each: no difference to be told from chance.
- **Skipping** at 20, 24.6, 26.5, 28 and 32.5 s, and reduced motion: into the game each time, no frame over 40 ms.
