# Sea 37 Moor by sailing in, and no ship ever through another      (core)
Rules: `docs/studio/WAVE-2026-12-22.md`. Port 5430. Two units; finish and commit each. Both are bugs Derek hit: speed matters.

## Derek, 2026-12-22
"Moor animation is hella broken. First it escapes and then teleports the ship to the dock, which is not right at all."
"Raiders will also phase through other ships. This is unacceptable."

## 1. Mooring
Today E "Moor" lets go of the helm at once (the view leaves the ship: his "escapes"), and then the ship jumps. The pieces:
`sea/acts/moor.act.ts`, `sea/start.ts` (`moor`, `moorAsk`, `fl.lies`, `fl.tie`), `empire/voyage/alongside.ts`, `voyage.moor()`,
and Ships' drawing (`ships/fleet.system.ts`: berth, glide, `d.moor`). Reproduce first, as a player: a frame sequence and her
position every frame, with the first boat, a skiff, a cog, a galleon; at home, a second pier, a won fort's jetty, a crowded
pier, and coming from the side, stern-on and fast.
- **E, and she sails in.** The view stays at the helm behind her. Sails come down, she slows, turns, slides alongside and
  bumps softly; ropes go over; a small sound. About 3 to 6 s from the edge of reach, one unbroken movement.
- Then the view eases out to the town. One smooth move, never a cut, and she does not move again.
- One owner places her from E until she is tied, and the place she is tied is the place she is drawn, that frame and after a
  reload. **No frame may move her further than her speed allows.** Test exactly that, for every ship, pier and approach above.
- W, S or steering during it gives her straight back to the player. No free water at the dock: no "Moor" word there.
- Check the way out as well: taking her helm at a pier, and "Join fleet" on a moored ship, never jump either.

## 2. No ship through another
Every raider and foe that sails, everywhere: `home/routes/route-raid.rules.ts` (it only knows land), Red Sails, longships and
assaults (`nations/plan.ts`), landfall raids, sloops, the pair, patrols, Iron Fleet, hulks, gold thieves, torchmen, the wonder
fights' boats, the ghost ship. Against: her ships at the helm, following, moored and on routes; traders; ferries and barges;
moored boats; and each other. List them all in a table: what each one avoids now, and after.
- One shared way: the hulls in `Voyage.afloat()` and the Keeper (`src/empire/voyage/keepoff.ts`, `helmsman.ts`), not a new
  one for each. They steer round; if they do hit, both hulls stop and bump with a splash and a shove.
- They may not freeze or give up instead (Fighting 26 fixed foes that froze: keep its tests), and boarding still brings two
  hulls side by side, touching, never overlapping.
- `sea/solid-check.test.ts` misses this: make it cover every raider kind sailing through a crowd of ships and assert no
  overlap at any tick. It must fail on today's code first.

A new pirate is being built at the same time (Fighting 27); make the shared way easy for it to use and say how in one line in
`src/life/lights/fighting/raiders/README.md`.

## Scenes and tests
`ready=moor-in` (at the helm just off a dock), `moor-crowded`, `raid-traffic` (raiders coming through a busy harbour).
Frame sequences of each in your own check. No frame over 25 ms.
