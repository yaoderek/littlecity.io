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
