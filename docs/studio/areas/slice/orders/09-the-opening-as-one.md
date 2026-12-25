# Slice 09: the opening as one film
Derek, 2026-12-25, on the film as it is live: "intro frames are good but they feel very disconnected, like an individual thing rather than a cohesive animation. I like the storyboarding. Make it more cohesive and unified. Add some text."

**Keep the storyboard**: the lantern in black water; the lamp's three passes; the arms standing round her; the light going out; the eye in the wave; the arm coming down; thrown; the great wave held still; white; the morning; the title. **Change how they join.**

## Why it falls apart today (seen in the whole film, a frame every 1.2 s)
- The storm is twelve small worlds. Each cut sets its own boat (another heading, size, place), its own sea, its own hour of light, and the storm's whirl in another part of the sky.
- The night is teal and black, the storm navy and white, the kraken black, then orange, then plum. The night's arms and the storm's kraken do not read as one creature.
- The lighthouse is gone the moment it goes out. The night's calm jumps to a boat in the air.
- Nothing that moves in one shot is still moving in the next.

## What it should be: one eye, one boat, one place, one night
1. **One world.** One boat with one course (she sails left to right the whole film), one sea that grows from flat to mountainous, one kraken, one tower. Every shot is a place of the eye in that same world at that moment. No shot sets its own.
2. **One unbroken move, or cuts nobody feels.** The eye follows her from the lantern to the beach. Where it must jump, something carries it over: a wave goes across the picture, an arm sweeps past, the bolt's white, the spray, the lantern's glow filling the frame; and the motion, the way she goes and her place in the picture are the same on both sides. At most three plain cuts in the whole film, each on a blow.
3. **The lantern is the thread.** It is in the picture from the first second to the last: the one warm thing in the dark, what lights the kraken, the last spark under the great wave, and then the lantern standing in the sand by the two of them, still lit, as the morning comes up.
4. **The storm is born where the light died.** The whirl in the sky opens exactly at the dead lamp and stays there. The tower stands dark in the storm behind her, seen by lightning, and far off in the morning.
5. **One cause after another.** The light goes out; the arms, already round her, begin to move; the wind takes the sail; the sea lifts her; the eye opens in the wave that lifts her; its arm comes down for her and takes the mast; that throws her; she comes down at the foot of the great wave; it stands, is still, falls; white is its foam, and the foam draws back over the sand of the morning.
6. **One palette, moving.** Teal night goes slowly to ink blue as the storm grows; the kraken is one colour, dark, its orange only where her lantern or its own eye lights it; the boat, her sail and the two people look the same from the first frame to the wreck.
7. **A breath.** Longer pictures, fewer of them: about six in the storm, none under a second. It may be up to 40 s in all.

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

## Result
