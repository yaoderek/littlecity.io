# Platform 26 The cut code removed      (core)
Branch: `studio/platform/26-cleanup`   Worktree: `prague/.context/wt-studio-platform26`   From: lights/main (latest)   Port 5393.
Model: Opus 5.5.

## Derek, 2026-12-16 (his words)
"I think you can do the cleanup of leftover code." (After the studio's early layers of mechanics, many cut, still run and
cost time: Platform 19 measured workers/staffing ~2 ms an edit, wants ~1.6 ms ×2, lend every frame.)

## The work
Delete, for real (code, tests, lines in all languages, scenes, save fields read with tolerance for old saves), every
mechanic `docs/studio/FIRST-PRINCIPLES.md` lists as cut, plus what later orders retired, wherever it still lives in the
Empire (`src/empire`, `src/life/lights`, `src/ui/lights`, `src/app/lights*`, `src/app/ready`): casks and carrying blocks up
a lighthouse; oil and the Dry Lamp (the mend now includes it); the salvage boat and the tow; fit-outs (spyglass, grapnel);
squads, landing with E and the garrison; tide keepsakes; the storyteller, the lamplighter and the fire circle as
mechanics; wishes, chains, the Empire Flag and the old almanac remnants (keep Slice 04b's new Almanac); take-on, give, the
alongside-pier rules; chapter cards and the mood; workers, hands, staffing, lend, apprentices (Empire: no workers since
2026-12-13); the old E-cast net (retired by Sea 29); the Axe tool remnants (Slice 04f); first-person felling and fishing
(third person everything). For each: grep for it, confirm nothing live uses it (the start's guide, the missions, scenes,
fights), delete, run the targeted tests of what touched it.
**Never touch the Free build's own features** (its Flag piece, almanac, chains in the Free town, its fishing, people):
only Empire code; the Free digest and free-graph prove it. Old Empire saves need not be kept but must open without
throwing (ignore removed fields).

## Report
A table in the Result: each mechanic, files and lines removed, tests removed/updated, and the measured gain (an edit's cost
with `tools/edit-cost.mjs` / `npm run perf:edit`, a frame's life cost while sailing and at home, bundle size, JS heap)
before and after. The codebase's Empire line count before and after.

## Every order of this batch
No hard turn cap; high quality bar; commit after each unit, no attribution lines. Read `docs/studio/HOW-TO-WORK.md`,
`STUDIO.md` §3, `FIRST-PRINCIPLES.md` first. Browser only through `tools/turn.sh gpu`, 1440 × 900. Free build unchanged:
`node tools/digest.mjs | grep -v '^empire\.' | shasum` prints `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`;
`tools/free-graph.test.ts` passes. Player lines in nine languages. Visual changes judged by full-size frames beside the
Free game's own (`little-city-quality-bar-visuals`). Targeted tests; typecheck via `tools/turn.sh heavy npm run -s
typecheck`. Other agents beside you in `prague/.context/wt-studio-*`: never touch their worktrees; small edits to shared
files said in the Result. Write the Result at the end of the order: what changed, numbers, scenes, pictures, not done, Asks.

## Result   (the builder fills this in, then stops)

Done in part. Seven commits on `studio/platform/26-cleanup`, from `3dd7994a`: 90 files, +243 −2,264. Most of the
list had already been deleted by Slice 03, Slice 03b, Home 12b and Sea 29. What was left is deleted now. Three live
mechanics on the list were **kept** on purpose (see "Not done").

**What was removed**

| mechanic | commit | removed | tests removed / changed |
|---|---|---|---|
| Wants counting (the wishes' green, fun, pride and safety counts; nothing read them since Slice 03b). They ran twice on every look. | `9127dc38` | `home/happiness.ts` (whole file), `countWants` in `shared/look.ts`, `ctx.wants/counts/countsIn`, the `wants`/`lowestWant` API, 6 tuning numbers, `wantLine` and its 5 lines in 8 locale files. 386 lines. | wants tests in `happiness.test`, `rounda.test` (mend 6), `own.test`, `words.test` |
| The mood (bunting and shutters by happiness, the crowd's pace) | `1ce6fb65` | `mood.system.ts`, `mood.test.ts`, the garland, confetti and shutter meshes, `shutNow`. 457 lines. | `shut.test`, `testing/look.mjs` |
| Lamp oil and its kit (the mend includes it since Slice 04) | `97414f69` | `kit.show.ts`, `kit.lines.ts`, the kit crate mesh, `KIT`/`KitPiece`, `fitOut`, `kit`, the `no-oil` stop, the `oil` boat step and its 3 guide lines (9 languages), `firstboat.kit-short`, the crates and tags in `sea/start.ts`, the sunk hull's kit, the scene helpers `unfitted`/`fitted`'s oil. The masthead lamp now lights when she is mended (`SeaShow.lit`). 557 lines. | `kit.test` (rewritten), `steps.test`, `founder.test`, `scenes.test`, `hulk.test`, `firstlight.test` |
| Casks and courses of blocks at a lighthouse's foot; the duel's "Lost with her" | `82884e4e` | the casks/courses in `price.ts` `footLay` and `plain.show.ts`, `LighthouseSeen.given/owed`, `caskMesh`, `blockCourseMesh`, `LostWith`, `Came.lost`, `lostWords`, and 4 duel lines (9 languages). 230 lines. | `price.test` (rewritten), `slot.test`, `duel.test` |
| Workers and staffing | `b3d5f1d1` | `workers.system.ts` and its test (the shepherd, beekeeper and innkeeper drawn at places), `workDoors` and its walk (`staff.ts`), `Producer.worker`, `isShut`. 513 lines. Every producer is staffed, as before. | `staffing.test` (the work-door cases), `shut.test`, `chains.test`, `empire.test`, `lights-ready.test`, `pieces.test`, `work.test`, plus fakes in `gold`, `apprentice`, `carry`, `yards.system` tests |
| The garrison taken ashore (the landing) | `131353c2` | `setGarrisonAshore` and `NationsShow.ashore` (no caller), the squads' README lines. | none |
| The trees' timber mark (unshown since Slice 04d) | `b7a8b9ab` | `TIMBER_SVG`, the tree branch of `spar-hand.ts`, `hands.lines.ts` (2 lines, 9 languages), the guide's `hands.tree` fact. 103 lines. | `spar-hand.test` (rewritten) |

Already gone before this order, so nothing was left to remove: salvage boat and tow, fit-outs, squads and landing,
tide keepsakes, storyteller, lamplighter and fire circle, take-on and give, chapter cards, the old E-cast net, the
Axe tool, first-person felling and fishing. Only comments and save-reading for them remain.

**Old saves.** Cut fields are read and dropped:
- `sea.kit`, a sunk hull's `kit`, and `came.lost` in the duel's bag.
- A save from before Sea 15 still reads as sailed by its old oil flag.

Tested in `kit.test` (lamp oil, spyglass and grapnel aboard and on a sunk hull) and `duel.test`.

**Numbers**
- **Empire lines** (`.ts` and `.css` under `src/empire`, `src/life/lights`, `src/ui/lights`, `src/app/ready`):
  141,919 → 140,089, which is −1,830. Locale files: −45 lines.
- **An edit's cost** (`tools/edit-cost.mjs town,chains`). The Mac was heavily loaded: other agents doubled every
  number since Platform 19, and two runs of the same code differ by ±20%. So the totals cannot show the gain. The CPU
  profiles of the edits (`--prof`) can:
  - On the base, `countWants` took 11.2% (town) and 13.1% (chains) of the rules' look (`see`). `workDoors` took 0.5%.
  - After, both are absent from the profile.
  - On a quiet Mac, Platform 19 measured `countWants` at about 1.6 ms a call, twice an edit. So this is about 3 ms
    less per edit, off the look's 6 ms budget.
  - `restaff`'s goods eaten (`eatenNow`, `greenCols`) stays: it feeds the happiness factor on gold.
- **A frame's life cost** (`tools/empire-speed.mjs`, built game, 1440×900, 8 s). Two systems no longer run every
  frame (the mood and the workers). The measured change is inside the noise:

  | scene | JS life before | JS life after | JS heap before | JS heap after |
  |---|---|---|---|---|
  | `town` | 2.1 ms | 2.2 ms | 168 MB | 164 MB |
  | `open-sea` (loaded) | 5.6 ms | 4.0 ms | 123 MB | 158 MB |

  Heap differs by ±30 MB between runs on this machine.
- **Bundle:** JS 7,219,047 → 7,179,337 bytes (−39.7 KB). `lights-main` 229,343 → 226,340, gzip 80,561 → 79,537.
- **Gold:** the same. `ready=town` seed 7 gives a rate of 2.300 and happiness 74 before and after, every producer the
  same, checked in Node. The HUD in the pictures shows +1.5/s before and +2.3/s after only because the two pictures
  were taken at different moments of its count-up.

**Seen** (built game, port 5393, 1440×900, `.context/platform-26/` in this worktree):
- `after-town.png` and `before-town.png` (`ready=town&seed=7`) are the same town: the same stall, ripe bubbles and
  Missions.
- `after-open-sea.png` shows her masthead lamp lit, now that it follows the mend.
- `before-open-sea.png`.

**Checks**
- **Typecheck:** clean. eslint is clean on every changed file.
- **Free build:** the digest is `78d81893…` after every commit, and `tools/free-graph.test.ts` passes.
- **Tests run, all passing:**
  - `happiness`, `rounda`, `own`, `words`, `empire`, `chains`, `kit`, `sea/steps`, `voyage/founder`, `sim`.
  - `ui/lights/guide/*`, `i18n`, `duel`, `lighthouses` (price, slot, fallen-tower, firstlight), `nations`.
  - `staffing`, `gold`, `yards.system`, `life/lights/work/*`, `away`, `spar-hand`, `lights-ready`.
- **Failing before and after:** these fail on `3dd7994a` exactly the same, which I checked in a base checkout:
  - `sea/scenes.test` "duel-two" and `hulk.test` "its scene opens": no voyage in the boot.
  - `ready/work.test` "the lane has gaps to pave".
  - `ready/pieces.test` "ready=works": 3 sawpits, not 2.
- **Small edits to shared files:** `src/empire/lights/empire.ts`, `shared/context.ts`, `shared/state.ts`,
  `home/tuning.ts`, `sea/tuning.ts`, `lights-api.ts`, `src/app/lights-ready.ts`, the 8 locale files.
  `tools/empire-speed.mjs` gained a `town` scene.

**Not done (kept, because the live game uses them)**
1. **Lend and felling by hand.** The right-click "Fell a tree" mission sends a feller through `lend`
   (`lend.ts`, `lend.system.ts`).
2. **The taught trades** ("apprentices": the woodcutter after three trees, the rock fisher, the gatherer). They pay
   blocks and gold in a live game. Cutting them changes the economy.
3. **The first night's spars.** They are still reachable: if no roof is up by the first dusk (315 s of play), the
   night starts as before.
4. **Happiness.** It still multiplies gold (×0.6 to ×1.5) and gates settlers, though nothing shows it. Its goods-eaten
   walk is most of `restaff`'s cost.
5. **The carriers** (`carry.system`) and the carried-legs veto (`shut.system`). They are the drawn bread chain.

**Asks**
1. Director or Derek: should the taught trades go (item 2), and should happiness stop changing gold (item 4)?
   Either one changes how much a town earns, so I did not do them here. Cutting happiness would also take most of
   the ~2 ms `restaff` costs on an edit.
2. The first night's spars (item 3) should either go, or the night should never begin. That is the Home owner's
   call.
3. The four failing tests above need an owner. The two scene tests (`duel-two`, `hulk`) look like one cause: the
   boot has no voyage in it.
