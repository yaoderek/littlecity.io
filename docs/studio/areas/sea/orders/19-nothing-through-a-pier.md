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
