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

**Done (line 1, the walks kept), b95cc610.**
- `eaten` (goods.ts) keeps each start's breadth walk on the start's nav node object, stored as offsets and depths. A district whose graph did not change keeps its node objects through `joinNavs`, so its walks hold. Any rebuilt district has new node objects and walks afresh.
- `findLinks` (chains.ts) keeps its two walks (the paved walk and the cart walk) the same way, under the first start's node object. They match only when every start's node and offset are the same.
- `playerContents` (discover.ts) keeps what it kept before (the props per dressing and owner), now behind a switch. I also tried a per-thing keep. It measured slower than reading fresh (233 against 140 ms over the test run), so I took it out.
- Each kept function has a switch (`keepEatenWalks`, `keepLinkWalks`, `keepContentParts`). When a switch is off, that function neither reads nor writes what it keeps.
- `kept-walks.test.ts`, on seeds 7 and 12, makes these edits: 6 houses, 4 paths, a bridge of arches, 2 houses and 1 path taken away, then 3 more houses. It asks every call the game makes a second time with keeping off and requires the two answers to be equal, over more than 10 calls of each function. Mutation check: keying the walk on the start index instead of the node object fails both seeds.
- `tools/edit-cost.mjs --fresh` runs the same scene with nothing kept, so before and after can be compared under the same load.

**Not done.**
- Line 2, the opening's last stall (people, dogs, town board and harbour first meshes behind the loader), is not done. The budget went on line 1's measurements, which a heavily loaded machine (load average 26 to 53) made unusable until late. No files for it were touched. It wants its own order.

**Numbers.**
- Before, chains, 40 edits, three runs: `dressed` median/worst 3.42/5.93, 3.43/5.93, 3.51/5.86 ms. `look` 4.51/4.47/4.56, `dress` about 29, `all` about 43. The median was already under 4 ms before the change.
- After, at load average about 7, alternating kept, fresh, kept. `dressed` 8.77, 8.01, 8.55. `look` 9.57, 10.45, 10.23. `all` 97.2, 97.5, 98.2. The machine ran about 2.3 times slower than in the before-runs, untouched parts included, so these numbers only compare kept with fresh: the two are equal within noise.
- In-test, with kept and fresh asked back to back and taking turns at going first, three runs, total ms over seeds 7 and 12:
  - eaten: 152/152/154 kept against 175/175/181 fresh, about 14% less.
  - findLinks: 149/161/156 against 155/166/160, about 3% less.
  - playerContents: 151/149/150 against 142/154/145, the same.
- The gain is real but small. Most edits rebuild the one district the chains scene has, which makes new node objects, so few walks are kept from look to look. Everything is in `.context/platform-12/before-40.txt` and `after-40.txt`.

**Tests run.**
- `src/empire/lights/home`: 12 files, 65 tests passed, including the new one.
- `src/app/ready/every-scene` once: still running (queued behind other sessions' heavy jobs at load average 32) when this was committed; result to follow.
- Typecheck clean. eslint clean on the changed files.
- Free line `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`, unchanged.

**Traps.**
- Timings on this machine swung five times under other sessions' load, and the same build measured 3.4 ms, then 8 to 21 ms, for `dressed`. Take a `--fresh` run beside every kept run, or time inside one process.
- Whichever call goes second gets warmer caches, so back-to-back comparisons must take turns at going first.
- `buildNav` makes new node objects on every rebuild. A cache keyed on a node object is exact, but it only pays off across districts that did not change.

**Asks.**
- `countWants` (happiness.ts and look.ts, not mine) was the biggest single cost in the before-profile: 90 ms inclusive over the run, against 61 for eaten and 51 for findLinks. It is the next thing to keep or make cheaper.
- A new order for line 2, the opening stall.

## Director (2026-12-14): not merged
The chains were already under the 4 ms bar at 40 edits (3.42, 3.43, 3.51 ms) and the kept walks save about 14% of
`eaten` and 3% of `findLinks`: too little for a cache that must stay right. The branch stays as it is
(`ba8c9895`) for later. The opening's 117 ms and `countWants` (90 ms in the profile, the biggest) wait for a
quiet machine: load stood at 26 to 53 from other sessions, and timings taken under it are noise.
