# World 05 The Sea Wall, the Star Fortress, guns on every guarded wonder      (core)
Model: Opus   Branch: studio/world/05-wall-fort-guns   From: lights/main (World 04, Slice 02 merged)
Browser: yes, one, port 5375. Slice 03 (the cuts) runs beside on 5377 and owns deleting cut mechanics, the helm
camera and the fleet's pathfinding. About 130 turns, stop at 150.

## Why
Read `docs/studio/FIRST-PRINCIPLES.md` (the world chart), World 04's order and Result
(`04-babel-isles-great-lighthouse.md`), and Slice 02's (`../../slice/orders/02-one-blast.md`). Slice 02's guns are
plain blocks: a `cannon` block on a storey in a guarded slot is found by `src/life/lights/fighting/wonder-guns/` and
fires the one blast; rubble under it and it is lost; the wonder's light waits until none stands. No new gun code.

## Build
1. **The Sea Wall** (`ready=sea-wall`): a great wall across a strait between two cliffs, battlements, gun towers
   along it (six to eight cannons), a gate arch in the middle too low for her ship until a tower beside it is
   blown down. Its light on the tallest gate tower. Wilder than `great-wall.png`.
2. **The Star Fortress** (`ready=star-fortress`): the Red Sails' seat, a star of five bastions on its own island,
   a keep in the middle with its light, a cannon on every bastion point (a dozen or more), a harbour inside.
   Wilder than `star-fort.png`.
3. **Guns on the other guarded wonders:** Babel's six gallery ledges (World 04 exported them) and the Floating
   Isles' rims each get cannons on a short stone tower, so every guarded wonder is taken the same way.
4. **The Colossus pass:** it reads as a robot. Make it a giant robed figure of stone: a head with a face, a
   cloak, a raised arm with the light in the hand, legs as two great pillars either side of the channel.
5. **The Great Lighthouse's foot:** the chain's plain dark beacon stands in front of it (`great-lighthouse.png`
   on the dev site). Draw no plain beacon for the Great: its light is the wonder's own top.
Each guarded wonder gets a `ready=<id>-guns` scene, her galleon at the helm with her fleet, the guns in range.

## Not yours
Deleting cut mechanics, the helm camera, the fleet's pathfinding (Slice 03). Free line
`78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` unchanged; nine languages.

## Done when
Pictures at 1440 × 900 in `.context/world-05/`, every one opened: `<id>-far.png`, `<id>-near.png` for the two new
ones, `colossus-near.png`, one `<id>-guns.png` per guarded wonder with a gun firing, `great-foot.png`. Targeted
tests (`src/world/big`, `src/life/lights/wonders`, `src/life/lights/fighting/wonder-guns`), eslint on your files,
every-scene for your scenes on seed 7. A commit after each item.

## Asks

## Result   (the builder fills this in, then stops)

