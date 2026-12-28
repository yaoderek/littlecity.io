# Sea 52: nothing comes into being, or goes, in the picture

Derek, 2026-12-27: "Sometimes they spawn literally right in front of you, it's off-putting and breaks immersion. It should always
spawn somewhere behind your POV, so even if it's close it should not happen in your FOV, or it should spawn a little further away."

One rule for all of it: `src/empire/lights/shared/births.ts` (`inSight`, `unseenSpot`, `mayGo`), told the camera of the moment
(helm, flight, town, map) each frame by `src/life/lights/births/`. In sight: in the picture, or within 22° of its side (she may be
turning), and more than 6 pixels high; under the unexplored sea's cloud what is low in the water is not seen. No place now: it
waits, still due, and asks again a second later.

| What | Before | Now |
|---|---|---|
| Things met at sea that come to her (manta, swordfish, ghost ship, dolphins) | 5 to 30 columns from her, most of them ahead | beside or behind her, out of the picture, 20 to 30 columns off; they swim or sail in |
| Things met that lie still (raft, crab, wreck with sharks, great turtle, jellyfish) | 20 to 30 columns ahead of her bow | ahead, but beyond sight or under the cloud (up to 150 columns); she sails up to them, and is told of them as she sees them |
| The same, as the helm is left | gone at once | they dive, sink or sail off; the raft stays till nobody sees it go |
| Squall | whole at once, 20 to 30 columns ahead | grows from nothing over 7 s, dies away over 6 s |
| Storm | gathered over 9 s; gone at once when left behind, or as a siege began | gathers as before; always dies away over 6 s |
| Great wave, rough water, whirlpools | the wave rises over 7 columns, rough water over minutes, whirlpools always there | the same |
| Merchant's cog | there, and gone, at once | sails in from out of sight and lies to; makes sail and stands off till out of sight |
| Raider with a price on it | 60 columns off or more, seen or not | 60 or more and out of sight; a bigger one takes its place only unseen |
| Raiders on her trade routes | 22 columns off her trader, gone after 16 s of flight | the nearest ring out of sight (22 to 92 columns); flees till out of sight |
| Gold afloat | there at once 62 columns off (12 to 20 pixels high) | comes up with distance, from nothing at 84 columns; there from ashore too; what was taken is back only unseen |
| Buoys, fishing boats, ice, birds | there at once 30 to 60 columns off | grow and go over 1.6 s |
| A friendly town's two fishing boats off her pier | there, and gone, at once | only while nobody sees it |
| Barrels to try the first cannon on | in front of her as the talk ends | as soon as the talk's view looks elsewhere, at the latest as it ends; gone only unseen |
| Traders | sail their whole way from their town | the same |
| Falling rocks | only in the race, each told by its shadow | the same |
| Finds, wrecks, treasure | stand in the world from the start | the same |

Fighting's (raids on the town, Red Sails, Harpooners, patrols, squadrons, kraken, serpent, wreckers, wreckage) use the same rule in their own files.

Nothing of this is saved. An old save's cargo, raider and raid go on where they were.
