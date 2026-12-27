# Platform 37: hunt the bugs

Derek, 2026-12-26: "get some performance, qol, bugfix ... agents going". Empire only.

Find what is broken before Derek does. Nobody has played the joins between the many things made this week.

## Where to hunt
- The joins: a rocket or missile up while her ship sinks, a raid lands, a film starts, she opens the map or changes ship; taking back, turning or undoing what is on fire, being repaired, worked on, or upgraded; a wonder mending while its fight begins again; sending home a ship in a fight, a race, on a rescue; two films wanting to start at once.
- Saving: save and load in the middle of each of those. A save is NEVER lost or changed for the worse: the hardest rule there is. Old saves in `src/world/big/fixtures` and whatever the prepared scenes make.
- Leaving and coming back to the tab, a resized window, a lost graphics context, an hour's running (does anything grow without end?).
- Every prepared scene in docs/studio/play.txt opened once: errors in the console, things floating, stuck, or never ending.
- Numbers: gold never negative, never doubled, nothing paid twice.

## How
A small script that plays at random with a fixed seed and looks for errors, stuck states and impossible numbers is worth more than reading. Runs of about a minute each. For each bug: make it happen, find the cause, mend the cause (not the sign), prove it gone. A test only where it would break again unseen, above all for saves.
List all found in this file, mended or not, worst first. Borders: speed and memory are Platform 35 and 36's, phone layout 35's, unclear but working things Home 41's, ugly things Look 09's.

## Result

Worst first. Round 1 went out as v174; round 2 is what came since. The tools: `tools/hunt.mjs` (the rules alone, at random), `tools/hunt-page.mjs` (scenes in the built game, at random) and `tools/hunt-joins.mjs` (two things made to happen at once on the page); each says in its head how to run it.

### Mended, round 1
1. **A town could be written over by a new one.** When the browser failed to read the save, the game took that for "no save", began a new Empire and saved it over hers. Now it leaves the save alone, says so (nine languages), and keeps nothing of that visit.
2. **The last seconds before the page closed were lost.** Headless Chromium: kept 0 of 15 times before, 15 of 15 now.
3. **Once the browser dropped the connection to its storage, every later save failed** until a reload. It is opened again.
4. **A full disk was reported as saved**; a damaged save that could not be put aside could be written over; and the copy of the save before (`main.prev`) was never opened. It opens now if the save itself is damaged.
5. **Trade routes, friends' routes and taken places paid nothing while she kept building**: each edit dropped the coin they had half made. (Test in `towns.test.ts`; it fails on the old code.)
6. A ship's place in the fleet was read by its number in the list, so one ship the game does not know would have shifted it to others. Found by reading, never seen; no test.

### Mended, round 2
1. **One error in one frame froze the game for good.** The next frame was never asked for. Now it is, and each different error is told once. Shown on the page with a made error: the old build draws no more, the new one goes on.
2. **A film that broke left the world standing still and her buttons away for good.** Now it is over. Shown on the page with a film made to break: gold stands still on the old code, moves on the new.
3. **A film could begin while she flew a missile** and take the view from her in mid-flight (seen on the page). None begins by itself now while a missile, rocket or glider is up. The mend is by reading: not run again on the page.
4. **A sunk trading ship went on earning** until something else had the crews counted again. (Test in `stage4.test.ts`; it fails on the old code.)
5. One content's rules failing held up all the others, the boats and the chapters that tick. Found by reading, never seen; no test.
6. The near clouds were not drawn again after a lost graphics context. Found by reading; not yet looked at on the page.

### Not mended
- **After a lost graphics context the picture can stay black for some seconds** but for shadows on the water, with no error. Seen in `kraken`, `world-map-helm` and `glider-night`, in large windows, after random keys, clicks and resizes, not every time (`tools/hunt-page.mjs open-sea earning-town kraken glider-night films-seen world-map-helm --seed 15 --with resize,hide,lose`). The one time it was watched for longer it had come back 10 s on, and a resize turned it black again. A loss alone does not do it. The town is drawn rightly into its own picture; it is the last pass, which lays it on the screen, that gives black. Why is not found.

### Looked at and not a bug
- An old save's expedition with a sunk ship on it: it is cleared when the save is opened.
- 1,200 saves with one value broken at random: none made the rules throw.
- Rocket up while her ship sinks, a raid is called, the map opens, she changes ship or leaves the helm; glider and missile with most of the same; two films at once: no error, nothing stuck.

### Not hunted yet
A raid truly under way in mid-flight (calling one did not visibly begin it); taking back, turning or undoing what burns or is worked on, on the page; a wonder mending while its fight begins again; sending home a ship in a fight, race or rescue; a save and load in the middle of a flight or film; an hour's running; the rest of the 174 prepared scenes (96 opened so far: no errors; the first 24 looked at in pictures).
