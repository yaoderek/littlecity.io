# Fighting 46: the great sieges are fair

From the director, 2026-12-27, after Platform 37 played the far fights by script. The Iron City stays the hardest fight in the game, but a good fleet of four upgraded ships played well can win it in two or three visits, and each visit visibly gets further: what is broken stays broken, and the Missions say how far. The ironclads come out in pairs, the second when the first is sunk or the gate has fallen. No storm, patrol, raider or sloop from outside joins a siege once it has begun, at any of the great places. The siege's row stands first. No fishing or shopping hints while anyone shoots. The first fights stay as they are. Measured before and after with `tools/hunt-fight.mjs`: the same fleets, three runs each, played plainly and with one turn back to mend.

## How it works

- **A siege** (`fighting/siege/siege.rules.ts`) begins when a ship of hers comes within 34 columns of the edge of a guarded wonder whose light is dark, and is over when the light is lit or she has been 62 columns off for 6 seconds. While it lasts:
  - the Grey Court's patrols, the Red Sails' pairs and the Iron Fleet's other squadron that are not fighting her already see nothing, hold their fire and sail home; lookouts cannot call them;
  - sloops, longships and harpooners that were not at her as it began lie still and hold their fire (`holdFoes` in `foes.ts`);
  - one she strikes five times fights back, its mates with it (a stray ball of a broadside rouses nobody);
  - another place's guns that stand in the siege's water (Cinder Point's, by the Star Fortress) hold their fire once a gun of the great place is down, unless she comes within 9 columns of them or breaks one;
  - a squadron that has seen her but does not have her within its guns' reach as the siege begins turns away (`breaksOff`);
  - no storm gathers, one gathering goes, one over her blows itself out in 6 seconds.
- **The ironclads** (`iron-fleet.rules.ts`, the walls' squadron): one pair out, the other at its berth under the east wall. The next pair puts out when none of the last is left in the line or, once the gate has fallen, as soon as one of it is beaten: never more than three at her at once. (The gate can fall in 15 seconds, and all four at once after it was what sank her.) Their hulls are half of their kind's. They do not fire over the city's wall at a ship in the lagoon (she could not answer): the gate fallen, they steam in through it after her (`foes/iron-fleet/by-gate.ts`), so inside it is their guns against hers. They follow her to 84 columns of the city's middle and then let her go and hold their fire, unless she has struck one in the last 8 seconds. No fifth ship comes against a strong fleet any more. One beaten home is mended by half at the most.
- **The Missions**: a siege's own row stands before all others at the helm. Away from the Iron City its row tells the whole count (gate, ironclads, inner ring); leaving any great place, the count is said once.
- **Quiet**: fishing and shop rows and lines wait till the fight is over. The storm's direction line changes every 8 seconds at the most.
