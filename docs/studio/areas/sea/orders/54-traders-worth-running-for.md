# Sea 54: traders worth running to the pier for (2026-12-27)
Derek: "traders should have cool items for your ships and maybe also new buildings or also treasure maps", "gold for special items, or allowing you to sell your special items for gold", "certain buildings that would give you special items", "traders should also come to places besides just your home, to all ports you've conquered".
State: the price table (`src/life/lights/towns/stall/goods.ts`), the pictures (`art.ts`, `stall.css`) and this proposal. Nothing is wired: it waits for the director's word on the list.

## The stall
Four things, drawn large, the price under each; under them "Sell your finds", a click each. What is on a ship is not offered there: it is taken off first. What she has already never lies on the stall. The apples and the Blocks for gold go; "Trade" means the ships' routes only, and her sign says "Trader".
One of the four is on the gold cloth every time while any is left: a thing only traders have (first visit: the Racing pennant). The others: a Shop item she has not, at three quarters of the Shop's price; sometimes plans, a treasure map, three rockets or spears. Never the glider: it moves from ships to a runway (Flight 01; `NEVER`).

| Only traders have it, once, for all her ships, no slot | Buy | Sell | From water |
|---|---|---|---|
| Racing pennant: all ships sail 8% faster | 400 | 200 | 1 |
| Storm glass: a quarter further through the mist | 900 | 450 | 2 |
| Carpenter's chest: ships mend twice as fast out of a fight | 1,200 | 600 | 2 |
| Dragon sails: a new look | 2,500 | 1,250 | 3 |
| Black powder: all guns load a tenth faster | 3,000 | 1,500 | 3 |
| Dragon's head: breathes fire on a ship close ahead (fire shot's burning) | 9,000 | 4,500 | 4 |
| Admiral's flag: ships that follow hit a quarter harder | 20,000 | 10,000 | 4, the Iron City |

Plans: Fireworks workshop 300, Chart house 900 (from water 2). A treasure map: two fifths of the gold in its chest (70, 300, 900, 2,400, 6,000 by her ships), offered only while `treasureOf(ctx)?.next`; paid only if `give()` returns an id, then `unrollMap(stage)` (agreed with World 25: `next`, `give`, `holds`; `holds` is new on `yaoderek/world-25-treasure-maps` and is read as the price is shown).

She buys: a Shop item for half a piece's price (never its unlock); a rocket or a spear 20; the wrecks' finds 200 to 900; the treasures 500 to 4,000; the beaten giants' items 3,000 to 8,000 (not the Colossus's fist). What is sold may be bought back at 1.5 times, so a wrong click costs no item. A wreck never gives a sold find again (`sold` in the bag): else the same find could be sold over and over.

## The buildings
| | Plans | Costs | Earns | Makes |
|---|---|---|---|---|
| Smithy (there already) | none | as now | as now | a kraken spear in 8 minutes, while fewer than 3 are in store |
| Fireworks workshop | 300 | 200 | as the Counting house, 0.16/s | a rocket in 5 minutes, while fewer than 3 |
| Chart house | 900 | 480 | as the Glassworks, 0.25/s | a chart of an area not found yet, one at a time: the next is begun when that one is found |

What is made and sold is 4 gold a minute at most from rockets, 2.5 from spears.

## The rounds
One trader is home's own: in for 5 minutes, away for 3. Others go round the other ports: one for 1 to 3 of them, two for 4 or more; three in all, never more. Away from the view a trader is a place on a line; a ship is drawn only near the view. Each port shows its own taste (the Iron City guns and iron, the Sky Village sails, the Cathedral bells and lamps, the World Tree pumps and mending) and its water decides how rare. Each round changes the stall. A small ship on the world map where one lies. The bell and the sign only for the port she is at or near. No sailing into sieges, raids or enemy water (she waits outside, her stay begins when she is in); shots pass her by.
Moorings, looked for on seeds 7 and 1234 in the land's heights only: every wonder and every town has water joined to the open sea, 3 columns clear, by it. The Sea Wall, the Colossus and the Floating Isles have theirs in their own middle, under what is built, so a trader is to lie outside their walls. Still to be proved against the blocks that stand there. The Great Lighthouse is the last voyage: no trader.
At the helm: E beside her opens the same stall; near home "Trader at home · 4 min".
The first raid's clock begins with the first visit: said on that first stall, once.

## Prices in the model
`STAGES` of `docs/studio/economy/model.py` with today's areas, finds and chests, "some roads", 60% sailing:

| | Cog | Frigate | Galleon | Ironclad | Last voyage |
|---|---|---|---|---|---|
| Today | 11 min | 31 min | 1.2 h | 2.6 h | 4.1 h |
| Sells every find, buys nothing | 10 min | 29 min | 1.2 h | 2.6 h | 3.9 h |
| Sells half, buys all the traders' own | 11 min | 32 min | 1.2 h | 2.6 h | 4.1 h |
| Sells nothing, buys it all | 14 min | 35 min | 1.3 h | 2.7 h | 4.2 h |

All finds together sell for 46,250, once. Every price asked is above the price paid for the same thing: compared for every item, none the other way.

## As built
Approved by Derek's director on 2026-12-27: the list and prices; home's trader 5 minutes in, 3 away; three traders at most; the giants' items sold only by a second click ("Sell for good?"), the fist never; what pays under 50 in one row ("Sell the rest"); "Only here" on the traders' own things. The glider is on no stall (Flight 01).
- Stall `src/life/lights/towns/stall/`, rounds `towns/rounds/`, buildings `towns/makers/` with their meshes in `src/parts/lights/makers.ts`; the card `src/ui/lights/stall.ts`.
- A rocket or a spear is never sold (it is to be used), so what a building makes brings no gold. Two of a kind make it twice as fast, three three times, no more.
- At a helm only the ship menu and the stall she opened stay up (src/app/main.ts).
- Home's trader can still be sunk (Fighting 19); the round traders cannot be hit. A fort or place within 90 columns of another port shares its trader.
- Scenes: `trader-stall`, `trader-port`, `makers`, `dragon-breath`.
