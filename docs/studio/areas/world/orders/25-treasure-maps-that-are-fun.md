# World 25: treasure maps that are fun

Derek, playing: "treasure maps are super broken, they have terrible routes, it's really awful"; "it's not on the edge of the fog,
it's in it... it should just be a normal mission, it shouldn't take precedence and force you to drop your current one."

**What it is now** (`src/life/lights/sea/treasure`)

- **The X** is laid when the map is found (`lay.ts`): just past what she has explored, on the side she has been going, one to
  three minutes for her best ship, clear of every enemy place she has not won, and always reachable. If no such place is left it
  gives way in this order: a shorter or bent sail; nearer past an enemy; then where she has been, but still a sail away; then
  (shut in by enemies) anywhere. Never among a reef's rocks.
- **No route.** No waypoints, no ink on the sea, the chart or the maps, no torn piece in the corner. One X, one pin. The X
  stands in a shaft of gold light, seen over the mist from 120 columns. Nothing built within 7 columns of it.
- **One plain row**: "Dig up the treasure: 900 gold + ?". It `waits` (`todo.ts`): after every other row and pin, however near, until
  she picks it, and it takes no other row's place at home. It waits for good.
- **The next map** drifts in her way as she sails ("Something glints in the water"), 90 seconds after the last chest at the soonest;
  left behind, another time. Wrecks, hermits and beaten captains still give it. No fixed places.
- **Guards** only for one with the ships to beat them: none with boats only, one with a cog, two from a frigate on. They lie still in
  sight of the X and wake at 24 columns.
- **Old saves**: an X in hand is laid anew once; everything dug up stays, the Moon Pool where it is; the quarters count on.
- **The old captain's flag** wins one town, then rests 20 minutes of play. **The Living Heart**: her pace 0.7 to 0.78.
