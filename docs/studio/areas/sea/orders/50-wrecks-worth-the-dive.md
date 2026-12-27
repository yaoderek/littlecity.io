# Sea 50: wrecks give you things

Derek, 2026-12-27: "make salvaging wrecks better htan jsut gold and blocks now that gold and blocks are easily findable from just around hte world. maybe custom items like fishnets, idk. other things and equippbales and goodies, idk".

Gold floats everywhere now (Sea 49), so a wreck gives THINGS. The rule a child gets: what the ship was tells what is in her.

## What a wreck gives
One thing each, chosen when she takes it, and always one she can use now:
- **A fisher's wreck:** a net; later a big hold, a bell.
- **A trader's wreck:** copper, a rudder, topsails, a lamp, a spyglass.
- **A warship's wreck:** long guns, heavy or chain or fire shot, a ram, mines, two rockets; a whaler's, kraken spears.
- **An explorer's wreck:** a treasure map (the hunts there are), or a chart that shows the next unfound area on the map.
- **Sometimes, from any: a find the Shop never sells.** About eight, few and plainly good or plainly charming, each a small twist on what exists, one number or one look: a golden net (two fish at a haul), a ghost lantern (wrecks and floating gold glow through the mist), a pirate's flag (small raiders turn away once in a while), a ship's cat or a parrot on deck that calls out what is near, patched sails of another colour, an old captain's bell. Look first at what `src/life/lights/sea/treasure` (keepsakes, worn) already has, and use it.
The first wreck of a new game gives the fishing net, so that "Buy a fishing net" becomes "Fish".
A fitted thing found opens it in the Shop too. Never one she has enough of: then the next of its kind, then a rocket or a spear. No empty wreck, no junk, no random numbers to compare, no rarity colours.

## The moment
She sails through, the thing itself comes up out of the water, large and turning, its name and what it does in a few plain words, and `E` puts it on the ship she steers at once if there is a slot (else it goes to her store and says so). No stopping, no window over the sea. The wreck shows it has been emptied.
Which wrecks: the ones that stand in the world (`src/life/lights/places/wreck`, the finds) all of them; of ships she sinks (`src/life/lights/fighting/wreckage`) the captains and the big ones, the small ones go on giving gold. From far off a wreck with something in her shows it: a glint, a circling gull.

## Rules
`src/empire/lights/sea/gear.ts` is the list and its saving: use it, add the few there. Run the economy model once: the Shop must still be worth its gold. Old saves lose nothing, and wrecks already emptied stay so. Nine languages, Free digest the same, few tests. The `E` is drawn as Home 41 draws it everywhere (bullard).
Scenes: `wreck-net` (the first), `wreck-warship`, `wreck-rare`.
