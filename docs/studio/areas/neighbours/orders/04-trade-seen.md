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

## Director, before the start (2026-12-14)
Sea 06b merged: `traderBerth` (`src/life/lights/towns/trader.ts`) gives her berth from the berths rule; her route
still ends at the quay's water (`src/life/lights/towns/start.ts:141`): end it at `traderBerth` (06b's Ask). Read
06b's Result and after-merge note, and Sea 18/19's (nothing through a pier or a hull). The scene `ready=harbour`
has her in. Browser: yes, port 5348; Sea 16i runs beside on 5347 (the price tags; not your files). About 130 turns:
stop at 150, Result written.
