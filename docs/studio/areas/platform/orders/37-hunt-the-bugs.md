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
