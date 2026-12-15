# Sea 22b: the yard's scenes, seen by the director

Fix card after Sea 22. The director looked at the yard's prepared scenes. `ready=yard` could not buy the big two.
Idle ships at a yard were drawn into each other, with their "Take the helm" tags in a pile. `ready=pathfinder`
opened at night. Check `ready=frigate-duel` opens on the fight.

## Result

Done on `studio/sea/22b-yard-scenes`.

- **`ready=yard`** (`src/life/lights/ships/scenes/yard.scene.ts`)
  - The scene now starts `from: 'shipyard'` (chapter 5's yard of pieces).
  - It stands a Lighthouse by the slip's land end, so the water out along the slip is lit and the mist's gate lets
    the slip be laid on. Then it lays dock pairs out to a slip of 12 (`LONG_SLIP`), as a player does.
  - With 5,000 gold, the card opens with all five rows open: skiff, pathfinder, cog, galleon and frigate.
  - The rules agree: they report the yard's slip as 12.
- **The card and the rules agreed on the slip** (`start.ts`)
  - For a yard of pieces, the card's `slip` now reports the rules' count, `floor(n/6)*6`.
  - Before, a drawn slip of 10 showed the galleon and frigate as buildable while the rules refused them.
- **Idle hulls apart, in the game** (`fleet.system.ts`)
  - A yard or quay slot, the fleet rules' mooring, and a mooring moved out of something built now all pass through
    `apart`. It looks round, ring by ring, for lit, clear water at least `APART` (1.5) from every other hull: sisters,
    the first boat, other craft, and the quay's own places.
  - `othersOf` was taken out of `berthAt` to share that list. Berths alongside a pier keep the harbour's own
    `LIE_GAP` (0.5), which is unchanged and tested.
  - **Bug found and fixed:** a ship whose first mooring was moved out of something built glided from the world's
    corner (0,0) and was held there by keep-off forever. In `hulls` the frigate was never seen. The glide now starts
    only from where she was really drawn.
- **"Take the helm" tags** (`pier-helm.ts`, `fleet.show.ts`)
  - The tags stood over the fleet rules' moorings, spots 3 apart round the home pier, so they piled up over nobody's
    ship. They now use where the Ships owner draws each ship (`asDrawn`).
  - Only the ship under the pointer shows her tag, over her own masthead (`pointedAt`, tested). Her hover area is
    her hull up through her tag, so the pointer can reach the tag.
  - This matches "hover shows what is clickable" and reads cleanly with four ships side by side.
- **`ready=pathfinder`** opens by day (`byDay` in `yard-kit.ts`, set in `up`), at her helm in open sea. Her clear
  water stands blue against the warm mist.
- **`ready=frigate-duel`** was checked and is unchanged: it opens by day at the frigate's helm, with the man-o'-war
  in view and red rings round her and round the frigate.

Pictures at 1440 × 900, 1x, in `.context/sea-22b/`:
- `yard-card.png`
- `hulls.png` (pointer on the frigate)
- `hulls-hover-cog.png`
- `hulls-hover-frigate.png`
- `pathfinder-helm.png`
- `frigate-duel.png`

Checks:
- eslint is clean on the changed files, and `tsc --noEmit` passes.
- vitest, unit project: `src/ui/lights/shipyard.test.ts`, `src/life/lights/ships`, `src/app/ready/scene.test.ts`
  and `src/life/lights/fighting/fleet/pier-helm.test.ts`. 16 files and 114 tests passed.
- The whole `fighting/fleet` folder runs past four minutes, so it was not run.
- The Free digest is unchanged: 78d81893f0ac28b8e2fbbaa8dc179c134e945fb1.
- No new player text. Old saves are untouched (nothing new is saved).

Traps:
- `field.clear` means lit by a light, not just explored, so sweeping the mist does not open water to building.
- Ready scenes cannot set the sky in `make`, because `readyScene` overwrites it. Set it in `up` with
  `lc.signals.setPhase`.

Asks:
- `ready=hulls` still uses the docks yard (`from: 'launch'`, slip 6), with the big two written in. The galleon at
  her berth and the frigate lie close by design (about 0.6 apart as drawn), but they do not overlap.
- The hover-only tag needs a pointer. On touch it shows after a tap on the ship.
