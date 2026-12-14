# 12 the walks kept, and the opening's last stall            (fix card, measured)
Model: Opus   Branch: studio/platform/12-the-walks-kept   From: lights/main at 42c25b94 or later
Starts: now. Browser: yes for line 2 only, port 5345 (Home 12d is on 5344). About 90 turns: stop at 110,
Result written.

## Why
Platform 09b measured two stalls it could not mend in its own files (`docs/studio/areas/platform/orders/
09b-the-stalls-second.md`, Done lines 2 and 5, and Asks). An edit's dressing in a grown town costs 6.37 ms for
the chains (median at 40 edits, 4 allowed): `eaten` (`src/empire/lights/home/goods.ts`), `playerContents`
(`home/discover.ts`) and `findLinks` (`home/chains.ts`) each walk the whole town again at every dressing. A
scene's first frame after the loader is still 116.7 ms: life's first sync and update (people about 34 ms, dogs'
mesh about 20, the town board's step about 21, harbour about 14).

## What the player gets
Building in a big town never hitches; a scene opens with no frame over 50 ms after the loader goes.

## Done when
1. **The walks kept.** Each of the three keeps its answer until what it walks changes (the nav graph, the found
   places, the homes; key it on the inputs' identity or a version the rules already bump). Same answers: a test
   compares kept and fresh answers over a run of edits (adds, removals, a bridge) on seeds 7 and 12.
   `npm run perf:edit` (through `tools/turn.sh heavy`): the chains' median under 4 ms at 40 edits; say before
   and after in the Result.
2. **The opening's last stall.** Those systems build their first meshes a few a frame behind the held loader
   (09b's `started()` holds it up to 2 s on big maps), or whatever the profile shows is cheaper. Plain runs (not
   profiled), 3 each, of `ready=trader` and `empire=new&seed=7`: the first frame after the loader under 50 ms.
   If one system's first build lies in Free build's files, change it only if the Free line holds and Free's own
   tests of it pass; else name it under Asks.
3. Targeted tests (`src/empire/lights/home`, `src/life` where touched, `src/app/ready/every-scene` once),
   typecheck, eslint on your files, the Free line `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` unchanged.

## Yours to touch
`src/empire/lights/home/{goods,discover,chains,rules}.ts` and tests, the life systems' first builds
(`src/life/**`, `src/render/index.ts`'s loader hold), `tools/edit-cost.mjs` if it needs a 40-edit mode.

## Read
`docs/studio/HOW-TO-WORK.md`. 09b's Result whole (its Traps: plain runs, `--sourcemap`).

## Not in this order
The departure plan (done). Any look.

## Result   (the builder fills this in, then stops)
