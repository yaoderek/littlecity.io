# World 11 Lookout towers on the peaks      (core)
Branch: `studio/world/11-towers`   Worktree: `prague/.context/wt-studio-world11`   From: lights/main (latest)   Port 5396.
Model: Opus 5.5. No hard turn cap; high quality bar; commit as you go. Beside you: Fighting 14 (the kraken: sea fight
code) and Platform 21 (terrain streaming). Never touch their worktrees; keep shared fight code edits small and say them.

## Derek, 2026-12-16 (his words)
"Even just small things, like small lookout towers in the mountains that you have to go defeat. You should always be on
edge, fighting and exploring … always having fun." And: "the same progression mechanics we refined in the early game"
throughout exploration (Missions and their tuckable hints, the tutorial hand, unlock moments, gold and blocks).

## What the player gets
1. **Lookout towers** on World 10's named peaks and passes (`PEAKS`, `PASSES` in `src/world/big/geography/chains.ts`) and
   on a few headlands over the sea lanes: small stone watchtowers in the game's block manner (built with the same pieces
   as the wonders and places, so the one blast breaks them), each with a beacon brazier and one or two guns, held by the
   region's people (the Red Sails' red, the Grey Court's grey; your design per region). Many, so the sea is never empty:
   a tower in sight of most routes between regions.
2. **They watch**: when her ship comes within their sight, the brazier flares and a "!" shows (the guns' one-time "!" of
   World 08), their guns turn and fire at her (the wonder guns' rules: `src/life/lights/fighting/wonder-guns/`), and a
   tower that has seen her may call the nearest enemy ship (if any exists: today's sloops; the Grey Court navy is a later
   order: leave a clean hook).
3. **She takes them**: cannon fire breaks the tower (the blast); its guns silenced and its brazier out, it is hers:
   "Tower taken", its light clears the mist round it a little (a small lit circle: a foothold, not buildable unless your
   reading of the rules says otherwise), its stores float out as pickups (gold and Blocks). The map marks taken towers.
4. **Progression**: the first tower she sees brings a Mission "Take the lookout tower" with its tuckable hint and the hand
   on the tower the first time; taking towers counts toward something she wants (your design: e.g. every third tower
   taken a reward, or each region's towers taken opens its wonder's approach). Rewards in gold and Blocks.
5. Old saves need not be kept; must open without throwing. Speed: the towers stream like any district; no frame cost
   when far.

## Read first
`docs/studio/HOW-TO-WORK.md`, `STUDIO.md` §3, `FIRST-PRINCIPLES.md`; World 10's Result; the wonder guns and places
(`src/life/lights/fighting/wonder-guns/`, `src/world/big/regions/`, `src/world/big/places.ts`); Fighting 13's pins and
conquest; the Missions (`src/ui/lights/guide/todo.ts`).

## Hard requirements
Free build unchanged (`78d81893…`), `tools/free-graph.test.ts` passes. Every line in nine languages. Prepared scenes:
`ready=tower` (her armed ship in sight of a tower on a peak) and `ready=tower-taken`. Pictures from the built game at
1440 × 900 in `.context/world-11/`: the chart with towers marked, a tower on its peak from the helm, firing, broken, taken.
Open each. Memory and sailing frames no worse (`tools/page-memory.mjs`, `tools/empire-speed.mjs`). Targeted tests;
typecheck via `tools/turn.sh heavy npm run -s typecheck`. Commit after each unit, no attribution. Write the Result.
