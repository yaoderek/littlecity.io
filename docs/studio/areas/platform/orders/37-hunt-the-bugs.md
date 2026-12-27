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

Worst first. Round 1 went out as v174, round 2 as v177, landing 15 as v179. The tools: `tools/hunt.mjs` (the rules alone, at random), `tools/hunt-page.mjs` (scenes in the built game, at random), `tools/hunt-joins.mjs` (two things made to happen at once on the page) and `tools/hunt-saves.mjs` (left in the middle of something and opened again); from round 5 `hunt-old-saves`, `hunt-old-page`, `hunt-sea`, `hunt-raids` and `hunt-far`; each says in its head how to run it.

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
3. **A film could begin while she flew a missile** and take the view from her in mid-flight (seen on the page). None begins by itself now while a missile, rocket or glider is up; it waits and plays after. Shown on the page with a film made due in mid-flight: without the check it begins at once in all three, with it after the flight (a missile's as its blast begins).
4. **A sunk trading ship went on earning** until something else had the crews counted again. (Test in `stage4.test.ts`; it fails on the old code.)
5. One content's rules failing held up all the others, the boats and the chapters that tick. Found by reading, never seen; no test.
6. The near clouds were not drawn again after a lost graphics context. Found by reading; not yet looked at on the page.

### Mended, round 3
1. **After a lost graphics context the picture was black whenever a near cloud was close by**, till it had gone by. three.js forgets the clear colour when the context comes back, so the near clouds' picture was solid black where it should be clear, and was laid over the page. One line sets it again, in the big world only. The same six scenes at the same seed: at least two black in each of four runs before, none after.

### Mended, round 4
1. **Ctrl+Z took back what the world had done.** Her shell on an enemy's tower, a fire in her own house: each was written down as a building step of hers, so an undo in the town made the tower whole again, and healed burnt houses for nothing (on the page: 44 ruins, 61 after the shell, 44 after Ctrl+Z; now 61). In Empire what the world does is no step of hers now, and any town an undo or a redo goes to is given what has happened since (`lasting` in `src/app/game.ts`; test in `game.test.ts`). Undo works while something burns, too, and no longer puts the fire out. Round 1's word that this was right already came from reading, and was wrong.
2. **A film covered the explosion.** One that falls due waits till 4 s after the last hit or the last piece down, and while a shell, a bomb or a lit fire ship is on its way (`fighting/blast/last-hit.ts`). On the page, seconds from the hit to the film: missile 4.3, rocket 4.3 (0.0 before), mortar 4.0. The kraken's and the serpent's, whose moment is soon over, are kept up to 40 s and told at her helm.
3. **Tags lay over an open card.** The fleet's mark over its ship ("Take the helm" and the hulls) stood above the cards by its own number, and the shipwrecked's "Ahoy!" above everything. All that hangs in the world now has one rule (`src/ui/lights/finds.css`). Twenty kinds of mark laid on the middle of the ship card and the Missions list: none over them.

### Mended, round 5 (the rebuilt world)
1. **An older build opened a newer game's save on the wrong land.** v177 took a landing 15 save for landing 1 (gold 1186 fell to 136). Landing 15 saves carry a newer record number, so older builds refuse them and leave them alone. What cannot be mended from here: a v177 page still open in a tab may lay a landing 11 to 14 save wrongly; a reload cures it.
2. **One new game in four had no Red Sails** (54 of starts 1 to 200): the rebuilt towns took the sea, and the coast left was too steep. From landing 15 a second search cuts the fort into a slope or gives it an island of its own. All 200 have them; landings 1 to 4 and 7 to 14 make the same worlds as before (tests in `empire-world.test.ts`).
3. **Five starts of 200 had two towns, not three.** From landing 15 all have three.
4. **A boat with a rock at her side could stay held with S pressed.** S always brings her off now: about 100,000 trial runs, none stuck.
5. The outposts' sloops lay across their own piers.
6. A longship rowed straight through a shipwreck on its way in to a raid. It goes round, where there is a way.
7. The key hints lay over the count of Blocks when the build bar is wide and the window narrow. They stand over the bar then.
8. **The Sky Village's light could not be lit from the boat** (start 4; any light beside a dock of hers). "Moor" is always the nearest act, for its place goes along with her, so E moored her and never lit. What is done once and for good (a light, timber, a treasure, a bottle, castaways) now comes before the mooring while it can be done (test in `acts.test.ts`).

### Mended, round 6 (raids while she sails)
1. **One never home for three minutes on end was never raided, and one who sails a lot not before two hours.** The clock stood while she was away, and each homecoming gave a fresh three minutes of peace before the same raid. Now the clock goes at a third of its speed while she is away (`RAID.awayPace`); a raid may come due out there and waits, one only. The three minutes of peace are counted over her homecomings for that raid (30 seconds at the least each time), and a raid never comes at two homecomings one after the other (`RAID.again`). First raid by the rules (`tools/hunt-away.mjs`), minutes out / home: 10/10 at 33 minutes, 20/5 at 48, 12/3 at 58. Tests in `town-attack.test.ts`.
2. **Her first boat, left lying at sea with its gun and nobody at the helm, held raids off for ever.** It no longer counts then. At its helm, far from home, it holds them off as any ship does (that was so already).

### Looked at in round 5 and not a bug
- **Old saves:** 68 from landings 2, 3, 5, 7, 8, 9 and 10 give the same in v177 and now, 5 of them on the page too. The ships lost in the hard-fight saves are lost in v177 as well.
- **Raids** (`tools/hunt-raids.mjs`): shelling, night and siege on eleven starts, and a landing from twelve bearings: all arrive, fire and go. The siege's great ship brushes a shore corner by 0.4 of a column on four of them.
- **Missile and rocket on the new towns** (starts 7, 8, 23): what they hit breaks. A rocket that lands on bare ground breaks nothing, by its rules.
- **The Red Sails' fort** on the 54 new places and start 11: both boats reach it, five longships lie clear, come out and can be beaten (by the rules; the fight itself not played).
- **A new game played far** (`tools/hunt-far.mjs`): starts 7 (World Tree), 28 (Sea Wall), 8 (Star Fortress), 176 (Upside-Down City), 4 (Sky Village): out, the areas found, home with H, a raid that waits till she is back. The guards ashore can sink the starter boat; she is told to buy a new one. The guards were beaten by command, not fought.
- **Phones, what is made late** (`canWait`): on a small screen, at the helm and flying a missile at five things, all is made in the first second and nothing near the eye was ever late. In the town's view what still waits is past the edge.

### Looked at and not a bug
- **Fights do not leak** (`tools/hunt-fights.mjs`, one fight begun and won again and again). Twenty at sea: buffers 1427, textures 38, listeners 404 from the third to the last; the heap 179.7 to 181.5 MB, most of it the browser's own compiled code. Raids on the town, 20 and 9 tries (many refused, the last not yet over): buffers and textures stand still, and in the shorter run the heap does from the fifth on. What grows is a "mend" tag for each house broken, till she mends it.
- A wonder mending in the very tick its fight begins again, and three ticks either side, for the Colossus, the Isles and the Cathedral: half-done damage is whole or kept, never between; what was broken stays broken.
- A burning stall turned, and a burning house taken back, then undone: the same gold and Blocks as with no fire, and it burns on.
- An old save's expedition with a sunk ship on it: it is cleared when the save is opened.
- 1,200 saves with one value broken at random: none made the rules throw.
- Rocket up while her ship sinks, a raid is called, the map opens, she changes ship or leaves the helm; glider and missile with most of the same; two films at once: no error, nothing stuck.

- Left in the middle of a missile's, a rocket's or the glider's flight, of four films, a raid's start, a race, a talk and a kraken's fight, and opened again twice: nothing lost, doubled or thrown; only clocks and ships under way differ. A flight or a race is over then; a raid is called off and comes again later (as `tuning.ts` has it: `afterCalledOff`).
- Sending ships home: one that is fighting is refused, the others sail; in a race, a talk or a missile's flight H does nothing; a boat sent from beside the shipwrecked goes home and they wait on.
- All 174 prepared scenes: no errors, still drawing at the end, nothing seen floating or stuck in a picture of each.

- A raid begun on the page while a rocket, a missile or the glider is up, her ship sinks, or a film plays and she presses undo: no error, all of it ends, nothing paid that should not be (a sunk ship of hers leaves wreckage worth gold and Blocks: `wreckage.rules.ts`).
- A wonder felled by a missile and saved while it lies: opened again it stands.
- The sea laid anew after an update (`tools/hunt-saves.mjs --relay`): the only blocks gone are the four cannons of a wonder already taken, as `relay.ts` has it.
- Four minutes' standing in two scenes: after the first minute the heap grows by about 0.4 MB a minute in a town; in a fight by 4 MB in the second minute, then by under 1 MB a minute.

### An hour in one page (`tools/hunt-hour.mjs`)
An earning town in the built game: the town, the helm, the map and home, over and over for 60 minutes. 57 to 61 frames a second at every reading; the heap 194 MB after five minutes and 202 after sixty (192 to 216 between); textures 38, programs 46, listeners 427 to 433 throughout; nothing said by the console. The count of buffers was wrong in that run (some are deleted twice) and is mended in the tool, not read again.

### A kraken and a serpent under her missile
The missile takes a quarter of its health and always leaves one hit (`missile.rules.ts`), so it never finishes one. Finished by another hit during the blast, both on the page: won once, the film comes about a second after the blast has been looked at, plays, and ends at her helm; no error.
**Mended:** the picture was not: the kraken's film was all white, in the middle of the blast's cloud, and the serpent's half hidden behind the missile's own smoke. As a film comes in the smoke goes, and a blast within 60 columns of her boat.
**Mended:** at the helm in a window under some 1300 wide the long key line ran in under the M, B and H buttons and lost its first words. It keeps clear of them (measured at eight widths, 900 to 1920).

### The far fights, played on the page (round 7, `tools/hunt-fight.mjs`)
A script's hands on the real keys and mouse (W, A, S, D, the crosshair brought to the mark, click, T, E), its pictures and lines read by me. It circles at a gun's length, weaves, finishes one gun before the next and never turns back to mend.

| Fight | Her ships | What came of it |
|---|---|---|
| Red Sails' fort | galleon, three cogs | won in 33 s, hardly touched; "The Red Fort conquered" |
| Sea Wall | galleon, two cogs, no upgrades | lost after about 60 s, 3 of 7 guns down |
| Sea Wall | frigate, galleon, frigate (Hull 3, Guns 3, Sails 1) | won three times of three, in 68 to 101 s, one frigate lost in two of them |
| Star Fortress | galleon, two cogs, no upgrades | the galleon down in 25 s, 1 of 15 guns |
| Star Fortress | frigate, galleon, frigate (3, 3, 1) | lost in about 130 s, 12 of 15 guns down |
| Star Fortress | an ironclad and the same three | won in 103 s, none lost, the ironclad at 11 of 36 |
| Iron City, from the outside | frigate, galleon, frigate, galleon (3, 3, 2) | the gate in 30 s, then lost at about 125 s; 7 of 21 guns and no ironclad down |
| Iron City, from the outside | two ironclads, frigate, galleon | lost at about 90 s, 4 of 21 guns and one ironclad down |
| Its ironclads alone (`iron-fleet`) | frigate, galleon, frigate, galleon (3, 3, 2) | lost in 57 s |
| Iron City, its last stage | the first of these | won in 112 s, lit, about 44,000 gold and the iron plate |

**Mended**
1. **The Sea Wall and Babel could not be paid for.** All their gold (7,000 and 18,000) floats off as their guns fall. Four of the Sea Wall's seven lots lay where no frigate or galleon can come, four of Babel's six on dry land, and what was not taken in a minute sank, with the other guns still firing. Now each lies in open water off the walls, with a coin turning over it, and waits till she takes it. By the rules all 28 lots of the three wonders can be reached by a cog, a frigate, a galleon and an ironclad.
2. **Nothing said what to do at the Sea Wall, the Star Fortress and Babel.** The Missions named other things all through the fight and after it. Now: "The Sea Wall: silence its guns (2 of 7)", then its gold, then "Light The Sea Wall".
3. **Black rings hung in the sky by the guns** for a quarter of a minute: the soot of a ball on a wall, drawn bigger the farther she looks, and left there when the wall had fallen. It lies on its own block now and goes with it.
4. **The Star Fortress broke its own wall**: every ball of a wonder's gun was a blast where it fell, and one that missed her under the wall cracked the stone for four columns round. By its own stone it is now a splash, or the hit on her. An ironclad lying silent under it for about 50 s: 251 of its 4,969 blocks cracked before, none now.
5. **The Thorn is no bug:** a boat can lie 12 columns off it from the south, her gun reaches 19, its guns 22.5. `tools/arrive.mjs` wants a straight run in, which it has not. (By the rules' water; not played.)

**Only told**
- The Star Fortress stands where a pair of Red Sails brigs sails round, and Ember Watch and the Red Gate reach into the same water: in its first half minute she may be fought by all of them.
- The Iron City's five ironclads, its wall, a storm and a Grey Court patrol all came inside two minutes. In the storm "Get out of the storm" goes on top of the siege's row and its words change every second or two as she turns.
- "You need a fishing net" was said in the middle of two fights.

### Not hunted yet
A real phone; Derek's own save; Babel's fight, and the Iron City won from its start to its end over several visits. 
### The Free game, looked at only
The black picture shows there too, the same on `main`: after a lost graphics context, whenever a piece in hand has its preview over the ground, all but the preview is black. With the pointer off the ground it is not. The mend is ours without its condition (`webglcontextrestored` in `src/render/index.ts`). Nothing changed there.
