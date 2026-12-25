# Slice 09: the opening as one film
Derek, 2026-12-25, on the film as it is live: "intro frames are good but they feel very disconnected, like an individual thing rather than a cohesive animation. I like the storyboarding. Make it more cohesive and unified. Add some text."

**Keep the storyboard, every shot of it**: the night's three framings, all twelve of the storm (7, below), the morning, the title. **Change how they join.**

## Why it falls apart today (seen in the whole film, a frame every 1.2 s)
- The storm is twelve small worlds. Each cut sets its own boat (another heading, size, place), its own sea, its own hour of light, and the storm's whirl in another part of the sky.
- The night is teal and black, the storm navy and white, the kraken black, then orange, then plum. The night's arms and the storm's kraken do not read as one creature.
- The lighthouse is gone the moment it goes out. The night's calm jumps to a boat in the air.
- Nothing that moves in one shot is still moving in the next.

## What it should be: one eye, one boat, one place, one night
1. **One world.** One boat with one course (she sails left to right the whole film), one sea that grows from flat to mountainous, one kraken, one tower. Every shot is a place of the eye in that same world at that moment. No shot sets its own; where a shot's picture needs a steeper sea or a nearer arm, the one world grows into it on the way there.
2. **One unbroken move, or cuts nobody feels.** The eye follows her from the lantern to the beach. Where it must jump, something carries it over: a wave goes across the picture, an arm sweeps past, the bolt's white, the spray, the lantern's glow filling the frame; and the motion, the way she goes and her place in the picture are the same on both sides. No plain cuts.
3. **The lantern is the thread.** It is in the picture from the first second to the last: the one warm thing in the dark, what lights the kraken, the last spark under the great wave, and then the lantern standing in the sand by the two of them, still lit, as the morning comes up.
4. **The storm is born where the light died.** The whirl in the sky opens exactly at the dead lamp and stays there. The tower stands dark in the storm behind her, seen by lightning, and far off in the morning.
5. **One cause after another.** The light goes out; the arms, already round her, begin to move; the wind takes the sail; the sea lifts her; the eye opens in the wave that lifts her; its arm comes down for her and takes the mast; that throws her; she comes down at the foot of the great wave; it stands, is still, falls, and the same wave washes them up the sand of the morning (8).
6. **One palette, moving.** Teal night goes slowly to ink blue as the storm grows; the kraken is one colour, dark, its orange only where her lantern or its own eye lights it; the boat, her sail and the two people look the same from the first frame to the wreck.
7. **All twelve storm shots stay.** Derek, 2026-12-25: "wait i liked the shots like i like all 12, i just think they should be continuous and connected and not cut so strongly." The sail cracks full; the bow leaves the water; a speck on a hillside; lightning draws the sky; something under her; the eye in the wave; the arm comes down; the mast goes; cups go by; its eye, close; thrown; the great wave. Each keeps its picture: its angle, its size, what makes it good. The eye travels from one to the next: it swoops up from the bow to the speck, falls with the bolt to the water, sinks to what is under her, rises with the wave that has the eye in it, and so on. Give the travelling the time it needs: the film may be up to about 45 s.

8. **From the great wave to the sand, one move.** Derek: "make sure from final shot to it washing ashore i want this to be continuous." No blank white page between them. The wave falls and carries her: the eye goes with her under and through the foam, her lantern a glow in it the whole way; the foam thins, slows and slides up a beach as the last of that same wave, and draws back, and there is the boat where it set her down, the two of them, the lantern in the sand. The sky lightens from the storm's blue to the dawn while the foam is still moving, and the tower stands on the same side of the picture as in the storm. The boat comes in the way she was going, and lies as the game's wreck lies, so the drawn film becomes the game's own beach under the foam with nothing jumping: her place, her size, the shoreline and the light match on both sides. Then the eye comes down to the town as it does now.

## The words
Brushed by the same hand as the title, small, low in the picture, one line at a time; each writes itself in as the title does and is washed away by what happens (the beam, a wave, the foam). Never over the lantern or a face. In nine languages, through the usual lines; for languages the brush has no letters for, a hand-drawn face the game already has, faded in.

