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

### Done (all four items, each with a passing test)
- **The claim.** `ctx.claimLighthouse(claim)` (types in `src/empire/lights/lighthouses/claim.ts`), called from a
  `<name>.rules.ts` inside `install`. Its handle answers `place`, `state()`, `given(what)` and `begin()`. A claim
  sets the number's gold, its carried things, its `ground`, its `ready` and its `gift`. Two claims on one number
  throw `two lighthouses claim number 4: 'one-rock' and 'two-rock'`. A number nobody claims is plain:
  `CHAIN.gold` (and `CHAIN.six`, `CHAIN.great`), `CHAIN.carried = { 2: 4 oil, 3: 40 blocks }`, and a gift of
  `CHAIN.plainGift = 12` blocks. A fort stays 0 gold and is refused whatever claims it.
- **Carried things.** `CARGO` is in `lighthouses/tuning.ts`. `owed`, `load`, `aboard`, `carryUp` and
  `relightBlock` are on the Empire. The save is `s.chain = { begun, given, aboard }`. The first `carryUp` and
  `begin()` now write `s.chain.begun`.
- **Foundering** is handled inside the chain's own files, so nothing is lost. If her hull sinks after the load
  went aboard, the load is written into that sunk record's `hold` (`{ oil, blocks }`) and `aboard()` reads empty.
  Once the record is gone (`afloat`), the load is aboard again. This is worked out on the chain's next call
  (`settle`), not inside `sink`; see Traps.
- **The gifts.** Sea's `relight` asks `ctx.relightBlock(id)`, takes the gold (last and whole), records the
  lighthouse lit, emits `relit` as before, then calls `ctx.lighthouseRelit(id)`. That runs the claim's `gift()`
  once, or adds the plain 12 blocks (blocks `why: 'lighthouse'`), and emits `lighthouseGift`.
- **The voyage.** `VoyageRules` gains an optional `relightBlock?(id)`. `offersRelight` hides the offer for
  `asleep`, `fort`, `guarded` and `owed`. It keeps the offer when only gold is short, so the price still shows and
  `relight()` answers `'gold'` as before.
