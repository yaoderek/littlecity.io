# Fighting 47: enemies to be scared of

Derek has played. In this order: the frozen brig; the mortar and the Harpooners; then the new ships (drawn by Look 10).

## 1. The frozen brig ("a random Red Sails brig in the water that was unshootable and frozen")

Two causes, found by reading and by a sweep (new worlds run 700 s by the rules alone, every foe that lies still over a minute listed):

- Drawn where it was not. The film of the first raid keeps the raid's ships back, 9.5 columns from where the rules have
  them, until the view is coming. It told that once and only the film took it back: with a missile, a rocket or the glider
  launched as it stood ready, or another film begun before it, they stayed so. Now it holds them only while it says so,
  frame by frame (`acting.ts`, 0.6 s).
- Wedged against an island. Patrols steered straight for their next point; with the sea full of islands since landing 13 the
  Red Sails' west brig lay against a cay from the fifth minute on, in every world tried (3, 7, 11), so did the south pair in
  world 11 and a Grey Court ship. The helmsman of every raider now finds a way round the land (`foes/way-round.ts`).
- And a raid called off is no longer drawn for ten seconds more as an earlier one was, nor a ship lying to fire once it is over.

The sweep after: nothing lies still that should sail, in worlds 7 and 11.

Follow-up (73fe7abc6): the film's hold runs out by frames drawn, not by the clock, so one long frame as far water is built
never loses the film.

## 2. The Harpooners

`harpooners/blows.ts` (numbers and shapes), done in `harpooners.rules.ts`, drawn in `harpooners.show.ts`. Each takes its
turns; one blow at a time is laid on her, whoever's, with 0.9 s of calm after it lands, and none her helm could not get out
of (two ways out, or it is told longer).

- The harpoon and the drag, as they were.
- The ram: it stands off, comes round bow on with a horn, and its lane lies on the water 2.4 s or more; then 10 columns a
  second down it. Struck: 22% (small), 28% (big), 34% (great) of her hull, and thrown aside. Missed: it wallows 3.6 s. Its
  winch shot away as it gathers itself: it breaks off.
- The broadside (the big one 4 balls, the great one 6): its rounds lie on the water 2.2 s or more; at most 30% of her hull.
- Before, nothing of theirs could sink her; a ram or a ball now can, her own ship at the helm only.
- Three together: the great one fires while the small ones circle and wait their turn.
- A sound ship of her fleet that they board is broken open to 30% and let go; only one already so beaten is towed off.
- Health: small 12 + 2.8 a gun, big 16 + 11, great 30 + 7 (before 8 + 2.6, 9 + 7.5, 12 + 3.3). The gold is as before.
- Who comes: strength 1 to 4 a small one, 5 to 10 a big one, 11 and more the three (before 1 to 2, 3 to 8, 9 and more).

Played by a script, by the rules alone. "Good" answers each sign after 0.5 to 0.8 s and misses a shot in four; "plain" circles and
never answers a sign. Run between changes of numbers, so a guide and not a proof.

| Her fleet | good | plain |
| --- | --- | --- |
| first boat | won 4 of 4, 121 to 169 s | sunk 3 of 4, robbed once |
| one cog | won 4 of 4, 113 to 156 s | sunk 4 of 4 |
| two cogs | won 4 of 5, 73 to 107 s | won 2 of 5 |
| a frigate and two cogs | won 3 of 5, 129 to 163 s; one got away | won 1 of 5; one got away |
| a galleon and two frigates | won 3 of 5, 117 to 149 s; two got away | won 4 of 5 |
| a galleon and four frigates | won 5 of 5, 67 to 94 s; 2 of 3 at the last numbers, 81 s | won 5 of 5 |

Turned away as they are seen: nothing took hold of her, in every fleet tried (a small ship behind her may be caught).

## 3. The mortar, and every weapon against every foe

A shell takes 3.3 times the root of a foe's hits, half of it at the edge, never over half of a ship of more than 10 hits; a
boss 15% (30% before). Her own harpoon's boarding took 35% of anything; of great ships it is now less. Hits to sink, and
the seconds that takes at the weapon's own reload, three balls in four striking:

