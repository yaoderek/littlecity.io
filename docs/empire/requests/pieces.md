# Requests from the pieces owner

Each change below is in a file that is not mine, marked `// EMPIRE-REQUEST(pieces)` in the code
(the test-file edits only add the two new roles to a list).

## Changed in other owners' files

| File (owner) | Change | Why |
|---|---|---|
| `src/life/mischief/engine.ts` (town) | `CATCH` gains `cannon: 0.3`, `flag: 0`; `worsen()` returns false for a Flag | `Record<Kind, …>` must name the two new kinds; design 7: a Flag takes no damage. Free build has neither kind. |
| `src/resolve/engine/hash.ts` (frozen, Stage 0) | Empire's kinds get codes after the four floors | Otherwise a cannon's code was undefined. Free build's codes, so every Free build hash, are unchanged. |
| `src/resolve/facts/occupancy.fact.ts` (frozen, Stage 0) | kind codes from `EVERY_KIND` (Free build's fourteen first, then cannon, flag) | Otherwise a cannon or flag cell read as empty to rules that scan occupancy. Free build's codes unchanged. |
| `tools/guide/main.ts` (frozen tools) | looks entries up in `ENTRIES` + `EMPIRE_ENTRIES` | so `npm run guide -- cannon flag` draws their pictures, and a full run does not delete them |
| `tools/translate/lines.ts` | registers `EMPIRE_GROUPS` and `EMPIRE_ENTRIES` lines | so their almanac text is in the translation list |
| `src/ui/pieces.ts`, `src/ui/icons.ts` (interface) | the two `pieceInfo` lines and the two icons (allowed by my brief) | |
| `src/townmaker/townmaker.test.ts` | `'cannon', 'flagstaff'` added to its every-role list | the type check there requires every role to be listed |
| `src/empire/empire.ts` (ledger) | the gate gives a placed Flag `color: state.colour` (once the empire has a colour) | design 7: a Flag flies the empire's colour; the gate is where the hand's edits are already rewritten. Test: `src/empire/flag-colour.test.ts` |
| `src/life/raid/raid.ts` (town) | the raid's "everybody run" skips a resident on the cannon chain's plan or a `cannon:` step | a gunner sent to a gun stands to it instead of fleeing (otherwise a gun near the landing never gets a gunner). Free build has no cannons, so no such plan |
| `src/empire/jobs/index.ts` (jobs) | `createEmpireJobs` registers `createCannonJob()` and starts it on `onCannonTap` | tapping a gun during a raid starts the cannon job |

## Asked of other owners

- **Session (or interface):** make the jobs: `createEmpireJobs({ view, session, parent: ui.el, hud: ui.hud })`
  from `src/empire/jobs/index.ts` when an empire is played (no branch does yet; only the jobs' dev page).
  Until then the town's guns fire and are crewed, but a tap on a gun starts nothing.
- **Ledger:** `src/empire/empire.test.ts` has two failures on the merged tree that are not from the pieces
  ("a run places as many as stock allows…", expected 16 got 19; "left is always owned less the census");
  they fail the same with the pieces' one-line gate change taken out.
- **Interface:** Empire's tray lists `EMPIRE_KINDS` (from `@/core/kinds`) after `allPieceIds()`;
  `allPieceIds()` stays Free build's. Empire's almanac shows `EMPIRE_GROUPS` / `EMPIRE_ENTRIES` from
  `src/guide/entries.ts` after Free build's groups.

## Settled at the integration (feat/empire, 2026-12-09)

- The jobs are made by main.ts in the real mode; the cannon job starts from a tap on a gun (the town's tap target, and the interface with a power in hand).
- The ledger's two tests pass on the merged tree.
- The raiders' nest's Flags are the raiders' banner: red with a black band on a dark staff (src/gen/flag/raiders.ts; the nest's world is marked by src/empire/sea/start.ts).
