# Fighting 46: the great sieges are fair

From the director, 2026-12-27, after Platform 37 played the far fights by script. The Iron City stays the hardest fight in the game, but a good fleet of four upgraded ships played well can win it in two or three visits, and each visit visibly gets further: what is broken stays broken, and the Missions say how far. The ironclads come out in pairs, the second when the first is sunk or the gate has fallen. No storm, patrol, raider or sloop from outside joins a siege once it has begun, at any of the great places. The siege's row stands first. No fishing or shopping hints while anyone shoots. The first fights stay as they are. Measured before and after with `tools/hunt-fight.mjs`: the same fleets, three runs each, played plainly and with one turn back to mend.

## How it works

- **A siege** (`fighting/siege/siege.rules.ts`) begins when a ship of hers comes within 34 columns of the edge of a guarded wonder whose light is dark, and is over when the light is lit or she has been 62 columns off for 6 seconds. While it lasts:
  - the Grey Court's patrols, the Red Sails' pairs and the Iron Fleet's other squadron that are not fighting her already see nothing, hold their fire and sail home; lookouts cannot call them;
  - sloops, longships and harpooners that were not at her as it began lie still and hold their fire (`holdFoes` in `foes.ts`);
  - one she strikes five times fights back, its mates with it (a stray ball of a broadside rouses nobody), and her fleet's own gunners leave alone what keeps out (`keptOut`), an ironclad behind the wall too, unless she picks it;
  - another place's guns that stand in the siege's water (Cinder Point's, by the Star Fortress) hold their fire once a gun of the great place is down, unless she comes within 9 columns of them or breaks one;
  - a squadron that has seen her but does not have her within its guns' reach as the siege begins turns away (`breaksOff`);
  - no storm gathers, one gathering goes, one over her blows itself out in 6 seconds.
- **The ironclads** (`iron-fleet.rules.ts`, the walls' squadron): one pair out, the other at its berth under the east wall. The next pair puts out when none of the last is left in the line or, once the gate has fallen, as soon as one of it is beaten: never more than three at her at once. (The gate can fall in 15 seconds, and all four at once after it was what sank her.) Their hulls are half of their kind's, they take a quarter longer to lay and load, and each ball of theirs does one hit less (`FLEET.lighter`, `slower`). They do not fire over the city's wall at a ship in the lagoon (she could not answer): the gate fallen, they steam in through it after her (`foes/iron-fleet/by-gate.ts`), so inside it is their guns against hers. They follow her to 84 columns of the city's middle and then let her go and hold their fire, unless she has struck one in the last 8 seconds. No fifth ship comes against a strong fleet any more. One beaten home is mended by half at the most.
- **The Missions**: a siege's own row stands before all others at the helm. Away from the Iron City its row tells the whole count (gate, ironclads, inner ring); leaving any great place, the count is said once.
- **Quiet**: fishing and shop rows and lines wait till the fight is over. The storm's direction line changes every 8 seconds at the most.

## Result

(The "Before" column below was played on 1e8264d1d, older than the baseline: it is being played again.)

Played by `tools/hunt-fight.mjs`, the same hand and the same fleets before (3e7bc4c4c) and after: the Iron City with a frigate, a galleon, a frigate and a galleon (Hull 3, Guns 3), the Star Fortress with a frigate, a galleon and a frigate. "Won" is the place's own guns all silenced, so its light can be lit. "One turn back": at a third of the helm's ship's hull or half the fleet's, she sails out, what is left is made whole, and she comes again; ships sunk stay sunk.

| | Before | After |
|---|---|---|
| Iron City, played plainly | won 3 of 3 in one visit, at 152 to 170 s, with 1, 1 and 2 ships left; no ironclad sunk | won 1 of 3, at 210 s, with 2 battered ships left and 2 ironclads sunk; lost at 132 and 152 s with 1 and 3 of the ring's 8 guns left |
| Iron City, one turn back | won 0 of 3 (one never got out again); 4, 6 and 6 of the ring left | won 3 of 3 on the second visit, at 253 to 482 s, with 1, 3 and 1 ships left; 1 or 2 ironclads sunk |
| Iron City, up to two turns back | not played | won 2 of 2, on the second visit (in one the script never got out of the lagoon, and mended there slowly) |
| Iron City, who else came | the storm at 20 s in 6 of 6, the Grey Court's patrol in 2 | nobody, no storm |
| Star Fortress, played plainly | won 2 of 3, with 1 and 2 ships left | won 3 of 3, with 2 ships left each time |
| Star Fortress, one turn back | won 0 of 3 (in one the script stood off till its time was up) | won 3 of 3 on the second visit, with 3, 3 and 1 ships left |
| Star Fortress, who else came | the Red Sails' pair at 6 s in 6 of 6, Cinder Point's guns and its sloop in 6, others in 2 | nobody |

The Star Fortress's runs are of 15312303b; what changed after it is the walls' ironclads only.

Seen and left alone: in the Iron City's lagoon the camera often stands outside the wall and hides her own ship; the Sea Wall and the wonders with fights of their own have the siege's rules but were not played.

Shared files changed: `src/empire/lights/fighting/foes.ts` (`holdFoes`, `FoeArms.turns`), `src/life/lights/todo.ts` (`siege`), `fighting/duel/duel.rules.ts` (guns and ships with the same `turns` fire one after another), `fighting/fleet/fleet.rules.ts` (`keptOut`), `fighting/helm-missions`, `fighting/foes/grey-navy`, `fighting/foes/red-pair`, `sea/hostile/rough-sea`, `sea/fishing/fishing.show.ts`, `sea/shop/shop.show.ts`.
