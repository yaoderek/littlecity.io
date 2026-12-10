# Town (Stage 1) — running note

Branch `lights/1-town` (worktree `wt-lights-1-town`). Owns `src/life/lights/**`, `src/parts/lights/**`.
Every system begins `const empire = empireOf(ctx.stage); if (!empire) return;` (`src/life/lights/empire.ts`:
the empire given with `useEmpire`, else one attached through src/empire/stage.ts that has `ripe()` and
`gather()`; never the lattice build's). Reads the real `Empire` (`src/empire/lights-api.ts`, merged from
`lights/1-rules` at "Stage 1: the rules' first cut").
Pictures: `.context/lights-1-town/` (`tools/turn.sh gpu node src/life/lights/testing/look.mjs <landfall|gold|settlers|rest>`:
`?empire=new&seed=7` at 1440×900 with a fake empire for the town alone).

## Done (all seven units; 28 life tests in `src/life/lights/*.test.ts`)

1. **Landfall** (`landfall.system.ts`, `parts/lights/landfall.ts`): the wreck aground where the cove
   meets the land, bow to the fire, mast snapped, the 8 blocks as timbers and crates on the sand beside
   it, 3–5 settlers by it. A block spent: a settler carries a timber or crate from the pile to where the
   block landed (`blockLanded`). The first house: bundles carried to it, in and out of its door. Night
   (the sky, or `Empire.night` passing in chapter 1): a settler lights the fire, the rest sit and stand
   round it; by day it burns low with a thread of smoke. Morning after the night at the fire: they go in
   at the house. A save past chapter 1: wreck and fire only.
2. **Gold rising** (`gold.system.ts`): `earned` → a door-sized gold coin rises and flies to the gold count
   (`setCoinTarget`); one sets off a second at most (0.6 on a phone), a building's waiting coins merge;
   `away` → one capped shower. `riseTo`/`coinUpAt` for everything else that flies to a count (block cards
   to the Blocks count, `setBlocksTarget`).
3. **Settlers arriving** (`settlers.system.ts`): `settlers` → a skiff under sail from 30 columns out (a
   straight run of open water) to the landing's shore beside the cove; people step off over the bow with
   bundles and walk the town's ways to the homes' doors (spread over the houses) and go in; the skiff backs
   off, turns and sails back out. Two at sea at once at most; 6 people drawn per skiff (4 phone, 3 rough).
4. **Ripe bubbles and gathering** (`ripe.system.ts`): a bobbing card bubble per `ripe()` (golden: gold and
   glinting); `tapAt` → `gather(key, 'tap')`; residents claimed through the board (the town's chains) do
   the work where it grows, then carry the goods stop by stop with `carried(id, stop)` at each; the pay
   rises at the end; estimated wait over 10 s → a first coin as the work begins. Nobody free (or no board):
   the stops are told at a walk's pace and the pay still rises. 3 gatherings at once (2 phone, 1 rough), the
   rest show an hourglass.
5. **Discovery** (`discovery.system.ts`): `discovered` → the plain unlock pop and stars at twice the size, a
   ring of big gold stars turning over the building, the name (`labelsOn(stage)`: entry + world point, 3 s),
   block cards to the tray, big coins and then the stars to the gold count. One at a time.
6. **The flag** (`flag.system.ts`, `parts/lights/flag.ts`): a Flag placed in an empire (not one standing when
   the empire was first seen) is lifted out of sight and stands as its own bare pole, banner furled at the
   foot; residents gather in a ring; the banner runs up hand over hand (6 s); at the top the Flag itself
   takes over in the same frame; hats fly up and come down, everybody cheers, then home.
7. **Happy and unhappy** (`mood.system.ts`): over 70 (off under 66) the crowd strolls (pace ×0.82) and
   lingers (×1.7), bunting unrolls across the street between facing houses near the middle; under 35 (off
   over 39) the crowd hurries (×1.4) and does not linger (×0.25), and house shutters swing shut (open again
   later, folded back on the wall). Caps: bunting 6/4/2, shutters 60/30/0.

## What others must wire (asks)

- **Interface**: draw the discovery's name: `labelsOn(view.stage)` from `src/life/lights/discovery.system.ts`
  gives `{ entry, x, y, z, age, life }` (newest last); show `t(entry's name)` beside the world point for
  `life` seconds (the plain game's unlock words in `src/ui/unlock.ts` are the look to copy).
- **Interface**: `tapAt`, `setCoinTarget`, `setBlocksTarget` are in `src/life/lights/taps.ts` (not the
  retired `src/life/empire/taps.ts`); `useEmpire` and `setLanding` in `src/life/lights/empire.ts`.
- **Shell**: a new empire opens at dusk; the town lights the fire when night falls (the sky or `Empire.night`).
- **Retired lattice systems** (`src/life/empire/**`): they call the old EmpireStage on whatever
  src/empire/stage.ts holds; keep the new Empire out of it (`useEmpire`) until they are deleted.

## Changed outside my folders

- `src/life/people/crowd.ts`: `Crowd.mood` (`{ pace, linger }`, 1 and 1 unless the mood system sets it),
  applied to walking speed and to how long people stay at a haunt. Marked `// Lights: Crowd.mood`.

## Pictures looked at (`.context/lights-1-town/`)

landfall-0..2 (ashore by day, bundles to the first house, round the fire at night); gold-0..2 (a coin
rising, from the whole clearing); settlers-0..2 (skiff in, stepping off, walking home and the skiff going
back); rest-0..1 (ripe bubbles; the wheat gathered), rest-2..3 (discovery), rest-4..6 (the flag: bare pole,
banner running up, the Flag at the top), rest-7 (bunting), rest-8 (shutters shut).

## Not done / next

- The flag ceremony is tested without a board (it goes up after a moment); in the page five residents
  were seen walking to the ring, but in the look's frames few stood round the pole by the time the banner
  rose, and the hats were not caught in a frame: the gathering wants a longer look.
- The gathering's people were not caught working in a frame either (the look's "field" became a court). Children playing and stopping to talk come from the crowd's own haunts and talks,
  lengthened by the mood; there is no separate play or talk scene.
- Bunting and shutters are dropped and remade only as the town changes; strings up stay up while unrolled.
