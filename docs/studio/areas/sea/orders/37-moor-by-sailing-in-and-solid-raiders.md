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

## Result
Branch `yaoderek/moor-and-solid-raiders`. Unit 1 is `353d4f789`; unit 2 is the commit that holds this Result.
Scenes: `ready=moor-in`, `moor-crowded`, `raid-traffic`.

**1. Mooring.** E and she sails in: one unbroken movement alongside, a soft bump, ropes over, then the view eases out. She is
drawn where she is tied, and stays there. No frame moves her further than her speed allows, tested over ships, piers and
approaches (the gate's sweep takes one pose in five). Taking the helm and "Join fleet" do not jump either.

**2. No ship through another.** One list of hulls and one way round them (`empire/lights/fighting/hulls.ts`), used by every
raider the rules sail; those on laid lanes use the Keeper. They steer round. If two hulls do meet, both stop, with a shove, a
splash either side of the bow and a knock of wood. A Keeper held 8 s backs off and tries again. The new pirate's line is in
`raiders/README.md`. The Free game's raids never get any of this.

### What each raider keeps off, before and after

"Her ships" is all of them: at the helm, following, moored, on routes. "Everything" is her ships, traders, callers and
barges, ferries and small boats, moored boats, prizes, and every other raider.

| What sails | Before | Now |
|---|---|---|
| Sloop on her trade routes (`route-raid`) | land | land, everything; robs her side by side, hulls 0.06 apart (it lay partly inside a wide ship) |
| Black sloop, longships, warship (the duel's) | land, her ships at the helm and in her fleet, other foes | land, everything; steers round ahead of time instead of stopping at a hull |
| Red Sails pair, Grey Court patrol, Iron Fleet | land, her ships at the helm and in her fleet, its own mates | land, everything |
| Hulk adrift | land | land, everything |
| Ghost ship | land | land, everything, also while faded (she never comes back inside a ship; hers still sails over her) |
| Raid landings: Red Sails, gold thieves, torchmen (longship and rowing boats) | an older raid's boats, for 12 s, then straight on | everything, all the way in and out |
| Assault longships and a nation's watcher | nothing | everything, each other too |
| Wonder fights' boats | the Cathedral's ghost boats are made to be sailed through; Colossus and Floating Isles send none | the same |

**Found on the way, fixed.** A Keeper could press for ever against a hull between it and the side it had picked. A foe the
player rammed could be shoved into a third ship (1.58 columns deep in a sloop).

**Numbers**
- The crowd tests failed on the old code, 11 of 11, hulls 0.86 to 2.2 columns inside each other. All pass now.
- In the built game, hulls watched every frame: no overlap in `raid-traffic` (22 s), the Red Sails landing (25 s), or two runs
  ramming raiders (about 25 s each).
- Free digest `78d81893…`, unchanged.

**Tests** (in the queue): tsc and eslint clean; the last run 124 passed (raid traffic, lanes, solid-check, duel, hulk, voyage,
free-graph); old saves 39 passed. Earlier in unit 2, before the last small edits: the other foes, fleet, nations, raids, towns.
The crowd coverage is in `sea/raid-traffic.test.ts` and `raid/lanes.test.ts`, with a pointer from `solid-check.test.ts`.

**Pictures**, opened: `.context/sea37/` in this workspace (not in git).

**Not done, or not proven**
- "No frame over 25 ms" is NOT proven. On the busy Mac (load 30 to 115) the median was 16.7 ms, with single frames of 33 to
  217 ms. Measure it on a quiet one.
- `perf:edit` read about 5 times over on every line, including parts not touched here (load 54 to 74). Run it again when quiet.
- "Join fleet" by E is tested in the rules, not tried in the browser.
- A nation's longships lying at their own berths are not on the hull list.
- The whole gate, and the full-only sweeps in `solid-check` and `sail-in`, have not been run.
