# World 13 The Iron Fleet's city      (core)
Branch: `studio/world/13-iron-city`   Worktree: `prague/.context/wt-studio-world13`   From: lights/main (latest)   Port 5397.

## Derek (2026-12-16, his words)
"Maybe we could add a new civilization in the furthest corner away from the player where they have literally
skyscraper-type builds, really strong city walls, multi-layered city walls: an outer ring, and an inner ring that's
elevated, and the outer ring has guns all across it that are actually dangerous, better, faster, stronger guns; you need
good guns to defeat. They have battleships and warships more advanced than just the sail. I don't want it crazy modern,
that might kill the immersion, but formidable ocean craft with a lot of guns that pose a threat … an enemy fleet that
requires a lot of effort to defeat, that you chisel down over time, that requires you to bring your own fleet. And inside
they'll have an almost skyscraper-esque city that you can try to go defeat." Today: "I would like to see [the Iron Fleet]
now." And: "it can almost be steampunk … a fusion."

## What the player gets
1. **The Iron Fleet's city** in the chart's corner farthest from home (the `iron-fleet` band / the Iron Anchorage region
   of `src/world/big/`; World 10's geography: give it a great natural harbour or a fortified headland), a true wonder at
   Global Village scale and beyond: tall towers of stone, brick and iron (steampunk-tinged: chimneys and smoke, iron
   frames, copper roofs, clock faces, gantries), packed and soaring, the tallest building in the world bar the Great
   Lighthouse, seen through the mist from far off. Built with the game's blocks and pieces (`server/showcase-kit.ts` /
   the wonders' recipes), so the one blast breaks it.
2. **Two rings of walls**: an outer sea wall round the harbour lined with many guns (faster reload, longer reach and harder
   hits than any other guns in the world; reuse World 11's armour so they take real effort), and an inner, raised ring
   with its own heavier guns above it; the harbour mouth closed by a boom or chain until its gatehouse falls.
3. **The Iron Fleet**: ironclads (steam and sail, iron-plated hulls, a funnel smoking, turret or broadside guns) patrolling
   its waters in squadrons stronger than the Grey Court (Fighting 15's persistence: damage stays, they mend, they come
   back), outranging her early guns.
4. **A siege over several sorties**: what she breaks stays broken (walls, guns, ships), so she chisels it down with her
   fleet over many visits; when the inner ring's guns are silenced, its lighthouse (at the heart, on the tallest tower) is
   hers to light: the campaign's last stage before the Great Lighthouse. Missions lead it step by step ("Breach the outer
   wall", "Sink the ironclads", "Silence the inner ring", "Light the Iron Light"); the reward is the biggest so far (gold,
   Blocks, and an unlock: e.g. the ironclad for her own yard).
5. Performance: a city this big must stream and draw far away as its cheap silhouette (Platforms 17–25); memory at ×2 no
   worse when it is in sight.

## Read first
World 09–12's Results, the wonders (`src/life/lights/wonders/`, `src/world/big/chart.ts`), World 11's towers and armour,
Fighting 15's navy (persistence, `helmsman.ts`), Fighting 19's hits.

## Scenes
`ready=iron-city` (her upgraded fleet before the outer wall), `ready=iron-fleet` (an ironclad squadron), `ready=iron-breach`
(the outer wall breached), `ready=iron-light` (the inner ring silenced). Pictures from far (through the mist), from the
helm, from above, and the city at night.

## Every order of this batch
Model: Opus 5.5. No hard turn cap; the highest quality bar; commit after each unit, no attribution lines. Read
`docs/studio/HOW-TO-WORK.md`, `STUDIO.md` §3 and `FIRST-PRINCIPLES.md` first. Browser only through `tools/turn.sh gpu`, at
1440 × 900 (the Mac is shared by up to six agents: keep browser runs short). Free build unchanged:
`node tools/digest.mjs | grep -v '^empire\.' | shasum` prints `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`;
`tools/free-graph.test.ts` passes. Every player line through `t()` / `*.lines.ts` in nine languages, same change. The early
game's progression carries through (a Mission and its tuckable hint, the tutorial hand on what to click, an unlock moment,
gold and Blocks). Empire old saves need not be kept (must open without throwing). Memory at ×2 and frames no worse
(`tools/page-memory.mjs`, `tools/empire-speed.mjs`): everything far away sleeps and streams. Targeted tests; typecheck via
`tools/turn.sh heavy npm run -s typecheck`. Prepared `ready=` scenes; pictures and short frame sequences from the built
game in `.context/<order>/`, opened before saying a thing is in. Other agents work beside you in
`prague/.context/wt-studio-*`: never touch their worktrees; keep edits to shared files small and say them in the Result.
Write the Result at the end of the order: what changed, tuning as played, scenes, pictures, what is not done, tests, Asks.
