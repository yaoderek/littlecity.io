# 03 the price being paid, and the slot's rules                                    (core)
Model: Opus   Branch: studio/lighthouses/03-the-price-and-the-slot   From: lights/main once 02 has merged
Starts: after 02. May run beside 04 (04 is all under `src/life/`). Browser: no.

## What the player gets
A lighthouse can cost more than gold: casks of oil or blocks carried out by boat, a boatload at a time,
kept there as they arrive. When the whole price is paid it is relit and its gift comes home, once. Each
lighthouse can now be one folder with its own price, guard and gift.

## Done when
**1. The claim.** The chain (`src/empire/lights/lighthouses/`) gives content `ctx.claimLighthouse(claim)`,
called from a lighthouse's `<name>.rules.ts` inside `install`:
`{ n, name, gold, carried?: { what: 'oil' | 'blocks'; count: number }[], ground?: number,
ready?: () => boolean, gift: () => void }`. It answers a handle: `place` (the lighthouse of 02), `state()`,
`given(what)`, `begin()` (marks it contested: a guard engaged). `ready` is the guard and trick in one
question: may the price be paid now (default yes). `ground` is the columns of land it clears (default 16,
`BEACON_REACH`). Two claims on one number are refused the way two contents of one name are
(`collectRules`), naming both. A number nobody claims is plain: `CHAIN.gold`, the carried things of
`CHAIN.carried = { 2: [{ what: 'oil', count: 4 }], 3: [{ what: 'blocks', count: 40 }] }`, and
`CHAIN.plainGift = 12` blocks.

**2. Carried things.** `CARGO = { oil: { gold: 50, trip: { first: 2, skiff: 2, cog: 6, galleon: 12 } },
blocks: { trip: { first: 10, skiff: 10, cog: 30, galleon: 60 } } }`. Calls on the Empire (add only):
- `owed(id)`: what that lighthouse still wants, by kind.
- `load(what)`: with the boat mended, loads one boatload for her kind, or less if less is owed by the dead
  lighthouses that want it or she has less; oil takes 50 gold a cask, blocks come out of her blocks.
  Answers how many went aboard. `aboard()` answers what she carries (saved in `s.chain.aboard`).
- `carryUp(id)`: sets down what is aboard that this lighthouse still wants (saved in `s.chain.given[id]`),
  marks it contested, emits `carried { id, what, n, given, of }`. What is set down is never lost.
- If she founders, what is aboard goes into the sunk record's `hold` (Sea's `founder` keeps one) and
  comes back aboard when she is raised; if that cannot be done in the chain's own files, it is lost and
  the Result says so.
- `relightBlock(id)`: `null`, or why not: `'asleep'` (the Great one before the ten), `'fort'`, `'guarded'`
  (`ready()` is false), `'owed'`, `'gold'`. `relight(id)` goes through it.

**3. The four gifts, in the chain and nowhere else.** `relight(id)`: takes the gold, records it lit, calls
the claim's `gift()` once (or adds the plain 12 blocks), emits `relit` as today and
`lighthouseGift { id, name }`. A lighthouse already lit in an old save is not given its gift again.

**4. Tests** in `src/empire/lights/lighthouses/`, with a lighthouse defined in the test itself through
`createEmpire(seed, saved, now, [rules])`: dead, then contested after the first `carryUp`, then lit; the
gold is taken last and whole; `ready` false blocks it; the gift comes once; two claims on one number are
refused; a broken `s.chain` (given a string, aboard negative) reads as empty; the fixtures of 02 still load.
Targeted tests pass and the free-build digest is unchanged.

## Director's notes (2026-12-13, from 02's Result; 02 merged as `9dcb5dc4`)
- Nothing writes `s.chain.begun` yet: `begin()` and the first `carryUp` do.
- The voyage's `offersRelight` (`src/empire/voyage/`) still offers the Great one before the ten are lit;
  the rules refuse it. Make the offer ask `relightBlock(id)` so what is offered is what can be done. This
  one function is yours; Sea's order 04 is working in `src/life/lights/sea/**` and `finds/**` beside you
  and puts the right price on screen (`lighthousePrice(id)` of the one she lies off), so leave those.
- Where a seed has no Red Sails fort, number 6 is plain at 4,500 gold (02 added it): keep it in `CHAIN`.
- Seed 7's places from number 3 on differ from the survey's trial (02's Result has the table). The rule
  as written stands; the brief's distances are stale and are mine to correct.
- Home's order 03 is changing `src/empire/lights/home/**`, `lights-api.ts` and `shared/state.ts` beside
  you: in shared files add, do not rearrange.

## Yours to touch
`src/empire/voyage/` (`offersRelight` only); `src/empire/lights/lighthouses/**`; `src/empire/lights/shared/context.ts` (the claim's lines);
`src/empire/lights-api.ts` (add only); the `relight` body in `src/empire/lights/sea/rules.ts`.

## Read
The brief's top (`docs/studio/areas/lighthouses.md`), `src/empire/lights/shared/content.ts` (how a folder's
rules are found and installed), `src/life/lights/sea/met/driftwood/driftwood.rules.ts` (a rules file).

## Not in this order
Anything on screen (05 draws loading, carrying and the gift). Any real lighthouse's folder (06). Guards.

## Result   (the builder fills this in, then stops)
