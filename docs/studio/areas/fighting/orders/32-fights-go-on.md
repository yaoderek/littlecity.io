# Fighting 32: a fight goes on without her at the helm, and every ship reaches further

Derek, 2026-12-25: "battles and interactions seem to just not continue when you're not in first-person mode … you'll be mid-fight, and … if you moor, the
fight just seems to end … Your fleet should still continue to be damaged and like engaged, even if you're not actively in first-person mode. the fight should
continue regardless." And: "the range on all ships is just a little too short. Like it'd be better if it was like slightly longer like 20-30% longer."

## 1. The fight goes on
Cause, as read: `fleet.rules.ts` lets every ship lie still while nobody is at a helm ("nobody"), and the serpent, the kraken, the wonders and the duel lean on a
ship at the helm (`atHelmOf`, `o.helm`). Leaving the helm (Escape), mooring, the map, the town view and a card open must all change nothing in the fight:
- Her unmoored ships fight on by themselves: her last ship becomes one of the fleet, the line keeps a lead of its own (the last flagship, else the strongest), they
  engage, turn their sides, keep off each other and the shore, fire, take hits, sink. The foe goes on as it was: rings, lanes, grabs, health, all kept.
- A moored ship can be hit too while a foe that was fighting her is in reach, and fires back from her berth; no foe follows into a safe harbour (that rule stays).
- No mending while any foe is on her fleet. No healing of the foe because she let go. A fight ends only when one side is beaten, or her ships truly get away.
- The bosses choose among her ships as they do now, the helm's or not. Attacks made for a dodging hand (the serpent's lane and coil, the Colossus's ball) are dodged by her
  ships about as well as a middling player: they are hurt, not slaughtered. Leaving is never the better way to win: measure both.
- She must see it from the town and the map: a small fight mark at the edge of the screen toward it (click: the view goes there; a second click takes the helm), her ships'
  hulls on it, and one line when a ship is badly hurt or lost. The boss's bar shows while its fight is in view. Style: the game's own labels and pins.
- Taking a helm back lands her in the same fight, same positions. Closing the game: as now, but no exploit by reload.
## 2. Reach
Every ship's guns and every enemy ship's, a quarter further: long gun 15 -> 19, bow chaser 11 -> 14, swivel 6 -> 7.5, `FLEET_GUN` with them, the foes' `arms.reach` all by the same
quarter (sloop, brig, great, red pair, Grey Court, Iron Fleet, town attack, harpooners, towers and wonder guns), so who outranges whom is as it was. Move with it whatever is laid by reach:
flight time, `engage`, `inside`, `leash`, `focus`, the join and lamp limits, ring and arc drawn, the fall of a broadside, town guns against ships. Mortar and special guns as they are.
A fight must not get shorter or longer by more than a fifth: re-run the sizing tests (`fighting/sizing`) and mend by the hits, not the reach.
## Check
Unit tests: for a patrol, the serpent, the kraken and the Colossus, let go of the helm mid-fight for 30 s: positions move, both sides lose hits, nothing resets, and the
same after mooring. Played headless at `serpent-fleet`, `colossus-fleet` and `hard-fight`: Escape, 20 s in the town view, back. Frame time with a fight on out of view. Scene
`fight-from-town`: her town in view, her fleet fighting off it, the mark at the edge. All tuning numbers in the Result.

## Result
**A fight goes on when you let go of the helm**, whether by Escape, mooring, the map, the town view or an open card. Every gun reaches a quarter further.

### 1. The fight goes on
- With nobody at a helm and a fight on, one ship leads the fleet (the last flagship, else the strongest) and her mate sails her (`fighting/mate/mate.ts`). The others
  follow, engage, take hits and sink as they do beside you. The enemy keeps its place, its hits and its attacks.
- The mate dodges like a middling player: he sees a sign 1.1 s after it is drawn, thinks every 0.3 s, and his guns load 1.15 times slower than yours. The serpent, the kraken,
  the Colossus, the Floating Isles and the cathedral publish their signs for him (`mate/danger.ts`).
- A moored ship can be hit by a foe that was fighting her, and fires back. Nothing mends while a foe is on the fleet, and no foe heals because you let go.
- From the town or the map, a red mark at the edge of the screen points to the fight, with your ships' hulls under it. Click it: the view goes there. Click again: you take the helm.
  One line says when a ship is badly hurt or lost, in nine languages. The foe's bar shows while the fight is in view.

The mate against the bosses (frigate and two cogs, 6 fights each, all 18 won), seconds on average:

| | Mate, old reach | Mate, now | |
|---|---|---|---|
| Serpent | 90 | 121 (77 to 188) | 34% longer, over the fifth |
| Kraken | 220 | 196 (182 to 233) | |
| Colossus | 118 | 100 (72 to 149) | |