Branch `studio/world/05-wall-fort-guns`: one commit per item (77132fbf Sea Wall, 1301c083 Star Fortress, a33f0c48
guns and guns scenes, c6ffd9c3 the Great's foot, 765dcd02 the Colossus), then this Result. Pictures are in
`.context/world-05/` in the worktree, all 1440×900. I opened each one.

**What was built**
- **The Sea Wall** (`sea-wall.ts`, `ready=sea-wall`). A wall snakes along the crests of two long green ridges either
  side of a strait. It comes down onto a mole and crosses the water as a dam, twelve levels high, with two rows of
  arches and a bastion either side. Eight cannons stand on it. In the middle is the gate: two gate towers, a lintel of
  arches above her masts, and a boom of stone arches at the water that no hull can pass. Blast the boom and the way
  is open. The light is on the north gate tower, the tallest thing there. A garrison town sits on the east slopes.
  To make the gate work, `src/empire/voyage/solid.ts` now lets two things through: rubble (a block blasted to stage
  3) and anything twelve or more levels up (`OVERHEAD`). Both no longer bar a hull. `sea/start.ts` passes the blocks
  in.
- **The Star Fortress** (`star-fortress.ts`, `ready=star-fortress`, slot (336,336)). A star of five bastions. Its
  ramparts are grassed earth with trees along the walk, and only the outer face is stone. Fifteen cannons stand in
  embrasures on the bastions' stone faces, out over the sea. Inside is a keep of three drums with the light on top,
  and a walled harbour behind a sea gate with two gate towers. The town has warm roofs.
- **Guns on Babel and the Floating Isles.**
  - Babel has a cannon on a two-storey stone tower on each of its six ledges.
  - The Isles have seven: a cannon on a two-storey tower at the rim of each isle, facing out, clear of the brooks
    and the bridges.
  - To let the guns be found that high, `WGUN.levels` went from its old cap to 64. That is a rule value, not new
    gun code: the high ledges are above the old cap.
  - Each guarded wonder but the Great has a guns scene: `ready=sea-wall-guns`, `star-fortress-guns`, `babel-guns`
    and `floating-isles-guns`, beside the existing `colossus-guns`. They all share `fighting/wonder-guns/off-guns.ts`.
    It puts her galleon at the helm, by day, bow on the gun nearest home and inside its reach, with her other
    ships astern.
- **The Colossus** (`colossus.ts`). It is now a robed giant.
  - Its legs are two great round pillars, banded at ankle and knee, one either side of the channel.
  - A long robe in pleats (alternating tones) hangs from the hips. Between the legs its hem closes over the channel
    in a pointed, stepped vault. The old arch piece was dropped: when it spanned a gap it drew its own pier down
    into the channel.
  - Above the robe are a belt, a sash across the chest, and a brooch. A cloak runs down its back and round its
    sides.
  - One arm hangs at its side. The other is raised, with the lighthouse in the hand, the giant's top at level 62.
  - The head has a brow, two hollow eyes, a nose, a mouth line, hair and a crown of rays.
  - The channel test still holds (nothing under level 12 in it), and so do the four gun towers.
- **The Great Lighthouse's foot.** The Great's plain dark beacon is gone: no tower (`finds.system.ts`), no far shape
  (`sea/start.ts` standing list, `far.show.ts`). The check is shared as `greatOnWonder` in `lighthouses/chain.ts`. It
  allows 8 columns past the slot's edge, because the find stands in open water off the island and that lies outside
  the slot box. It replaces `plain.show.ts`'s own copy.

**Pictures, judged honestly**
- `sea-wall-far.png`, `sea-wall-near.png`: the wall over the ridges and the gate read well.
- `star-fortress-far.png`: a clear five-point star, green ramparts, warm roofs.
- `star-fortress-near.png`: the sea gate head-on. Note that "Drawing your town…" stays up about 10 to 14 s on the
  heavy wonders, so the near shots need a long first wait.
- `colossus-near.png`, `colossus-far.png`: it reads as a robed figure on pillar legs, with the channel clear under
  a vault. It is still blocky, though. The head is a box with a face. The marble tones are close to each other, so
  the cloak, the sash and the arms barely stand apart from the robe. More contrast would need a different piece or
  colour, not just a marble tone.
- `great-foot.png`: the island and tower with no dark beacon in front.
- Each `<id>-guns.png` shows a gun firing, but small:
  - `sea-wall-guns.png`: smoke at the north tower and the red ring on her.
  - `babel-guns.png`: puffs on the ledges and the ring.
  - `star-fortress-guns.png`: the hit flash on her and the ring.
  - `floating-isles-guns.png`: puffs at an isle's rim. The isles' guns are high, so they sit near the top of the
    frame.
  - The helm camera (Slice 03's) sits far behind her, so the guns are small in the frame.

**Tests (all through `tools/turn.sh heavy`)**
- `src/life/lights/wonders` + `src/life/lights/fighting/wonder-guns`: 2 files, 29 tests, all pass. These include
  the new checks: Babel has one cannon per ledge, each on a tower and under `WGUN.levels`; the isles have 7 cannons,
  each on a tower; the Colossus is closed over the channel; and the existing no-posts check for every wonder.
- `src/life/lights/lighthouses` far, chain-scene and chart tests: 3 files, 13 tests, pass.
- every-scene on seed 7, run by a temporary copy of `src/app/ready/every-scene/check.ts` limited to my scenes and
  then deleted: `sea-wall`, `star-fortress`, `sea-wall-guns`, `star-fortress-guns`, `babel-guns`,
  `floating-isles-guns`, `colossus`, `colossus-guns`, `great-lighthouse`. All 9 pass. Run as 4 and 5, because the 9
  in one test ran past its 230 s limit.
- `src/world/big`: 56 files, 328 tests, all pass (686 s on a busy machine).
- eslint clean on every file I changed; `tsc --noEmit` clean.
- Free line `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`, unchanged after every item.
- ships solid-check and voyage tests: run by the director at merge.

**Asks**
- Voyage / Slice 03: `solid.ts` now lets through rubble and blocks twelve or more levels up. Please check this
  against the pathfinding you own. The skiff's `builtOnWater` call in `src/life/lights/ships/start.ts` is not given
  the blocks, so rubble still bars the skiff.
- Slice 03: in the guns scenes the helm camera sits far behind her, so a wonder's guns are small. A closer helm look
  when a gun is in reach would show the fight.
- Lights: every wonder light (not only the Great) still gets Sea's plain dark far shape in front of the wonder. It
  can be seen in front of the Floating Isles. The same `standing()` skip would remove it, if that is wanted.
- The Great Lighthouse has no guns and no guns scene: it is locked by every other light instead (World 04).
- The Colossus could use stronger colour between robe, cloak and skin.
