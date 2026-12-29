# Fighting 52: the last battle, acts 1 to 3

The order is `docs/studio/areas/wonders/orders/03-the-last-battle.md`. Code: `src/life/lights/fighting/last-battle/`. Every place is read from World's plan (`wonders/great-lighthouse.plan.ts`), never copied.

## Result of piece 1: the wall

**The save.** Its own bag, `last-battle`: every gun and gate broken by the plan's names, what each gate has taken, how many of the wall's fleets are sunk, the farthest act. Nothing in it is ever undone. What stands again in the world though it is in the bag (the ring laid anew by a later plan) is taken out quietly.

**The guns** (`last-guns.ts`). Each work of the ring is a guarded box of its own. They sleep till a ship of hers is near; all their crews take turns, so one shot at a time is told. Strikes: a citadel's gun 44, a bastion's 28, an inner bastion's 60.

**The fleets** (`WAVES`). The Red Sails', the Grey Court's, the Iron Fleet's: one at a time, from past the edge of her picture, in line round the wall, till sunk or she is gone. They are the squadrons and the navy there were (`warships.send`, `navy.lay`). While she is at the ring nothing else is dealt: no other squadron, kraken, storm or sight (`claimSea`, `mate/danger.ts`).

**A gate** (`gate.ts`) falls three ways: her guns, once its two citadels are silent (420 strikes); a mortar, whatever still fires; one bomb from a plane on its winch house. A missile bites it and no more. It cracks and groans at once, goes over into the field in one fall some four seconds later, and its dust rolls out over the water.

**Command** passes to the next of her fleet by the rule there was (`fighting/command`). All sunk: home.

**The light** is lit at the tower's foot (`AROUND_GREAT`), once a gate is down. Pieces 2 and 3 put the field and the inner ring between.

**Numbers** (`last-battle.test.ts`, a middling captain, equipment at 3): the fleet is sunk at the wall at first, and gets through it on a later sortie, after 10 to 25 minutes of fighting. Four galleons do not pass.

Scene: `last-wall` (`&at=`, `&off=`: where she lies; `&broken=citadel-195,…`; `&fleet=galleon,galleon`). Tool: `tools/last-look.mjs`.

## Next

Piece 2: the drowned field. Piece 3: the inner ring and the shield.