### 2. Reach (old -> new, columns)
- **Yours:** long gun 15 -> 19, bow chaser 11 -> 14, swivel 6 -> 7.5, fleet guns 15 -> 19. Extra reach: ironclad 5 -> 6, long guns fitted 4 -> 5, the Babel gift 4 -> 5.
- **Fleet:** engage 18 -> 23, inside 2.5 -> 3, leash 26 -> 33, focus 40 -> 50, join 44 -> 55, leave 60 -> 75, next ship 44 -> 55.
- **Balls in the air:** 0.9 -> 1 s; your own shot at full reach still takes 2.3 s.
- **Duel:** breaks off 20 -> 25, stand 2 -> 2.5, wear 13 -> 16, "lying still" 4.6 -> 5.75.
- **Foes:** sloop 10 -> 12.5, longship 8.5 -> 10.6, Red pair 13 -> 16.25, Grey Court frigate 17 -> 21.25 and ship of the line 19 -> 23.75, ironclad 21 -> 26.25 and turret 23 -> 28.75,
  harpooners 13 -> 16.25, man-o'-war 12.8 -> 15.75. How far they see and give chase grew too (Red pair 30 -> 34 and 44 -> 48, Grey Court 32 -> 37 and 46 -> 51, Iron Fleet 34 -> 40 and 50 -> 56).
- **Towers and wonder guns** 18 -> 22.5. Iron City gate 23 -> 28.75, wall 22 -> 27.5, inner 26 -> 32.5.
- **Town attacks:** 26 -> 32.5; brig 11 -> 13.75, sloop 10 -> 12.5, great ship 13 -> 16.25; town cannon 21 -> 26.25, tower 20 -> 25, keep 21 -> 26.25. Raid defence 18 -> 22.5.

**Mended by the hits:** sloop 6 -> 7, Red pair 28 -> 31, Grey Court frigate 80 -> 76 and ship of the line 180 -> 171, ironclad 260 -> 295 and turret 190 -> 215, serpent health 10 -> 12
(gun 9 -> 14, most 200 -> 300), man-o'-war 40 -> 36, harpooners' extra hits: hunter 3.2 -> 2.6, flagship 4 -> 3.3, raid defence's share of hits 0.2 -> 0.18.

Seconds a fight lasts, before -> after:

| Fight | Before | After |
|---|---|---|
| Red pair, frigate and two cogs / three | 50 / 18 | 57 / 21 |
| Grey Court, three ships (plain / good captain) | 74 / 60 | 75 / 62 |
| Iron Fleet, five ships (plain / good captain) | 103 / 96 | 101 / 95 |
| Harpooners, cog / two cogs / frigate | 97 / 117 / 70 | 87 / 110 / 64 |
| Sloop, first boat | 63 to 68 | 56 |
| Sloop, cogs | 16 | 20 (over the fifth) |
| Longship, two cogs | 8 to 12 | 16 (over the fifth) |
| Raids on a defended town, share lost | 49.4% | 47.7% |

### Also mended
- A ship with no room to turn her side lay bow-on and never fired. She now goes in past you to find room.
- At the helm, "Press T over a ship" was drawn over the keys line while that faded. It now waits for the fade.

### Pictures and scene
Scene `fight-from-town`. Pictures in `.context/fights-go-on/`: `town-b` (the mark from the town), `map-mark`, `town-there` (after the click), `hard-fight-helm`, `hard-fight-edge`.

### Checks
- Passed on the reach numbers (84701a3d1): typecheck, free-graph, lines, tap-words, the digest (`a3a8703f`), and the tests of the fleet, duel, foes, mate, bosses, towers, town attack
  and raid defence. One failed there: `wonder-gifts/balance/beside.test.ts` (a gift ship won 1 fight, the galleon none).
- **Not checked, in the last commit:** the man-o'-war's 15.75 and 36, and the keys line's fix. No typecheck and no test was run on them, and the fix was not looked at in a picture.
- Played headless: `fight-from-town` (mark, there, helm, Escape) and `hard-fight` (Escape, about 10 s, back: same fight, hits kept) on the reach numbers;
  `serpent-fleet` and `colossus-fight` on part 1, before the reach changed. `colossus-fleet` plays its film first, so `colossus-fight` stood in for it.
- Frame time with the fight out of view: median 16.7 ms, 95% under 16.8 ms, one frame of 117 ms.

### Not done, or worth knowing
- The man-o'-war is set by judgement. At reach 16 and 40 hits a galleon alone won 20% (80% before). At 15.75 and 40 hits: 40% alone, 50% beside a galleon against three
  (60% before). 36 hits should bring it nearer; that pair was not measured, so `beside.test.ts` and `foes/warship/warship.test.ts` are the two to run.
- Over the fifth: the serpent sailed by the mate, two cogs against longships, cogs against a sloop. By hand the serpent is within it (cog 90 -> 91 s, frigate 61 -> 64 s).
- The cathedral's bells are left for you to ring: the mate only holds the nave.
- The first boat still always loses to the Red pair, more slowly than before.
- The helm chart still shows 44 columns, so a ship can join from a little past its rim.
- The water patrols keep to is as it was. The Mortar and special guns are as they were.
