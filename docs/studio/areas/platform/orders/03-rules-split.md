# 03 the rules split by area                                                   (core)
Model: Opus   Branch: studio/platform/03-rules-split   From: lights/main at ca657242
Worktree: /Users/yaoderek/conductor/workspaces/littlecity/prague/.context/wt-studio-split   No browser.

## What the studio gets
`src/empire/lights/empire.ts` (2,295 lines, edited by every area in the first build, the source of most
merge conflicts) becomes a thin assembler. Each area's rules and each area's tuning numbers live in that
area's own files, so two areas' builders never edit the same rules file.

## Done when
- The rules are in four area folders, `src/empire/lights/{home,sea,fighting,neighbours}/`, plus a small
  shared part (the save's shape, the clock, light and territory, gold's ledger) in `src/empire/lights/shared/`
  or left where it is. `empire.ts` only assembles them and is under about 300 lines.
- `tuning.ts` is split the same way; `tuning.ts` itself re-exports, so nothing that imports it changes.
- `src/empire/lights-api.ts` exports exactly what it exports now. No file outside `src/empire/` changes.
- **Behaviour does not change at all.** `node tools/digest.mjs | shasum` (the whole digest, Empire lines
  included) prints the same sum before and after: record both. Every test under `src/empire/` passes
  untouched, `sim.test.ts` included; tests move with their rules only if they must, and their bodies do
  not change. Typecheck and lint pass.
- The existing small files (`gold.ts`, `happiness.ts`, `chains.ts`, `towns.ts`, `raids.ts`, `war.ts`…) are
  moved into their areas where that is plainly right; say in the Result where each thing went and which
  calls cross from one area to another (those crossings are the contracts the director keeps).
- A `src/empire/lights/README.md` of at most 40 lines: the folders, what the assembler does, and how an
  area adds a rule without touching another area's files.
- Commit in steps (one area moved per commit), so a cut-off loses little.

## Yours to touch
`src/empire/lights/**`, `src/empire/lights-api.ts` (its exports unchanged).

## Read
`docs/studio/areas/platform.md` (top). The area list: Home is landfall, settlers, jobs, work and chains,
happiness, days and nights; Sea is sailing, finds, ships and the shipyard; Fighting is raids, cannon,
battles, squads, Mend, powers; Neighbours is towns, traders, standing, nations.

## Not in this order
Any change to a rule or a number. The shell, the scenes and the language files (order 04, after this).
Splitting `sim.ts` (it may stay whole and import from the areas).

## Result   (the builder fills this in, then stops)
