# Fighting 45: a guarded place warns her first

The director, 2026-12-27: in `star-fortress` and `sea-wall` her boat was sunk within eight seconds if nobody steered (Look 09), and in
real games the starter boat was sunk by both forts (Platform 37). Fights are to be scary but fair: time to see the place, see where the
fire comes from and turn away; with a strong ship as hard as ever.

## Result
- `duel/arrivals.ts`: every guarded place with guns of blocks (forts, the Sea Wall, Babel, the Iron City, outposts, lookouts) is one battery.
  A ship newly in its reach is warned: for 13 seconds its shots fall short of her, nearer each time, 1.7 s in the air with the red circle
  up nearly all of it. Turned or backing away in that time, she is let go: nothing hits her till she comes on again, strikes
  the place, or makes no way for 15 seconds. New again after a minute out of reach.
- A ship of ten hits or more that strikes the place ends the warning at once: from there as before.
- A small ship that stays without striking it is shot at in earnest, wide from far off and surely close in.
- Measured by `node tools/arrive.mjs` (new; no browser), turning away ten seconds after coming in reach, with the first boat, a skiff
  and a frigate at 42 places: 122 of 126 untouched, 2 hit once, 2 sunk after more than 20 s aground there. Before, most were sunk.
- Fighting back from the first seconds, a frigate and an ironclad go down in the same second as before at the Star Fortress, the Sea Wall
  and the Iron City.
- The Colossus, the Drowned Cathedral and the Floating Isles have fights of their own (Fighting 25) that wake slowly and draw every blow
  first: read, not changed.
- Scenes: `warned` (first boat, Star Fortress), `warned-frigate` (Sea Wall). No new tests; nothing saved.
- Shared files changed: `empire/lights/fighting/foes.ts` (`place`), `duel.rules.ts`, `landing.ts`, `wonder-guns.rules.ts`.
