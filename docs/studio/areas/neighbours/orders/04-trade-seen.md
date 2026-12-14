# 04 trade seen            (core, life and screen; by eye)
Model: Opus   Branch: studio/neighbours/04-trade-seen   From: lights/main with Neighbours 03 merged
Starts: after 03, and after Sea 06b (the trader's berth) merges, or with Sea's lead's word that this order
takes the trader's part of it. May run beside 05. Browser: yes. About 130 turns: stop at 150 whatever is
left, with the Result written.

## What the player gets
Haverstock's cog comes in to her own berth at your pier, never on your boat; you pick a deal on her and
watch your people carry crates down to her and up from her, then she sails home. A friendly town shows it:
her banner green, her boats fishing off your shore. A wary one sends her trader seldom and alone.

## Done when
- **Her berth.** The cog moors at Sea's `'trader'` berth (`src/empire/lights/sea/berths.ts`), never on the
  first boat. Her bubble stands clear of the helm wheel's; the kit pills do not sit on her berth.
- **The choice in the world.** Her two deals are today's, read from 02's cargo slot (`blocks/`, `a-load/`).
  The card is small, at the side of the screen, never over the pier and still; it closes when a deal is
  picked. No timer: she leaves when done, or after her wait with nothing (-3, from 02).
- **Crates, both ways.** Blocks bought: crates carried up from her deck to the store, one by one, while the
  count rises. A load sold: crates carried down to her deck and stacked there; she sails with them.
- **Standing seen.** Her banner by stance on her own pole and as a pennant at her berth. Who comes, by
  stance (02's kind entry): wary, the trader every 480 s and no crew; neutral, every 240 s with crew on deck;
  friendly, as neutral plus two of her fishing boats working off your shore. A change of stance is told once
  in a line ("Haverstock calls you friend").
- **Prepared scenes** `ready=trader` (as today, the cog at her berth) and `ready=friendly` (Haverstock
  friendly, her boats off the shore). Pictures in `.context/neighbours-04/`: `berth.png` (cog and first boat
  side by side), `crates.png` (crates mid-carry, the card at the side), `friendly.png` (her boats fishing).
- Tests for the berth, the deal close and the stance step; nine languages for every new line.

## Yours to touch
`src/life/lights/towns/**`, `src/ui/lights/towns.ts`, the trader's scene, `src/life/lights/towns/cargo/**`.

## Read
`docs/studio/areas/neighbours.md` (top), `src/life/lights/towns/trader.ts`, `src/empire/lights/sea/berths.ts`.

## Not in this order
Joining (05). New cargoes beyond today's two. The crew ashore (07).

## Result (the builder fills this in, then stops)

Builder, 2026-12-14, branch `studio/neighbours/04-trade-seen` (1f7e7bb9, 82c19541, c4a90e9a, ca1fb307, and this Result).

What changed:
- Her berth. Her route now ends at her own berth (`berthRoute` in `src/life/lights/towns/trader.ts`), reached through `traderLie`/`berthApproach`. She lies alongside the player's pier, on the far side from the first boat and clear of it. `makeRoute` in `start.ts` does the same when she is re-routed.
- Her card. The card sits small at the right side, off the pier, and does not move (`traderCardAt` in `src/ui/lights/towns.ts`). It closes when a deal is picked (`afterDeal`). There is no timer; she leaves when she is done or when her wait runs out.
- Crates, both ways (`crates.ts`, `towns.system.ts`).
  - Blocks bought: her crew carry the crates down her plank one by one (`CARRY_PACE` 1.8, `CARRY_APART` 1.4 s). Each crate is set on a pile on the pier beside her plank (`pileFor`, `PILE_BACK` 1.6), and the Blocks count rises with each crate as its cards fly up.
  - A load sold: the player's people carry it to the pier's land end at her berth (`landAt`, since their paths must end on land). From there it goes onto her deck stack, and she sails with it.
- Standing seen (`standing-seen.ts`, `pier-life.ts`).
  - Her banner flies on her own pole, and a pennant stands at the pier's end by her berth (not for an ally).
  - Wary: she comes every 480 s with no crew. Neutral: every 240 s with crew on deck. Friendly: the same, plus two of her fishing boats (dinghies with a hand, swell and rings), placed clear of land, the pier, the first boat and her own hull.
  - A change of stance is told once in a line (`StanceWatch`; `trade.friend`, `trade.warmer`, `trade.cooler`, `trade.wary` in `trade.lines.ts`, all nine languages).
- Prepared scene `ready=friendly` (`friendly.scene.ts`): opened from the trader scene, with the first town met at standing `STANDING.friendly+10`.

How a player sees it: `?empire=new&ready=trader` (her berth, the card, the crates) and `?empire=new&ready=friendly` (her fishing boats and pennant).

Pictures, all in `.context/neighbours-04/`, each opened and judged by eye:
- `berth.png`: the cog lies alongside the far side of the pier, and the first boat is on the near side, clear of her. Her pennant is at the pier's end. Her bubble and the helm wheel's are apart.
- `crates.png`: one of her crew is carrying a crate on his shoulder down her plank. The card is small at the right and reads "Bought", and the pier is clear of it. `crates-4.4.png` shows block cards rising from the pile on the pier as the count rises.
- `friendly.png`: two dinghies with hands are fishing west of the pier, well apart. The cog is at her berth, and a green pennant stands at the pier's end, partly behind Sea's helm bubble from this angle.
- `load-45.png`, `load-75.png` and `load-105.png`: the player's people carry apples from the orchard toward the pier's foot. At 105 s one is near the foot. I did not catch the moment a sold load lands on her deck. The orchard in the trader scene is far, and the walk takes about 100 s against her 120 s wait.

Tests, via `tools/turn.sh heavy`, all passing:
- `trader-home-berth.test.ts`: her berth, seed 7.
- `src/ui/lights/towns-card.test.ts`: 8 tests on the card's place and its close on a deal.
- `standing-seen.test.ts`: the stance lines, the told-once watch, pier life by stance, and the cadence (neutral gaps of 240 s, wary gaps of 480 s).
- `friendly.scene.test.ts`: the scene is friendly and met, and gives two fishing spots apart and clear of both hulls.
- Runs: the towns folder plus the card and the neighbours folder (18 files, 72 tests), and earlier with i18n content (19 files, 135 tests). The latest run was the towns folder plus the card (16 files, 52 tests).
- tsc and eslint are clean.

Free line: `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`, unchanged after every commit.

Asks:
- Sea: 16i's price tags ("Load 2 casks of oil", "Spyglass", "Grapnel") sit over her hull at her new berth. Sea's helm bubble covers part of her pennant from some angles.
- Director: I changed `src/empire/lights/neighbours/rules.ts`, which is outside my listed files. It adds `SELDOM=2`, so a wary kind's trader comes back at `played + TRADE.every*2`. Please check it.
- Order 07: the order says "your people carry" the bought blocks, but her crew carry them now.
- Interface: the Blocks tile (`blocks-shown.ts`) holds at most 8 s. The crates are staggered to fit inside that, and a longer hold would let them come down slower.
- Rules: her wait should perhaps hold while a sold load is on its way, because a far producer's walk nearly uses up her 120 s.
- Crates from the pier's land end go straight onto her deck stack. Her crew do not yet walk them the last steps.

## Director, before the start (2026-12-14)
Sea 06b merged: `traderBerth` (`src/life/lights/towns/trader.ts`) gives her berth from the berths rule; her route
still ends at the quay's water (`src/life/lights/towns/start.ts:141`): end it at `traderBerth` (06b's Ask). Read
06b's Result and after-merge note, and Sea 18/19's (nothing through a pier or a hull). The scene `ready=harbour`
has her in. Browser: yes, port 5348; Sea 16i runs beside on 5347 (the price tags; not your files). About 130 turns:
stop at 150, Result written.

## After the merge (director, 2026-12-14)
Merged after Sea 16i and 16j. The Free line unchanged, typecheck and eslint clean; towns, ui/lights,
empire/lights/neighbours and sea: 69 files, 579 passed; every-scene seeds 1, 7, 12, 23 all pass. Seen on the preview:
`.context/director/d-trader30.png` (her cog at her berth on the far side of the pier, the tags clear of her) and
`d-harbour-n20.png` (her at her berth, two friendly fishing boats, a cog casting off clear). The edit to
`neighbours/rules.ts` (a wary trader half as often) is accepted. Rulings on the Asks: her wait holds while a sold load
is on its way (a card); her crew carry the Blocks, not ours, and that stands; the helm bubble over her pennant and the
Blocks tile's 8 s wait go to the card list.
