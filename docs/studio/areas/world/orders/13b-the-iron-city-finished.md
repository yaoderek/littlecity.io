# World 13b The Iron City finished: ironclads and walls to the bar      (core, Fable)
Branch: `studio/world/13b-iron-finish`   Worktree: `prague/.context/wt-studio-world13b`   From: lights/main (latest)   Port 5397.
Model: **Fable 5.2** (Derek's call for quality-critical art). No turn cap. Commit as you go, no attribution lines.

## Why
World 13 (read its order and Result) built the Iron City and the Iron Fleet. The director's full-size look found two parts
below the bar of Little City (Derek, 2026-12-16: "not the bar of quality the rest of Little City is … unacceptable";
judge by full-size frames beside the Free game's own art):
1. **The ironclads and turret ships** read as dark slabs with plain grey cylinders for turrets and funnels
   (`docs/studio/areas/world/pictures/13-ironclads-close.png`). Make them handsome, detailed steam-and-sail warships in the
   game's hand: an iron-plated hull with rivet lines and a ram bow, a tall raked funnel with a band and smoke, real gun
   turrets (domed or drum with ports and barrels), masts with furled or set sails (Look 02's billow), deck houses, rails,
   the iron/rust/brass livery (`src/parts/actors/ships/empire/style.ts` IRON_LOOK). They must sit beside her ships and
   the Grey Court's as one family.
2. **The city's walls and towers** are long plain grey faces and grey block stacks; the steampunk character barely shows
   from the sea (`13-city-from-the-sea.png`). Give the walls rhythm and depth (buttresses, machicolations, gun embrasures,
   courses of darker stone, iron bands, gates with portcullis), and the high city its character visible from the helm at
   the distance she fights from: copper and slate roofs with verdigris, chimneys smoking, gantries and cranes on the
   wharves, clock faces, lit windows at night, warm accents against the grey so it reads Sky-warm, not drab.
3. While there: the drop to the town view and the burst of "New building unlocked!" cards after lighting the Iron Light
   (World 13's Ask 3): lighting a wonder should keep her at the helm with one clear reward moment.
Keep the city's rules, guns, tuning and the siege as they are. Performance: the memory in sight (World 13: +27 MB at ×2)
no worse; far away its silhouette cheap.

## Hard requirements
Free build unchanged (`78d81893…`), `tools/free-graph.test.ts` passes. Full-size before/after pictures (from far, from
the helm at fighting distance, an ironclad close beside her frigate and a Grey Court frigate, night) and a real-speed
sequence of an ironclad under way, in `docs/studio/areas/world/pictures/13b-*.png`; open each. `ready=iron-city`,
`iron-fleet`, `iron-breach`, `iron-light`, `iron-far` still open. Targeted tests; typecheck via
`tools/turn.sh heavy npm run -s typecheck`. Read `docs/studio/HOW-TO-WORK.md`, `STUDIO.md` §3 first. Write the Result.
