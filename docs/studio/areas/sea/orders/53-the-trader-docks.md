# Sea 53: the trader docks

Derek, 2026-12-27: "traders have glitches and general bugs, they don't even come to your town, they can't even dock at your
town". What she sells is being redesigned with him: offers and prices are not touched here.

1. She berths along any side or end of any of the player's Docks with water enough, a shipyard's too, never in the way of a
   launch nor of the player's own moored ships. (Was: only at a pier one Dock wide.)
2. She is here ("Trade", the bell, her stay's clock) only once her ship is made fast; she does not leave while her card is open.
3. No place for her as the page loads, or no way: it is looked for again; her way and berth follow light, Docks and ships.
4. A visit missed or left without a deal costs no standing.
5. A ship that comes, trades: a friendly town's touch-and-go is gone.
6. Chapter 4 and the first raid do not wait on a deal: her first visit made fast starts them, or 5 minutes after it was due.

Built: `towns/any-berth.ts` (where), `way-in.ts` (her way), `start.ts` `stepTrader` (when), `trader.ts` (how she sails),
`neighbours/rules.ts` `traderFast`, `traderStays`, `traderNotIn`. Scenes: `trader-docks` (two wide), `trader-docks-wide`.
With no shell to sail her (the rules alone, tests) she is here the moment she is due, as before.
