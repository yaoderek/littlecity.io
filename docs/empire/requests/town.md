# Requests from the town owner

Small changes made outside the town owner's own files, each marked `EMPIRE-REQUEST(town)` in the code.

1. **`src/life/dusk/beam-target.ts` (new) and `src/life/dusk/beam.behaviour.ts`** (nobody's folder).
   Design 6.6: with a sound lighthouse a raid's warning is 75 seconds "and its beam swings to the
   ship". The raid system sets a target on the stage while a raid's sail lies on the horizon; the beam
   behaviour then shows at full strength whatever the time of day and swings round to it instead of
   sweeping. With no target (Free build, always) it is exactly as before.

2. **The gift ship's pictures** (`src/life/empire/gift.system.ts`, `GIFT_PICTURES`): a copy of design
   6.4's gift table as pictures, show only. When the ledger's `src/empire/rank.ts` lands, read the
   rank's gifts from it instead (which stocks, so which crates).

3. **Gold sacks carried by raiders** are drawn with the ordinary `'sack'` load (a grain sack) plus a
   glint over it (`src/life/empire/sacks.system.ts`). A proper gold sack in the hands needs a new
   `Load` in `src/parts/people/loads.ts` (shared); not done, to keep Free build's people untouched.

## For the interface owner

- `tapAt(stage, ray)` in `src/life/empire/taps.ts`: call it first for a click with no tool held;
  `true` means the town took it.
- `setCoinTarget(() => [x, y] | null)` (same file): where the coin count is on the canvas (CSS
  pixels), so collected coins fly into it.
- `onTownTap(stage, 'request', ({ n }) => …)`: a resident with a request was tapped: open "The town
  asks". `onTownTap(stage, 'slip', ({ yard }) => …)`: the empty slip of a shipyard was tapped: show
  the price tag to lay a keel.

## For the pieces owner

- `hitLongship(stage, x, z): boolean` in `src/life/raid/gold.ts`: a cannon ball landing at (x, z);
  one hit on a raid's longship (or a boat) lying there. True when something was hit.