- **Checks:**
  - Tests:
    - `lighthouses/` 22 (`price.test.ts` is new).
    - The voyage (one new test for the offer).
    - Sea, shared, finds, litwater, stage4, chapters, `life/lights/finds`, `life/lights/sea`, `lights-ready`,
      `app/ready`, sim, empire: all pass.
  - Typecheck is clean, and eslint is clean on the changed files.
  - The Free build line is still `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.

### Not done
- `ground` is applied to the light `relight` returns and to `ctx.lighthouseReach(id).light`. On reopening, though,
  `lights()` (`shared/light.ts`, Platform's) rebuilds every relit beacon at 16, so a claim's `ground` is lost after
  a reload. See Asks. No claim sets `ground` yet.
- A fort's number (6) is lit by beating its nation, never by `relight`, so a claim's `gift()` on a fort number is
  never called. 06 will need the chain to notice the fort lit, or Fighting to call `ctx.lighthouseRelit`.

### The names other areas call
- Ctx (`shared/context.ts`, the Lighthouses section):
  - `claimLighthouse(claim: LighthouseClaim): LighthouseHandle`
  - `relightBlock(id): RelightBlock | null`
  - `lighthouseRelit(id): void` (Sea's relight only).
- `LighthouseClaim` is `{ n, name, gold, carried?: { what: Carried; count }[], ground?, ready?: () => boolean,
  gift: () => void }`.
- `LighthouseHandle` is `{ readonly place: LighthousePlace | null; state(): 'lit'|'contested'|'dead';
  given(what): number; begin(): void }`. `place` is a getter: the world's chain is handed over after content
  installs, so read it later, never in `install`.
- Empire (`lights-api.ts`, added only):
  - Types: `Carried = 'oil' | 'blocks'` and `RelightBlock = 'asleep' | 'fort' | 'guarded' | 'owed' | 'gold'`.
  - `owed(id): Partial<Record<Carried, number>> | null`. Each kind the price has, with what is still owed
    (0 = all set down). A lit lighthouse gives `{}`; an id outside the chain gives `null`.
  - `load(what, craft: 'first' | shipId = 'first'): number`, the count that went aboard.
    - The craft must be the first boat mended and not lying sunk, or a launched ship.
    - It loads her kind's trip, less what of that kind is already aboard. It also stops at what all dead
      lighthouses still owe, and at what she can pay: gold / 50 for oil, her blocks for blocks.
    - Oil costs 50 gold a cask. Blocks are taken out (`s.lost.blocks`).
    - Only one craft carries at a time: any other craft gets 0.
  - `aboard(): { oil, blocks, craft }`.
  - `carryUp(id): Record<Carried, number>`, what was set down.
    - It sets down only what this lighthouse still owes, and nothing while `ready()` is false.
    - It marks the lighthouse contested.
    - It emits `carried` for each kind.
  - `relightBlock(id): RelightBlock | null`. The checks run in order: asleep, fort, guarded, owed, gold. It answers
    `null` for an id outside the chain and for one already lit; the "already lit" check belongs to relight.
- Events:
  - `carried: { id, what, n, given, of }`.
  - `lighthouseGift: { id, name }`, where `name` is the claim's name, or the id for a plain lighthouse.
  - The `blocks` event's `why` gains `'lighthouse'`.
- `CARGO` and `CHAIN.carried` / `CHAIN.plainGift` live in `lighthouses/tuning.ts`. `CARRIED` is in `lighthouses/state.ts`.

### A lighthouse's `<name>.rules.ts`, in ten lines
```ts
export default defineRules<{ beaten: boolean }>({
  name: 'wreckers-rock',
  read: (saved) => ({ beaten: !!(saved as { beaten?: unknown } | undefined)?.beaten }),
  install({ ctx, bag }) {
    const me = ctx.claimLighthouse({ n: 4, name: 'wreckers-rock', gold: 2600, ready: () => bag.beaten,
      gift: () => ctx.payGold(1500, key(me.place!.x, 0, me.place!.z), 'salvage') });
    return { api: { engage: () => me.begin(), won: () => void (bag.beaten = true) } };
  },
});
```

### What changed for existing scenes and old saves
- Old saves: `s.chain` gains `given: {}` and `aboard: { oil: 0, blocks: 0, craft: 'first', since: 0, sunk: null }`.
  A missing, string or junk chain, a negative aboard, or a string `given` all read as empty. What was lit stays
  lit and is never given a gift: gifts are given only when `relight` lights it. The four fixtures of 02 load
  (tested both ways). The save's version stays 1.
- Numbers 2 and 3 now need 4 casks of oil and 40 blocks carried out before their gold is taken. With no chain
  handed over, the second and third beacon finds of a test (by number) are these. Relighting number 1 now also
  pays 12 blocks (the plain gift).
- No prepared scene relights anything but number 1 (`lights-ready`'s chapter 4) or a fort (battle), so none
  changes beyond those 12 blocks.
- In `chain.test.ts`, the "out of order" test now relights number 4 (2,600), not 3.

### Traps
- The founder hand-over is lazy. Until the chain is next called (`aboard`, `load`, `carryUp`), Sea's `sunk()` shows
  the new hull's hold empty. A shell that draws the hold on `foundered` should call `e.aboard()` first. It is
  never doubled or lost, across reloads too.
- `voyage.relight()` (not mine) checks only gold. If the bubble is ever forced while `owed`, it starts the row
  and then `rules.relight` refuses at the lamp. `offersRelight` now keeps the bubble from showing.
- Claims are made in `install`, before `setLighthouses`. A claim by number is fine; `place` is null until then.
- `ready()` is called by `relightBlock` and `carryUp`, and by `offersRelight` every frame. Keep it cheap and pure.

### Asks
- Platform: in `shared/light.ts`, `lightApi().lights()`, have `beaconLight` take
  `ctx.lighthouseReach(r.id)?.light` when it is there, so a claim's `ground` holds after a reload.
- Platform/director: the README's contracts list should gain "Sea calls lighthouses' `relightBlock` and
  `lighthouseRelit`; content calls `claimLighthouse`". `src/empire/lights/README.md` is not in my list.
- Sea (04): call `e.aboard()` after `foundered` before drawing the hold. Better still, Sea's `sink` could call a
  chain hook so the hold is filled at once. Put the load/carry offers behind `owed(id)`, with
  `load(what, craft)` and `carryUp(id)`.
- Sea: `life/lights/ships/start.ts`'s `skiffRules` should pass `relightBlock: (id) => empire.relightBlock(id)`,
  and `lighthousePrice` too (02's ask).
- Fighting/06: a fort number's claimed `gift()` needs a call to `ctx.lighthouseRelit(id)` when the nation is beaten.
