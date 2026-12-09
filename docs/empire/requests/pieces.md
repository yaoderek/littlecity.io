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

## Asked of other owners

- **Ledger (the gate) or interface:** a placed Flag should carry the empire's colour: when the
  player's hand places a `flag`, set the edit's `color` to `state.colour`. The banner is drawn from
  its block's colour (`src/gen/flag/`); nothing else can carry it to a generator. (Today a Flag
  placed with colour 0 flies a gold banner.)
- **Interface:** Empire's tray lists `EMPIRE_KINDS` (from `@/core/kinds`) after `allPieceIds()`;
  `allPieceIds()` stays Free build's. Empire's almanac shows `EMPIRE_GROUPS` / `EMPIRE_ENTRIES`
  from `src/guide/entries.ts` after Free build's groups.
- **Town (taps) and jobs (frame):** tapping a cannon during a raid starts the cannon job. The tap:
  `cannonTarget(stage, cell)` from `src/empire/jobs/cannon.ts` returns the job's target, or null
  when there is no raid or no gun there; then `frame.start('cannon', target)`. The jobs owner
  registers `createCannonJob()` from the same file.
- **Town (raids):** `src/life/empire/cannon-hit.ts` `hitLongship(raid, vessel)` is the one place a
  cannon ball hurts a longship. It stands in with one damage stage per hit (the raid's own `hit()`).
  When the Empire hull count lands (design 6.6: 4–10 hits by rank), its body should call the town
  owner's function for one hit instead.
- **Session:** nothing extra: the cannon system starts by itself once `attachEmpire` has been called
  on the stage (even after the town opened), and stops and bakes everything back if it is taken off.
