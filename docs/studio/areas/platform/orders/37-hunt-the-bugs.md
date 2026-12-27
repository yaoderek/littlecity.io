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

Worst first. The random player is `tools/hunt.mjs` (`tools/turn.sh heavy node tools/hunt.mjs town hard-fight --seed 1 --runs 3 --seconds 240 [--wild]`).

### Mended
1. **A town could be written over by a new one.** When the browser failed to read the save, the game took that for "no save", began a new Empire and saved it over hers. Now it leaves the save alone, says so (nine languages), and keeps nothing of that visit.
2. **The last seconds before the page closed were lost.** Headless Chromium: kept 0 of 15 times before, 15 of 15 now.
3. **Once the browser dropped the connection to its storage, every later save failed** until a reload. It is opened again.
4. **A full disk was reported as saved**; a damaged save that could not be put aside could be written over; and the copy of the save before (`main.prev`) was never opened. It opens now if the save itself is damaged.
5. **Trade routes, friends' routes and taken places paid nothing while she kept building**: each edit dropped the coin they had half made. (Test in `towns.test.ts`; it fails on the old code.)
6. A ship's place in the fleet was read by its number in the list, so one ship the game does not know would have shifted it to others. Found by reading, never seen; no test.

### Not mended: found by reading, not yet made to happen
- A ship sunk while an old save's expedition stands is not taken off the expedition's list; the fleet may then refuse changes.
- One content's rules throwing would end the whole tick for all the others. The hunt has not made any throw.

### Not hunted yet
Films, the map, changing ship on the page itself, the tab left and come back to, resizing, a lost graphics context, an hour's running, and every scene of `play.txt` in a browser.
