# Fighting 44: the Firecracker, a ship that shoots rockets

Derek, 2026-12-27: "add a new ship like firecracker htat shoots rockets much like the submarine now". Derek loves flying things: "i love this flying experience its so fucking fun".

## What she is
A new ship for the middle of the game, between the frigate and the galleon. Her weapon is the firework rocket, used as the submarine uses its missile: a click at the helm launches one and she flies it herself (WASD, a click bursts it), then she is back at the helm.
- **Look:** a low, broad ship painted red and gold, a fan of rocket tubes on her deck that tilts toward where she looks, paper lanterns, a short mast aft. Known at once from far off and on her card. Tubes stand empty as they are fired and fill again.
- **Her rockets:** her own, free, a rack of five that fills by itself, one about every eight seconds. The bought ones (V) stay for every other ship. The next can be launched the moment the last has burst: fast and playful, never a wait after each.
- **What they do:** the rocket there is, somewhat stronger from her tubes: a ship is hurt badly, a lookout loses its top, small towers and buildings break. Clearly less than the missile; no monument falls to one.
- **While she flies one** her ship keeps her way and her fleet fights on. Hit or sunk meanwhile: as the glider does it.
- **In the fleet, not steered:** she sends rockets by herself at what the fleet fights, high arcs that burst in colours. A real help, not the whole fight.
- **By night** she is a festival. Over her own town a rocket still hurts nothing.

## Rules
In the shipyard's one list, the Fleet, the map, the ship card, the Shop's fittings and the prepared fleets, as every ship is. Start from: unlock 6,000 and build 2,000 gold, 140 Blocks, a minute on the slip; run the economy model once, for she must not stop anybody buying a galleon.
`SHIP_KINDS` is saved: only add, and an older save opens unchanged. No new flying: the pilot there is. Nine languages. Free digest the same. Few tests.
Scenes: `firecracker` (at her helm, a lookout and two raiders near), `firecracker-night`, `firecracker-fleet` (she fights by herself).

## Result (2026-12-27)
- `sea/boats/firecracker.ts` is her row in the ships' table: unlock 6,000, build 2,000 gold and 140 Blocks, a frigate's hull (10 hits).
  Her `guns: 3` is only her weight in a fleet; she has no cannon, so no shot, chain or swivel fits her (`gear.ts` `fitsKind`).
- Click at the helm: a rocket, flown as the bought one; a click bursts it, the next goes at once. Five tubes, one filled every
  8 seconds (`sea/firecracker/rack.rules.ts`); the "guns" upgrade gives one more tube. The bought rocket (V) is not for her.
- Her ship keeps her way while she flies (`jobs/helm.ts` `keepsWay`); R does not change ships while anything is flown.
- In the fleet she sends rockets by herself, high arcs, a smaller shell (`fleet.rules.ts` `FLEET_ROCKET`).
- The fan is drawn live (`firecracker.show.ts`), so she stands on the slip without it.
- Economy model, once: bought first of all, she puts the galleon from 2.1 h to 2.6 h and the ironclad from 4.9 h to 5.3 h; nothing is blocked.
- Shared files changed: `jobs/helm.ts`, `sea/start.ts`, `sea/missile/pilot.ts`, `sea/glider/aloft.ts`, `sea/firework/*`, `sea/touch/*`,
  `fighting/fleet/*`, `duel.show.ts`, `ships/fleet.system.ts`, `ui/lights/dock.ts`, `ships.lines.ts`, `berths.fact.ts`,
  `ships.vocab.ts`, `tools/ships/pictures.main.ts` (her fan in the shop's picture).
- Not checked: the sounds by ear, a real phone, a hand on the mouse, her being built on the slip.