| When | Line |
|---|---|
| Her lantern alone; the great lamp comes up | Every night, the Great Light kept the sea safe. |
| The second pass, the backs in the water | Nobody remembered what from. |
| It is out; one breath of dark | Then it went out. |
| The storm | (nothing) |
| The two of them on the sand | Two of us washed ashore. |
| The title | Little Empire |
| Under it, a moment later | Light it again. |

Each stays long enough to be read twice in the slowest language. With reduced motion the words are the film: all six lines, calmly.

## Also
- The tower is Lighthouses 11's new Great Lighthouse (src/parts/lights/great/), so the one in the film is the one she meets at the end.
- The hand-over to the game stays as it is, with no jump. So do the start (no slower than today), skipping, the failure paths, phones, and the frame time (16.7 ms at 1440p, no new long frame).
- Sound follows the joins: the wind begins under the dying light, one swell to the great wave, silence, one note at the title.

## How to work
**First a rough cut**, whole, at its true timing, with the joins and the words in, before finishing any picture. Judge it as motion: film it at 12 frames a second and look at the six frames on each side of every join in one row; if a stranger could point at the join, do it again. Send the director the strip and the joins, then finish it.
Pictures through `tools/turn.sh gpu`, one at a time, no visible window. Few tests: the clock and the words. `tools/check.sh src/life/lights/opening src/life/lights/films tools/translate`.
Scenes: `opening-film`, `&openingAt=<seconds>`.

## Second notes (Derek, 2026-12-25, having watched it on the dev site)
"Remove all text cards except for the Little Empire at the end. Make the wave crashing final scene a bit faster. It's a bit sketchy still how it ends up into the gameplay area; maybe a smoother transition instead of just fogging the lens."
1. **No words but the title.** All six story lines go, in every language, with their code. "Little Empire" stays, alone. This overrides "The words" above.
2. **The great wave is quicker.** From the first sight of it to its fall about a third shorter: it rises faster, the held breath is half a second, it falls at once.
3. **The landing is seen, never hidden.** The lens is never covered: no foam, fog or swirl across the whole picture. The wave breaks BEHIND and round her and becomes a long rushing slope of white water with her on the front of it; the eye runs along with her, low and close behind. Ahead the storm's cloud tears open on the dawn, and under it the land is there: the game's own beach, small, then nearer. She rides the surge in, it runs up the sand, turns her to lie as the wreck lies, spreads thin and slides back. One move, about four seconds, everything in it visible.
   So the change from the drawn film to the game happens in the open, piece by piece, both seen through one eye in one world: the game's land and sky show through first, far off, as the storm opens; the drawn sea, the surge and the boat stay drawn on top until she touches the sand; then her drawn hull becomes the wreck under her own spray, low in the picture, and the drawn sea thins to the game's as the surge slides back. Horizon, shoreline and light agree from the moment the land is first seen.

## Result

One film of 47.4 s, no cuts: one eye follows one boat through one world, from the first dark to the town, all twelve storm shots kept. It is in `src/life/lights/opening/trailer/`: `way.ts` is where everything is at each moment, `world.ts` draws it, `beats.ts` is the clock.

- The night: "Then it went out." stands alone before the whirl is up; the words are half as large again, heavier, with a clear N and a soft dark edge at night.
- The kraken is one plum animal; orange only where the lantern or the eye falls on it. As the arm crosses, the lantern's light runs along its edge.
- Half a second more from the bow to the speck.
- The foam is one turning mass with dark hollows, her shape and the lantern tumbling in it, until the sand. Foam then lies on water and wet sand only; the title is washed off by itself.
- The two stand by her with the lantern until "Two of us washed ashore." has gone, then walk to the fire. The far tower is the Great Lighthouse's outline.
- The film is mirrored when the beach lies the other way.
- Less motion: the night and its words, then a soft change to the beach; no storm, no foam.
- A key or tap after the first second closes the foam at once and goes to the morning.

Measured on the built game playing at 2560x1440, on the studio Mac: median 16.7 ms throughout; longest frame 22 ms in the night, 40 in the storm, 18 in the morning, and one of 130 ms in the first dark, 0.14 s in. 595 MB. Seeds 1, 2, 3, 11 and 42 and the 390x844 phone looked at.

Not known: how it sounds to an ear (only recorded), the translations read by a speaker, a weak graphics card.
