# Wonders 03: the last battle

Derek, 2026-12-29: "great lighthouse should just be a hardass fight requiring you to muster everything, your missiles might be shot down too". "make a MASSIVE outer ring you gotta fight through, and the interior area between inner and outer ring should have various outposts you gotta destroy too, like make it genuinely sprawling and massive vs just tall and babel-like. it should genuinely feel insane to fight. have there be a shield generator that blocks cruise missiles that you have to destroy, within the inner ring. get creative, but make it very hard, very challenging. like a continuous, ongoing battle not a one time thing, make it feel like you're playing a movie, and a grand one like Dune."

Today: six wonders lit wake it, she sails up, presses E, and a short film plays. Nobody guards it. All of that goes; the waking stays.

## The one idea

The thing that wrecked her in the opening film took the light, and lives here. Every enemy fleet of the game stands guard round it. She comes back with everything she has built. One battle, never cut by a card, that goes inward: **the wall, the drowned field, the inner ring, the beast, the light.** Whatever she breaks stays broken, for good and in the save. Beaten back, she comes again to a place she has already half torn down.

Scale is the look: her ironclad is a toy under the wall. Low sun, red haze, long shadows, horns that shake the picture. Few things, enormous, each with one silhouette; never a clutter of small ones.

## The place (World)

Middle (896, 896), the slot 216 across (80 today; the Iron City is 120). Radii in columns from the middle:

| | Radius | What |
|---|---|---|
| The outer ring | 88 to 102 | One sea wall all the way round, twice the Iron City's height and thicker, its face sheer and leaning. Six citadels on it, one each sixty degrees, each its own skyline, with bastions between. Three gates (toward home, and at 120 degrees either side), sixty levels from sill to crown if it reads well. Two stretches long fallen in, wrecks of whole fleets on them: someone tried before her |
| The drowned field | 48 to 86 | An inner sea with the roofs and spires of the old capital standing out of it: lanes, cover, and the ten outposts, each on its own island and told apart at a glance from the wall |
| The inner ring | 38 to 47 | Taller than the outer, smooth, dark, no way over; two gates. **The shield's generator stands inside it**, on the lagoon |
| The lagoon, the island, the tower | to 37 | The island and the drawn tower as they are now |

The ten outposts: three **mirrors** (tall towers with a great lens: they throw the beam), three **flak islands**, two **mortar batteries**, one **foundry** (a dock that builds warships), one **prison harbour** (ships taken from others, chained up).

Every number of it in one pure file, `src/life/lights/wonders/great-lighthouse.plan.ts` (rings, gates, citadels, outposts with id, kind, place, facing, gun places, lanes, the generator). **This file is pushed first, with grey blocks**, so Fighting can begin. Land in the way (the Skerries, the Outer Teeth, the Last Land and any ordinary place inside radius 112) moves or goes. Kept towns are never lost: the old-save move carries them (`relay.ts`), tested on a real saved game.

## The battle (Fighting)

Progress is a bag of its own: what is broken, which act. An act reached is never undone. Her ship sunk, she is on the next of her fleet at once, mid-fight; all of it sunk, she wakes at home and what she broke is still broken. She may sail out at any time.

0. **They see her** (150 columns off). Horns. Searchlights along the whole wall turn to her. The towns that joined her send ships in behind her.
1. **The wall.** Bastion guns, and the fleets of all three nations come out in lines of battle. Three ways in, all real: silence a gate's two citadels and break it; shell it down with mortars; fly over and bomb its winch. The gate comes down in one enormous fall and she sails in through the dust of it.
2. **The drowned field.** Any order, and each outpost's end is seen and changes the battle:
   - the **beam** sweeps the field and burns what it crosses: heard and seen seconds ahead, cover behind any tall ruin stops it. Each mirror broken takes a third of its sweep away
   - **flak** owns the sky over its third: planes there last seconds till it is gone
   - **mortars** rain in closing red rings on whoever lies still
   - the **foundry** launches another warship every minute or so, till it is broken
   - the **prison** broken, its ships fight for her to the end
3. **The inner ring and the shield.** The shield is a dome over ring and tower, seen from the first minute: missiles, rockets and shells burst on it, and it ripples. The two gates, the closest and hardest guns in the game, then the generator. As it dies the dome breaks across the whole sky, and **now** a missile goes through.
4. **The beast.** The lagoon rises. It is the thing of the first night, many times a kraken, and it climbs the tower, its arms over the ring's walls. Its eye is what must be hit, and only what flies can reach it: missile, plane, rocket. The bosses she has beaten come for her, for a blow or two each, in a way nobody misses.
5. **The light.** E at the tower's foot, and no card. The light goes out over the water in one ring, over the wall, and on across the whole chart: every town and lighthouse of hers lights as it passes. It ends where the game began, on her own beach, in the morning. The world is hers and play goes on.

**Never a lull and never a mess**: one great danger at a time is told, the rest is there. The far battle (lines of ships, flashes, tracers, smoke) is drawn and not simulated.

**Hard**: four fully upgraded ships of the last tier with planes and missiles, played well, take about 30 to 40 minutes and lose ships; a galleon fleet does not pass the wall. Nothing is unfair: every blow that can sink her is seen or heard 1.6 s ahead, and a missile from afar is shot down by the wall's guns and stopped by the shield. No single weapon wins it.

## Said to her

The Missions carry one line at a time, first in the list: "Break a gate", "Drowned field: 4 of 10", "Destroy the shield generator", "Hit its eye", "Light it". Nothing else is told in words.

## Limits

- Frame time and memory: no worse than the Iron City's siege on Auto, desktop and phone size. The ring is drawn by distance and never held whole on a phone.
- Free game's digest unchanged. Nine languages in `*.lines.ts`. Few tests: the save, the acts in order, the numbers with the test captain.
- Scenes: `last-far`, `last-wall`, `last-field`, `last-shield`, `last-beast`, `last-light`, each ready to play with a fleet.

## Who and in what order

1. World: the plan file and grey blocks, pushed at once; then the place itself.
2. Fighting: acts 1 to 3 on the grey blocks; then act 4.
3. Look: the sky, the horns, the shield, act 0 and act 5.
4. Weapons of the last tier, one from each great wonder: an order of its own.
