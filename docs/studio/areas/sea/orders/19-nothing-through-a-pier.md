# 19 nothing through a pier            (fix, rules with a headless check; the director looks after the merge)
Model: Opus   Branch: studio/sea/19-nothing-through-a-pier   From: lights/main at 031e37ef or later
Starts: now. Browser: no. About 90 turns: stop at 105 whatever is left, with the Result written.

## Why (Derek, 2026-12-13, playing)
"Boats are still clipping through ports. This is a massive problem. This is unacceptable." Sea 14 and 18
made hulls solid against each other; nothing has made what she builds on the water solid to every craft.

## What the player gets
No boat, hers or anyone's, ever passes through anything built on or over the water: a Dock, a pier, a
harbour, a shipyard, a quay, a container port, a bridge's footing, the wreck.

## Done when
1. **Find every way through.** List every craft that moves on the water (her helm in each craft, her ships
   on routes, joining and mooring, the tow of Sea 16, the trader's cog, foes and prizes, the duel, the
   skiff's own voyage, the Battle flagship, the salvage) and, for each, what it treats as solid today. Then
   list what is built over water and is not in that solid: note especially pieces above the water's level
   (`solidOf` in `src/empire/voyage/voyage.ts` takes only blocks at y 0, from `atSeaOf` in
   `src/life/lights/sea/start.ts`), pieces built after the voyage last rebuilt its mask, and anything a
   route was laid through. Write it at the top of the Result before changing code.
2. **One solid for all.** One function says what is solid on the water: land, every block of hers standing
   in water at any height, structures of the towns and the world on the water, wrecks. Every craft in line 1
   uses it (rebuilt when she builds or removes). Routes and berths are laid round it: a berth is never inside
   it. Tests for each craft.
3. **A headless check.** A test that builds piers, a harbour and a shipyard across the water on seeds 7 and
   12 (and the prepared scenes `boat-mend`, `goods`, `fleet`, `voyage`), runs every craft for long enough to
   pass them (sped clock), and fails if any craft's hull rectangle ever overlaps a solid cell. It fails on
   today's trunk (say by how much) and passes after.
4. Old saves load: a ship saved inside a pier is moved out to the nearest open water on load. Targeted tests
   (`src/empire/voyage`, `src/empire/lights/sea`, `src/life/lights/sea`, the fighting files you touch),
   typecheck and eslint on your files, the Free build line unchanged
   (`78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`).

Lines 1 to 3 are the order.

## Yours to touch
`src/empire/voyage/**`, `src/empire/lights/sea/**`, `src/life/lights/sea/**` (not the rough-water warning:
Sea 20 is in `voyage.ts`'s `taking` and the helm's message: keep to the solid), the towns' and fighting's
craft movers where they must read the solid (the smallest change, each said in the Result).

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/sea.md` (top). The Results of `14-hulls-are-solid.md` and
`18-every-craft-keeps-off-every-other.md`.

## Not in this order
Craft against craft (Sea 18). How piers look.

## Result   (the builder fills this in, then stops)

### Line 1: every way through (written before any code, from the trunk at 455b806b)

What is solid today. The voyage's `solidOf` (src/empire/voyage/voyage.ts) marks land (terrain height > 0), the
world's last EDGE columns, a disc round each wreck find, and the columns `atSea` hands it. `atSea` is every block at
y 0 only (`atSeaOf` in src/life/lights/sea/start.ts; the same y-0 list in ships/start.ts `seaBlocks`, battle/start.ts
`atSea`, sea/berth/world.ts). The towns' piers and the player's docks are blocks at y 0, so they are in it; nothing
built above the water's level is.

Every craft that moves on the water, and what it treats as solid:
- **Her helm, every craft** (first boat, skiff, cog, galleon, dinghy; voyage.ts `step` → `stepBoat`). Solid is the
  voyage's mask, but tested only at `hullPoints`: 27 points of the FIRST BOAT's tapered outline (3.1 × 1.25, half-
  width 0.25 at bow and stern), whatever she is. A galleon is 6.04 × 1.50: 1.47 columns of bow and of stern, and the
  corners of every hull, are never tested, so her bow sweeps through a pier end and her stern through a quay as she
  turns. The brake looks along her middle ± the first boat's half-beam only. Hulls of other craft are exact (Sea 14).
- **The skiff's own voyage** (ships/start.ts `makeSkiff`): the same voyage and the same gap, built from `seaBlocks()`.
  Its mask is rebuilt only when `frame` sees `w !== world`, but `seaBlocks()` (called by `quay()`/`way()` when a ship
  sets out) also moves `world` on: a dock built in between is never added to the skiff's mask.
- **The tow (Sea 16, voyage.ts `towStep`)**: the raised hull follows her wake 4 columns astern; nothing is solid to it
  at all. Rounding a pier's end, its rectangle cuts across the pier.
- **Her ships on routes, joining, gliding to a mooring** (ships/fleet.system.ts through the Keeper,
  src/empire/voyage/keepoff.ts). Lanes are laid by `traderWay` (src/world/big/towns.ts) on open water away from land
  and off the y-0 columns at the moment she sets out, then kept: a pier built later across a route is not known to
  the lane. The Keeper's land test is 8 points of her outline (bow, stern, four at 0.7 of her length, two amidships)
  and allows "no more points on land than now": a one-column pier slips between bow and the 0.7 points or between
  those and amidships (a 1.5-column and a 1.7-column gap on a cog), so she sails across it.
- **The trader's cog** (towns/towns.system.ts, the same Keeper with `v.solid`): the same two gaps.
- **Foes, prizes, the duel** (fighting/duel/duel.rules.ts, foes/*/rules): solid is `ctx.isWater`, set by
  src/app/lights.ts from terrain height only: every pier, quay, dock and slip is open water to a foe. A foe's way
  is tested at its middle and 0.9 ahead; its rectangle never.
- **Fleet command** (fighting/fleet/fleet.rules.ts): the same `isWater`, a point.
- **The Battle flagship** (battle/fight.ts `stepBoat`, no `hull`): battle/start.ts's own `solidOf` of y-0 blocks,
  the first boat's 27 points whatever the ship.
- **The salvage's rowing boat** (finds/finds.system.ts `rows`): straight legs from the boat to the wreck's side and
  back; nothing is solid.
- **The castaways' raft** (sea/met/castaways): not drawn, not moved by itself.

What is built over the water and is not in the solid:
- Any block above the water's level with none under it at y 0: an arch, a viaduct or a stone bridge over water,
  with the stone footing (vocab `pier`) the game draws under it to the seabed. Not in any craft's solid.
- Every block of hers and of the towns' for foes, prizes, the duel and fleet command (they read terrain only).
- Docks built after a lane was laid (her ships, the trader); docks built while the skiff's mask was stale.
- For her helm in a cog or a galleon, and for the Keeper's craft: the parts of any pier narrower than the gaps
  between their test points (any one-column pier or a slip's end) are, in effect, not solid.

### Lines 2 to 4: done, and the check's numbers

Line 2, done for the crafts below. `src/empire/voyage/solid.ts` says the solid once: `builtOnWater` gives every column
of the water that a block stands in, at the water's level or above it (piers, quays, slips, spans and the footing under
a span), and the voyage's `solidOf` adds land, the world's edge and the wrecks. sea/start.ts, ships/start.ts and
battle/start.ts all hand the voyage that list now, in place of the blocks at y 0 only. At the helm, the first boat, a
skiff, a cog and a galleon each keep their whole rectangle (`depthIn`, by `hullOf(kind)`) out of every solid column, not
the first boat's 27 points, and the brake looks ahead by her own length and beam. The Keeper (her ships on a route and
the trader) uses the same depth test in place of its 8 points. The skiff's mask is rebuilt whenever the world changes.
The tow and the mooring ease take only steps that go no deeper. A craft already inside something (an old save, or a
pier built where she lies) may take any move that goes no deeper, so she is never stuck.

Line 3, done. `src/life/lights/sea/solid-check.test.ts` covers seeds 7 and 12 and the scenes boat-mend, goods, fleet and
voyage. On the trunk (455b806b, the check and its pure helpers copied in), 294 of 336 runs passed through. The helm
galleon was 1.00 deep everywhere; the first boat 0.34 to 0.43; the cog about 0.5; the skiff 7 to 12 of 12, up to 0.24.
Ships and the trader on a lane went 2 or 3 of 4 runs through, 0.10 to 0.36 deep. After: 0 of 336. Every craft's
deepest is 0.02 or less, and the test passes.

Line 4, done. `voyage.ts` moves a first boat or ship saved inside a pier to the nearest open water where her whole hull
fits (`nearestClear`), and `Voyage.world` does the same for a craft lying where something is built. There is a test in
voyage.test.ts: a galleon and the first boat saved inside a pier built since load clear of it. The Free build line is
unchanged (78d81893…).

Two older tests were changed:
- founder.test.ts now starts the calm top-speed run from rest; she was still carrying the following wind's 3.08 at
  the seaway's end.
- voyage.test.ts's shore test now asserts she is held: she moves under 0.2 columns in the last 5 s. Before, it asserted
  speed < 0.6. She dithers 0.04 columns at the shore, and the slide reports 0.65 on alternate frames. The dock part of
  that test now expects her moved out.

### Not covered

- Berths. The lane's first columns (her quay berth and the towns' berths) lie 0.53 to 1.00 deep in the quay or shore on
  every place, the same as on the trunk. The check counts a craft only coming out of the berth she set out from apart:
  `leftBerth`, on any step that never goes deeper. It does not count those steps as through. berths.ts and the towns'
  berths in world/big were not touched.
- Routes are not re-laid round something built across them later. The ship or trader waits at it (no run arrives on
  the check's blocked lanes) rather than passing through.
- Foes, the duel and fleet command still meet only the terrain (`ctx.isWater`, set in app/lights.ts, a shared file).
- The Battle flagship's `fight.ts` points, the salvage rowing boat and the raft were not changed.

### Asks

- app/lights.ts (owner): `ctx.isWater` could also say false where `builtOnWater` lists a column, for the craft movers
  only. Foes, the duel and fleet command would then meet piers. It cannot change for every use, because yard finding and
  bridges read it too.
- World (berths): lay the towns' and her quay berth where a cog's rectangle lies clear.

## Director's notes (after the merge, 2026-12-13)
Merged at 47d0fb42. The check went from 294 of 336 runs through something to 0. The merge failed
`berth/old-save.test.ts`: a pose saved over land was nudged to the nearest water, not opened at her berth. Mended
on the trunk (`e9924665`: `okPose` gives null over land). Seen in `ready=boat-mend` (the wreck clear of the
pier) and `ready=works` (the ship at the trade pier, alongside). The Asks become 19b: foes, the duel and fleet
command see built water as solid; berths laid clear; lanes re-laid round what is built.
