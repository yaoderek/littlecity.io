# Requests from the pieces owner

Each change below is in another owner's file, marked `// EMPIRE-REQUEST(pieces)` in the code.

## Changed in other owners' files

| File (owner) | Change | Why |
|---|---|---|
| `src/life/mischief/engine.ts` (town) | `CATCH` gains `cannon: 0.3`, `flag: 0`; `worsen()` returns false for a Flag | `Record<Kind, …>` must name the two new kinds; design 7: a Flag takes no damage. Free build has neither kind, so nothing moves there. |
| `src/resolve/engine/hash.ts` (frozen, Stage 0) | Empire's kinds get codes after the four floors | Otherwise a cannon's code was undefined. Free build's codes (and so every Free build hash) are unchanged. |
| `src/resolve/facts/occupancy.fact.ts` (frozen, Stage 0) | kind codes from `EVERY_KIND` (Free build's fourteen first, then cannon, flag) | Otherwise a cannon or flag cell read as empty to rules that scan occupancy. Free build's codes unchanged. |

## Asked of other owners

- **Ledger (the gate) or interface:** a placed Flag should carry the empire's colour:
  when the player's hand places a `flag`, set the edit's `color` to `state.colour` (the
  palette index of the first house placed). The flag's banner is drawn from its block's
  colour (`src/gen/flag/`), as every piece is; nothing else can carry it to a generator.
- **Interface:** Empire's tray should list `EMPIRE_KINDS` (from `@/core/kinds`) after
  `allPieceIds()`; `allPieceIds()` itself stays Free build's. The two `pieceInfo` lines
  (label, hint, drawer) and the two icons are in `src/ui/pieces.ts` and `src/ui/icons.ts`.
- **Interface:** Empire's almanac shows `EMPIRE_ENTRIES` from `src/guide/entries.ts` (its own
  group, `EMPIRE_GROUPS`); `ENTRIES`, `GROUPS` and `COLLECTION` stay Free build's.