| Foe | Hits | her frigate | frigate, Guns 3, heavy shot | galleon, Guns 3, heavy shot | Mortar before | Mortar now | Bomb run (3) before | now | Tube firework | Her harpoon before | now | Mine |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| longship | 3 | 1 (0 s) | 1 (0 s) | 1 (0 s) | 1 (0 s) | 1 (0 s) | sinks | sinks | 1 | 1 | 1 | 1 |
| Red Sails sloop | 7 | 3 (8 s) | 2 (4 s) | 1 (0 s) | 1 (0 s) | 1 (0 s) | sinks | sinks | 2 | 2 | 2 | 1 |
| Red Sails brig | 31 | 11 (42 s) | 5 (17 s) | 4 (21 s) | 2 (30 s) | 2 (30 s) | sinks | sinks | 6 | 3 | 3 | 5 |
| Grey frigate | 76 | 26 (105 s) | 12 (46 s) | 9 (56 s) | 2 (30 s) | 3 (60 s) | sinks | sinks | 7 | 3 | 3 | 11 |
| Grey ship of the line | 171 | 57 (235 s) | 26 (105 s) | 19 (126 s) | 2 (30 s) | 4 (90 s) | sinks | 75% | 11 | 3 | 4 | 25 |
| turret ship | 215 | 72 (298 s) | 32 (130 s) | 24 (161 s) | 2 (30 s) | 5 (120 s) | sinks | 67% | 14 | 3 | 4 | 31 |
| ironclad | 295 | 99 (412 s) | 44 (181 s) | 33 (224 s) | 2 (30 s) | 6 (150 s) | sinks | 58% | 19 | 3 | 5 | 43 |
| small Harpooner | 24 → 29 | 10 (38 s) | 5 (17 s) | 4 (21 s) | 2 (30 s) | 2 (30 s) | sinks | sinks | 5 | 3 | 3 | 5 |
| big Harpooner | 39 → 60 | 20 (80 s) | 9 (34 s) | 7 (42 s) | 2 (30 s) | 3 (60 s) | sinks | sinks | 7 | 3 | 3 | 9 |
| great Harpooner | 108 → 233 | 78 (323 s) | 35 (143 s) | 26 (175 s) | 2 (30 s) | 5 (120 s) | sinks | 64% | 15 | 3 | 4 | 34 |

The missile is untouched: every ordinary ship within 22 columns goes down, a boss (the Harpooners among them) loses a quarter.
The glider's bombs are the same shell, so they are weaker too; the glider itself is Flight 01's.

## A conquered Iron City

Once its light is lit, what is left of its three rings are no foes and fire at nothing; the walls' ironclads go to their berth,
fire at nothing and are fired at by nothing of itself. The anchorage squadron, 120 columns east, still fights.

## The Iron City stands before its light comes on

A page opens with the land round her boat worked out and the rest following. It read the first small boat's place, not the
ship she sails: with her frigate at the city and the boat at home the city came 10 s late, its hill bare. It is her ship's
place now (`src/app/main.ts`). And the win waits till the city is worked out and drawn, 20 s at the most (`SIEGE.waits`, `Siege.stands`).

## 4. Ships of every size

`foes/squadrons`: `plan.ts` (the numbers, who sails together), `squadrons.rules.ts`, `squadrons.show.ts`, `squadrons.lines.ts`, five
scenes `war-darts`, `war-gunboats`, `war-firstrate`, `war-cruiser`, `war-battleship`. The ships are Look 10's.

- They sail in from far off after 560 to 780 s of open sea, 110 columns or more from home, the great ones 170. The Iron Fleet's
  mostly within 330 columns of the Iron City, else mostly the Red Sails'. One in three comes a step lighter, so fast ones keep coming.
- Every ball's round lies on the water first; one blow at a time on any ship of hers, on her own never one she could not sail out of.
- 48 columns off without a shot of hers that told, or in a harbour: they turn for home.
- A great ship's salvo waits till every turret that can bear has come round: two rounds bow on, three broadside.
- Turrets, bridge, funnels and masts take hits of their own besides the hull's, and go.

| Ship | Pace | Hits (one gun; a galleon and two frigates; a galleon and four) | Its blow |
| --- | --- | --- | --- |
| dart | 5, weaving | 1; 3; 3 | one shot along its bow, 1.1 s, 4% of a hull |
| gunboat | 4.3, weaving, turns about | 4; 16; 16 | one round, 1.4 s, 6% |
| ship of the line | 2 | 40; 216; 418 | nine rounds in a row, 2.4 s, 22% at the most |
| cruiser | 2.4 | 36; 183; 320 | three rounds, 2.3 s, 26% at the most |
| battleship | 1.6 | 60; 354; 690 | three wide rounds, 3.1 s, 36% at the most; small guns inside 14 columns |

| Strength | Red Sails | Iron Fleet |
| --- | --- | --- |
| 6 | two darts | |
| 9 | three darts | |
| 12 | a gunboat, two darts | two gunboats |
| 20 / 22 | ship of the line, a gunboat, two darts | cruiser, two gunboats |
| 34 | ship of the line, two gunboats, two darts | battleship, two gunboats |
| 46 | | battleship, cruiser, two gunboats |

Gold (`PAY.warships`): dart 180, gunboat 600, ship of the line 6,000, cruiser 7,500, battleship 16,000.

Shared files changed: `src/life/lights/sea/mortar/mortar.rules.ts`, `fighting/town-attack/acting.ts`, `fighting/town-attack/town-attack.show.ts`,
`fighting/foes/helmsman.ts`, `fighting/foes/iron-fleet`, `fighting/wonder-guns`, `src/app/main.ts`, `src/empire/lights/sea/pay.ts`,
`src/empire/lights/fighting/raids.ts`, `fighting/wreckage`, `fighting/siege`, `fighting/wonder-fights/quiet.show.ts`, `sea/missile/missile.rules.ts` (a battleship is a boss to it).
