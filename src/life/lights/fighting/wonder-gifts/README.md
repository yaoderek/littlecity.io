# What a wonder gives (Fighting 31, 33)

Each wonder won gives one thing nobody else has. Best is an **item**: fitted to any ship of hers from the cog up, it changes how she looks and what she does (Derek, 2026-12-24: "an item that transforms your ship, when equipped"). There is one of each, one a ship, moved between ships at a dock, and it is never lost. None is simply the best: it does one new thing and has a real price (the table: `balance/`). The isle ship and the fist are from before the items; their items (Sky Anchor, Bronze Fist) are still to come.

A wonder still to come gets **one folder here** and one file in each of two places:

1. `<wonder>/gift.ts`: its `WonderGift` (the slot on the chart, the item, seconds, where from), then one line in `gifts.ts`. From there the giving, the floating, older saves, the card and the Almanac's dark shape follow by themselves.
2. What it is by the rules: `src/empire/lights/sea/items/<item>.ts` (its price: `pace`, `hull`), one line in the `index.ts` beside it.
3. How it changes a ship: `src/parts/actors/ships/items/<item>.ts` (an `ItemDrawing`: her paint, what stands on her hull, what hangs on a yard, which way the change goes over her), one line at the END of the `index.ts` beside it. It is told only her rig, so it fits every kind; look at it on all of them with a `lineup-<item>.scene.ts`.
4. What she does with it: `<wonder>/<thing>.ts` (pure; `shipsWith(ctx, item)`; made and stepped in `wonder-gifts.rules.ts`) and `<wonder>/<thing>.draw.ts` (drawn from `wonder-gifts.show.ts`).
5. How it comes up and floats: its mesh in `adrift.meshes.ts`, its coming in `adrift.draw.ts`; what flies up as it goes over her, `changing.draw.ts`.
6. Its picture in `pictures.ts`; its words in `gifts.lines.ts`, nine languages: `gift.<item>`, `gift.<item>-what` (what it does and its price, one line), `gift.won-<wonder>`.
7. A scene `<wonder>/item-<item>.scene.ts` (`offWonder`), and a column in the balance table: `GIFT_TABLE=out.txt GIFT_SEEDS=8 npx vitest run src/life/lights/fighting/wonder-gifts/balance`.
