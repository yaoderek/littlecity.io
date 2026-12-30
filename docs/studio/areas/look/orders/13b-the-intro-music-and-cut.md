# Look 13, second order: the intro's music written again, and the film cut to it

28.4 s, before 36.3. The music came first, in bars; the film is laid on them.

## The music (`tools/music/opening.py`, `plan` prints its bars)

One piece, 3/4, a quarter at 140, a bar 1.286 s, from the first bar to the last. Nothing in it is hung on the picture.

| bars | seconds | what |
|---|---|---|
| -3 to 0 | 0 to 5.3 | the night: a lone violin begins the tune; it is left open as the lamp goes out |
| 1 to 8 | 5.3 to 15.6 | C minor: the horns have the whole tune, low, over long strings; ends on the dominant |
| 9 to 12 | 15.6 to 20.7 | thrown: not home but up, Ab, Bb, C minor, G; violins over horns |
| 13 to 16 | 20.7 to 25.9 | the one arrival, C major, everyone; already quiet at the title (15) |
| 17 to 18 | 25.9 to 28.4 | home: the violin has the note it did not reach in the night |

They meet on purpose four times: the lamp out, thrown, the wave breaking into the dawn, the title (`check` says whether they still do).
What strikes is the storm's own sound (`storm.py`), about 5 dB lower than it was.

## The cut (`trailer/way.ts` `bar`)

A beat is named by its bar. Cut the film again by moving a beat to another bar; the offsets beside the beats in `way.ts`, `eye.ts` and
`breaking.ts` are seconds and must be looked at, for two that cross each other make a jerk without any fault being told.

- From the sail to the eye 5.1 s (7.2). From grip to thrown 1.1 s (3.1): one swing of the arm, up past the eye and away.
- From where she lands to where the lip strikes 4.4 s (5.4); from there to the end 7.7 s (9.8). The title stands whole for 1.8 s.

## What was learned

- `tools/film/graph.mjs` finds a jerk before any picture is made. Run it after every change of a beat.
- The eye is kept over the water by a mean of the sea about now. A swell that rises faster than that mean goes over the eye: round
  the bow's leap it is the highest of it that counts, not the mean.
