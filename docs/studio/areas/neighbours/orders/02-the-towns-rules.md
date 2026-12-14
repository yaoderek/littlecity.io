# 02 the towns' rules            (core, rules; no browser)
Model: Opus   Branch: studio/neighbours/02-the-towns-rules   From: lights/main at bd711a2b or later
Starts: now. May run beside anything outside `src/empire/lights/neighbours/`. Browser: no. About 120 turns:
stop at 140 whatever is left, with the Result written.

## What the player gets
Nothing seen yet: the rules every later order draws on. A town can be hailed, carried her want, traded
with, warmed or cooled, and asked to join for a price; and a want, a cargo and a kind of town are each one
folder of new files.

## Done when
- **Hail.** `neighboursApi.hail(id)` meets a town (if unmet) and gives +5 standing once; a second hail
  gives nothing. `hailWords(id)` returns what she says, by key: her make, her want, her terms when
  friendly, and a warning of red sails when a nation is placed and not yet met (the line keys live in the
  town's kind, below).
- **Her want, carried.** The boat's hold takes one load of a good: `takeOn(good)` at Home's pier spends
  one of `stock(good)` (refused at none, or with something aboard); `give(id)` at her pier lands it: +8
  standing, her want marked met, the next want in her kind's list becomes hers. Saved in the empire.
- **Standing.** In `tuning.ts`: hailed +5, deal +4, want +8; her trader leaves with nothing -3; a gun fired
  within `TOWN_REACH` of her -10 (an event Fighting already raises, or a call for it); one in-game day with
  none of these drifts 1 toward 25. Stance bands stay (wary under 25, friendly from 50). The 50-gold gift
  goes from the rules and the card (`gift` removed; old saves load).
- **Joining for a price.** `askToJoin(id)` works when she is friendly and the price is paid: 800 for the
  first town asked, 1,200 for the next (the Mole town joins only through lighthouse 5, order 05). It
  replaces standing 80 plus ten minutes. Her light becomes yours (`own.ts`, as a Flag does today).
- **Three slots**, by HOW-TO-WORK "Adding one piece of content", loaded by file name, each with `README.md`
  (at most 40 lines) and `_template/`:
  - a town's want, `src/life/lights/towns/wants/<name>/`: the good, loads, standing, her words, the thing
    she sets on her pier when it is met. One entry, `apples/`, from today's `FIRST_WANTS`.
  - a trader's cargo, `src/life/lights/towns/cargo/<name>/`: brings or takes, which good, its price rule,
    its crate's look. Two entries from today's two deals, `blocks/` and `a-load/` (same numbers).
  - a kind of town, `src/life/lights/towns/kinds/<name>/`: which town-maker characters it covers, what
    she makes (today's `MAKES`), her wants in order, her hail lines, her pier life by stance. One entry,
    `harbour/`, covering every character until 07 adds more.
- **Tests** through `createEmpire` for each step above, and a save from before this order loads with every
  town's stance and route as it was. The Free digest is unchanged.

## Yours to touch
`src/empire/lights/neighbours/**`, `src/empire/lights/shared/own.ts`, `src/life/lights/towns/{wants,cargo,
kinds}/**`, the towns' test files, `src/ui/lights/towns.ts` only to take the gift button off.

## Read
`docs/studio/areas/neighbours.md` (top), `src/empire/lights/neighbours/rules.ts`,
`src/life/lights/sea/met/driftwood/` (a slot entry as it should look).

## Not in this order
Anything seen: the hail act, crates, banners, the join moment (03 to 05). Nations (06). Lighthouse 5.

## Result (the builder fills this in, then stops)

Done (branch `studio/neighbours/02-the-towns-rules`, commits b8452b3f, 464f96dc, c7e796e5 and this one):
- Hail: `neighboursOf(e).hail(id)` meets an unmet town and gives +5 once; meeting by sailing near gives nothing
  now. `hailWords(id)` returns keys with {town}, {good} or {gold}: greeting by stance, her make, her want's
  asking, her terms (her join price) when friendly and not joined, and the red-sails warning while that fort is
  placed and neither noticed nor beaten. A town met in an old save reads as hailed.
- Her want, carried: `hold`, `takeOn(good)` (one of Home's stock, from the seller with most above what it keeps;
  'none' or 'aboard', the latter also while the chain has oil or blocks aboard) and `give(id)` ('empty',
  'unwanted', 'unknown'; else +8, her want met and the next of her kind's list hers). Saved in
  `state.content['@neighbours']` (bag.ts), read so that a missing or broken bag never throws.
- Standing (neighbours/tuning.ts STANDING): hailed 5, deal 4, want 8, trader leaving with nothing -3, gun -10
  through `gunFired(x, z)` within TOWN_REACH, a quiet town day drifts 1 toward 25 (met, not joined). Bands
  unchanged. The gift button is off the town's card; its numbers stay only for the shim below.
- Joining: `askToJoin` takes 800 for the first town asked, 1,200 after (JOIN.prices; the count is saved);
  `joinPrice(id)` and `joinWhy(id)` say why not. Standing 80 and ten minutes are gone. Her land is yours through
  look.ts's joined towns as before; own.ts's header now says so.
- Slots under `src/life/lights/towns/`: wants (`apples/`), cargo (`blocks/`, `a-load/`, each at today's
  numbers, checked equal to `drawDeals` over many seeds and calls) and kinds (`harbour/`, every character, its
  lines in nine languages). Each has a README and `_template/` (files end `.txt` so no glob loads them). The
  registry and `define*` are `src/empire/lights/neighbours/slots.ts`.
- Tests: `src/empire/lights/neighbours/neighbours.test.ts` (15, through createEmpire with the four entries,
  including an old save with no bag and a broken bag) and one test per entry.

Tests run (all pass): the new ones, towns, war, raids, own, stage4, app/ready/pieces5, ui/lights/towns,
i18n/content and shared/content tests; typecheck; lint on the changed files. Digest unchanged (78d81893…).

Not done: no picture (order has no browser). The Mole town's exclusion is order 05's.

Traps:
- In the game today nobody calls `hail`, `takeOn` or `give` yet (order 03's show), so until then a town met by
  sailing near starts at 30 with no +5. Her want also rotates to a town's own `wants` only when that want
  exists; with only apples installed every town's want is apples, Far's included.
- The new methods are on the empire at runtime but not in the `Empire` type: read them with
  `neighboursOf(e)`.

Asks:
- Fighting: call `neighboursOf(e).gunFired(x, z)` where a gun fires (its -10 is wired only through that call).
- Lighthouses: the chain's `load()` should refuse while the towns' hold is full (`neighboursOf(e).hold`); this
  side already refuses while the chain has cargo aboard.
- The gift can go fully once `src/app/lights-ready.ts` (raidFrom, line 631), `src/app/ready/ships.ts`
  (befriend, line 274) and `src/empire/lights/raids.test.ts` stop calling `e.gift`, and `gift` leaves
  lights-api.ts; it is kept as a shim with a comment until then.
- World: export the town-maker's `MAKES` (src/world/big/towns.ts) so the harbour kind's test can compare it.
- Director: whether to name the Neighbours methods in lights-api.ts's `Empire`.

## Director's notes (before the start, 2026-12-14)
From lights/main at b8ef4734 or later. Every line a town says goes in its kind's `*.lines.ts` in nine languages
in the same change. Coins: joining and a deal are one-time things and may show a coin; steady income never does.

## Director's notes (after the merge, 2026-12-14)
Merged. The new methods stay behind `neighboursOf(e)`, not in the `Empire` type. Cards: Fighting calls `gunFired`;
the lighthouse chain's `load()` refuses while the towns' hold is full; `gift` leaves when its three callers do.
