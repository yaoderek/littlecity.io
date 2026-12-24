# What a wonder gives (Fighting 31)

Each wonder won gives one thing nobody else has: a ship of a kind of its own, or a piece for a ship. One of each; lost, it is built or cast again for a price. None is simply the best: it does one new thing and has a real weakness (the table: `balance/`).

A wonder still to come (Babel, the Sea Wall, the Star Fortress, the Upside-Down City, the Sky Village) gets **one folder here** and touches nothing else in it:

1. `<wonder>/gift.ts`: its `WonderGift` (the slot on the chart, what it gives, seconds, where from), then one line in `gifts.ts`. From there the giving, old saves, the Almanac's dark shape and the yard's price follow by themselves.
2. A ship: her numbers in `src/empire/lights/sea/gifts/<kind>.ts`, her drawing in `src/parts/actors/ships/gifts/<kind>/`, each with one line in the `index.ts` beside it. Every ship table reads those two (`ofGifts`, `GIFTS_DRAWN`). Her picture for the cards: `src/ui/lights/shipyard.ts`.
3. What she does: `<wonder>/<thing>.ts` (pure; made and stepped in `wonder-gifts.rules.ts`) and `<wonder>/<thing>.draw.ts` (drawn from `wonder-gifts.show.ts`).
4. How she is given: one method in `giving.draw.ts`.
5. Words in `gifts.lines.ts`, nine languages: `gift.<kind>`, `gift.for-<kind>`, `gift.role-<kind>`, `gift.won-<wonder>`.
6. A scene `<wonder>/gift-<wonder>.scene.ts` (`offWonder`), and a column in the balance table: `GIFT_TABLE=out.txt GIFT_SEEDS=8 npx vitest run src/life/lights/fighting/wonder-gifts/balance`.
