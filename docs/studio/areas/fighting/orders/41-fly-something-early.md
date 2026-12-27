# Fighting 41: something to fly early

Derek, 2026-12-26: "one thing that we prior discussed but never really picked up were like early game flight options because like an actually viable flyable weapon would be kind of fun maybe like a weaker version of […] the current nuke is like a late game final boss type weapon it's super fucking strong".

Flying the missile (`src/life/lights/sea/missile/`) is what he loves most in the game. The late one stays exactly as it is. Two smaller ones come before it, in this order, each sent by itself. Empire only.

## 1. The firework rocket
- **When:** from her first ship with a cannon on, soon after the rescue (within the first 15 to 20 minutes). In the ship's Shop beside the other shots; the first one is given to her, so she tries it. About 60 to 100 gold each: fit it to what she earns then (`docs/studio/economy/README.md`).
- **How:** the missile's own keys and flight code, one pilot for both, so what she learns here is what she needs there. Lit on deck with a hissing fuse, up with a whistle and a tail of sparks. About 5 to 6 s of flight, slower and more nimble than the missile, wobbling a little: a toy with a temper. The same timer, smaller. Click bursts it early. Its own key, shown on the ship's hint row.
- **What it does:** a real weapon, never a nuke. A direct hit about three cannonballs to a ship, and its sails are holed (she slows for a while); a lookout tower's top comes off, a house loses its roof; bosses feel about a cannonball and a half. Burst over a group, it frightens and singes all of them a little. Work the numbers so that firing it is a choice beside cannon and mortar, not instead of them.
- **What it looks like:** a coloured shell burst, big round chrysanthemum in the game's flat inked hand, a second crackle, embers falling on the water, its light on hulls and walls; colours change from one to the next. By night it should be the prettiest thing in the early game. Small, crisp sound: whistle, crack, crackle (`src/life/lights/sound/` has a bank; add what lacks).
- Fire away in peace too: over her own town people look up and cheer, nothing is hurt.

## 2. The glider
- **When:** with the frigate, about 45 minutes to an hour in. Bought once (fit the price: about as much as a good ship's item), then hers.
- **How:** launched off the deck of the ship she steers, wings of canvas and wood, a little figure on it. W A S D as in the missile, but it glides: dive for speed, pull up to climb, warm air over islands, towns and fires lifts it (thin rising streaks show where). It stays up as long as she flies it well, about a minute with no lift. Three bombs, dropped with a click, the ring on the water or ground showing where one would land; each like a mortar shell.
  Fly back over any ship of hers to land and load again; or come down on the sea and the ship picks it up: never lost, a short wait. Enemy guns can hit it; then it flutters down.
- The ship and fleet go on by themselves meanwhile, as when she leaves the helm in a fight.
- Look: the Floating Isles' gliders are there already (`floating-isles.show.ts`): made of the same family, finer. Clouds (`src/render/air*.ts`) go past close by.

## For both
Smooth: nothing made at launch or burst that could be made before; no frame over 33 ms. Reduced motion as the missile. Phones: the same thumb controls as the missile. Words in nine languages, few. Everything they hit breaks by the game's own rules (`src/life/lights/wonders/falling`, `src/life/lights/fighting`).
Old saves: the shop simply has them. Few tests: price and first gift, damage, the glider coming back.
Scenes: `rocket-first` (her first rocket aboard, a brig near), `rocket-night` (over a small fleet by night), `glider` (a frigate off an enemy town), `glider-lift` (over islands). Pictures in strips, day and night.

## Result

**Part 1, the firework rocket: done.** `src/life/lights/sea/firework/` (numbers `tune.ts`, what it does `firework.rules.ts`, how
it looks `firework.show.ts` and `art.ts`), flown by the missile's own pilot (`../missile/pilot.ts`, `Flown.kind`; the flight takes
its numbers from a `Tune`). In the Shop at 80 gold, open from the start, kept in the store and never fitted; the first is given at
the helm of her first armed ship when nobody is firing at her. V lights it, a button on phones. Five colours in turn.
- A ship it runs into: 3 hits and half her pace for 8 seconds; others within 9 columns: 1 hit and 5 seconds without firing; a boss
  1.5; a lookout loses its top to one rocket and all of it to the next. Within 40 columns of home or a joined town nothing breaks.
- Scenes: `rocket-first`, `rocket-night`, `rocket-home` (over her own town).
- Also: the sky's clouds are made a few ms a frame from the opening on; they cost an 83 ms frame when her eye first rose to the sky.
- Seen in films, but not everything: see the report to the director. The sounds are made, nobody has listened to them yet.

**Part 2, the glider: done.** `src/life/lights/sea/glider/` (flight `glide.ts`, warm air `lift.ts`, what it does `glider.rules.ts`,
the hand on it `pilot.ts`, looks `art.ts` and `glider.show.ts`). In the Shop at 2,800 gold, once, for a frigate, galleon or
ironclad. L launches it from the ship she steers, a button on phones; the ship and fleet go on by themselves.
- WASD: dive for speed, pull up to climb; 40 to 90 seconds with no lift. Warm air stands over land, towns and fires.
- Three bombs, each a mortar shell. They are thrown ahead, not straight down, so she sees them burst; the ring shows where.
- Never lost: ready again 12 seconds after landing on a ship of hers, 25 after the sea, 40 after being shot down.
- Scenes: `glider` (Red Gate, guns), `glider-lift` (Red Harbour, no guns), `glider-night`.
- Also: on phones the belt now sits above the next-ship button, which part 1's rocket button had covered.
- `perf:edit` run in turns with the base commit: the same within the noise, both sometimes just over the 6 ms "look" budget.
- Its blast (2026-12-27): the missile's own drawing, small (`fighting/blast/small/small.show.ts`): a flash, fire inside, smoke in
  billows that rolls up and thins, earth and splinters, a scorch. The mortar's shells, town guns' and raiders' bombs and the
  fire ship have it too. Shared files changed: `render/blasts.ts`, `render/blast-pass.ts`, mischief `blastNow(point, power, drawn)`.
- What is said waits till she is down (`tag/passing.ts` `take`): the last alert and the last two lines.
- Her ship sinks while she flies: she flies on, then takes the ship she came down on or the nearest with her; none left, she is
  back in town.
- Not checked: the sounds by ear, a real phone, a hand on the mouse, whether the price is right.
