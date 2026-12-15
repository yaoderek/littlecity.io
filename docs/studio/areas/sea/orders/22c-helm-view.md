# Sea 22c: the helm's view for a big ship, and the quay's tags

Fix card after Sea 22b. At `ready=pathfinder` the helm camera sat so close that her mast filled the middle of the
screen; the galleon and the frigate the same. In `ready=hulls` two "Take the helm" tags showed at once (one with a
wheel, one plain), and the galleon and the frigate lay drawn into each other.

## Result

Done on `studio/sea/22c-helm-view`.

- **The helm's view by her size** (`src/empire/jobs/helm.ts`, `src/empire/voyage/sailing.ts`)
  - New `mastheadOf(kind)` in sailing.ts: her tallest mast head, from the drawn rig (null for the first boat and the dinghy).
  - New `helmSize(kind)` in helm.ts: how far she is seen from, by her hull's length (`hullOf`) against the first boat's and her masthead's height (`BIG = { long: 1.3, top: 2.2, rise: 15 }`). The first boat and the dinghy are exactly 1, so their view is unchanged. The pathfinder, galleon and frigate are about 2.
  - The chase eye's distance, its side step and the look point's height all scale with that size. Big ships are seen from up to 15° steeper. The size eases in over half a second when she changes ship, and never moves the camera by itself otherwise.
  - Scroll zoom multiplies the scaled distance, so its range scales with her too.
  - The mouse aim still sits `TILT.ahead` past her bow, measured from half her real length, so the gun's aim stays inside the long gun's reach of 12.
  - Pictures: `pathfinder-helm.png`, `galleon-helm.png` (`colossus-last-gun`), `frigate-helm.png` (`frigate-duel`). In each, her whole hull and masts sit in the lower third, with the sea ahead and the edge of her lit circle in view. The frigate's foe is shown whole ahead.
  - `first-boat-helm.png` (`fleet`, night): the same view as before.
- **One tag per ship** (`src/life/lights/fighting/fleet/pier-helm.ts`, `src/life/lights/sea/start.ts`)
  - The second tag was the first boat's wheel bubble (`wheelB` in sea/start.ts). It showed all the time while her ships' tags showed under the pointer.
  - PierHelms now counts the first boat as one more hull under the pointer (`firstBoatTag()`). While ships of hers are tagged, her wheel shows only while she is the one under the pointer. With no ships it is as before.
  - Pictures: `hulls.png` shows no tag without a pointer; `hulls-hover.png` shows one tag, with the wheel icon, over the pointed ship.
- **Room for big hulls** (`src/life/lights/ships/fleet.system.ts`, `harbour.ts`)
  - `harbourLies` takes a `gap`. New `berthGap(kind)`: a hull longer than a cog keeps APART (1.5) at a berth, at the yard or the quay; a cog keeps LIE_GAP as before.
  - **Not fully met in `ready=hulls`.** The galleon and the frigate are now 0.96 apart by their rules' hulls (it was about 0.6).
    - The cause: the docks yard's lit water has no place 1.5 clear of everything for the fourth ship. Of about 1,700 places within 16 columns, about 900 are in the mist, 700 touch land or the pier, and the 90 left are all too close.
    - So `apart()` returns the slot as it was. `clearMooring` then nudges her out of the pier and turns her to -120°.
    - I tried taking the roomiest place instead. It put the pathfinder 0.45 from the cog and piled three ships together, so I took it out.
- **Checks**
  - The Free digest is still `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.
  - eslint on the six changed files and `tsc --noEmit` are clean.
  - vitest: `src/empire/jobs/helm.test.ts` (with a new helmSize test), `src/life/lights/ships` and `pier-helm.test.ts`. 47 pass.
  - No save fields changed, so old saves load as before. No new player text.
- **Traps**
  - On touch the fight view (`fight-view.ts`) is the view, not the helm's eye. This card scales only the helm's eye.
  - The hulls scene settles in this order: cog, galleon (quay berth), pathfinder, frigate (quay slot 3).

### Asks

- helm.ts and sailing.ts belong to Voyage and were touched for this card; start.ts is Sea's own file.
- A big ship's view is about 60° steep, so the gun's aim stays in reach. If the director wants it flatter, the aim needs its own reach first.
- The 1.5 room at the docks yard needs a follow-up. Options: let `apart()` try other headings or search further along the lit shore, or have a fourth big ship lie at the quay away from the yard.
