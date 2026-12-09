# Requests from the town owner

Small changes made outside the town owner's own files, each marked `EMPIRE-REQUEST(town)` in the code.

1. **`src/life/dusk/beam-target.ts` (new) and `src/life/dusk/beam.behaviour.ts`** (nobody's folder).
   Design 6.6: with a sound lighthouse a raid's warning is 75 seconds "and its beam swings to the
   ship". The raid system sets a target on the stage while a raid's sail lies on the horizon; the beam
   behaviour then shows at full strength whatever the time of day and swings round to it instead of
   sweeping. With no target (Free build, always) it is exactly as before.

2. **`src/parts/people/loads.ts`** (shared): a new load `'gold'`, a sack of gold slung on the back
   (raiders and the tax collector carry it). Nothing in Free build carries it.

3. **`src/parts/actors/ships/paint.ts`** (shared): `GIFT_LOOK`, the gift ship's livery (gold-and-white
   striped sails, gold-and-white pennant). No town ship is ever given that look.

4. **`src/life/empire/cannon-hit.ts`** (the pieces owner's file in my folder): now one hit through
   `Raid.hitVessel` (the hull count). `src/life/empire/cannon.test.ts` attaches the town's stand-in
   empire instead of `{}` (an empty object crashed the empire systems).

## For the session owner

- `&raid=now` is not "due at once": the ledger's `raid.due()` still waits `RAID.afterArrival` (three
  minutes of play) after arriving. A real run had to wait it out.

## For the interface owner

- When a raid's ship gets away, `raid.lost(coins)` is called and `ended('looted')`, but the coin
  count shows nothing of it (the coins left the count when their sacks were taken). A line under the
  count ("Raiders got away with 25 coins") would make the loss read.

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

## The gift crate by crate (2026-12-09, after the first real play)

5. **`src/empire/api.ts`** (frozen, optional additions): `EmpireStage.giftCrate?(rank, stock)` and
   `EmpireState.giftOpened?: StockId[]`.
6. **`src/empire/empire.ts`, `src/empire/rank.ts`** (the ledger's): `giftCrate` gives one crate's stock
   at once and records it; `landGift` (at `giftLanded`, and `grantRank`) gives only the crates not yet
   opened.
7. **`src/ui/empire/counts.ts`** (the interface's): a stock whose crate has opened is on the tray at once
   while the rest of its rank's gift is still coming ashore.

For the voyage owner: `requestSpots(stage)` in `src/life/empire/requests.system.ts` gives where the
request bubbles are (world middle and radius), to keep the wheel clear of them.

## Settled at the integration (feat/empire, 2026-12-09)

- `&raid=now` skips the wait after arriving (`debugRaidNow`).
- The interface shows a raid's loss in one line under the coins and sends `empire_raid`.
- The sea's wheel steps aside from the request bubbles with the town's `requestSpots(stage)`.
- The crate-by-crate marks (counts.ts, rank.ts, empire.ts) are settled: kept as they are.
