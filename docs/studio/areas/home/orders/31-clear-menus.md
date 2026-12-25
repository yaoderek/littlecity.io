# Home 31: menus and buildings that explain themselves
Derek, 2026-12-24, approved this list after a friend played from a new game. Fix the cause of each; reproduce it first from a new game, headless.
1. **The Almanac cannot be scrolled** ("can't scroll this panel"): "To try next" is cut off and only the found part scrolls (`src/ui/lights/almanac.css`, `recipes.css`). The whole panel scrolls, by wheel, drag and finger, and the wheel over it never zooms the view.
2. **Selling fish or a load is refused** ("Nobody works there now to send the load", hardly visible behind the menu). Workers are gone (Platform 29), so no deal may ask for one: `src/empire/lights/neighbours/rules.ts` about line 312 (`!p.staffed`), `src/ui/lights/towns.ts` `afterDeal`. Look for other leftovers of staffing a player can meet. A refusal's line stands above the menu, readable, and says what to do.
3. **Hover a building of hers in the town: its name and what it makes** ("0.24 gold a second", "2 Blocks a minute", "Defends", or "Homes: 4 people"). Small, after a short rest of the pointer, gone at once as it moves on; a tap on a phone. Never while a piece is in hand or a card is open. The game's own label style.
4. **Blocks a minute** beside gold a second at the counts, with the same look; hidden while it is 0. Its number is the sum the rules pay.
5. **The "- 1 +" box** ("does this thing actually do anything"): say what it sets ("How many"), make both buttons work with every piece that has a length, and hide it where it can do nothing. Find why his clicks did nothing.
6. **M opens the world map everywhere, at the helm too.** At the helm `src/life/lights/sea/treasure/card.ts` takes M for treasure maps: give those another way in (a button on the map, or another free key, said on screen). A small map button at the helm with "M" on it. The fight and the ship go on behind it as they do now.
7. **Ship, shop, fleet and trade in one place, always on screen**, in town and at the helm: one button that opens the menu there is, on its last tab. Match the size and style of the buttons beside it; check nothing overlaps at 1280x720, 1440x900 and on a phone.
**Rules**: `docs/studio/WAVE-2026-12-22.md`. Free game unchanged (digest). New text in nine languages. No price or rate changes: the economy is being designed apart from this. Scenes for each. Full-size pictures looked at before the report. Home 32 works beside you on the start, the fleet's orders and turning houses: keep out of those.

## Result
Branch `yaoderek/clear-menus`, 2026-12-24. All seven are built.

1. **Almanac.** Cause: the sheet cut off what did not fit and only the found part scrolled. The whole sheet scrolls by wheel, mouse drag and finger; the zoom did not change in any of them (2.6 before and after).
2. **Loads.** Cause: a load was refused when its building's key had changed since she called (built onto, pulled down). It now comes from another building of hers, else from the shore. Fish promised to her could never be delivered, as hand fishing is gone: a net's haul delivers it (`neighbours/owed.ts`). A refusal stands over the card and says "Not enough gold · 464 more gold". No other line about workers is left.
3. **Hover.** "Tower · Defends", "Homes: 4 people", "Market stall · 0.3 gold a second", after 0.38 s; a tap on a phone. The numbers are the rules' (`home/tells.ts`).
4. **Blocks a minute** beside gold a second, the sum the rules pay; hidden at 0.
5. **Size box.** Cause: the tabs' empty end lay over it and took the clicks. It says "How many" or "How wide"; both buttons work for House, Dock, Lighthouse, Raise, Dig and Level; hidden for the other pieces.
6. **M at the helm** opens the world map over the sea (wheel, drag, two fingers); she sails on behind it. A map button with "M" by the small chart; a phone's chart opens it too. Treasure maps: N, and the rolled map's button.
7. **Ship menu.** One button (B) beside the Almanac's in town and by the chart at the helm, opened on its last tab. At the helm it shows her gold and Blocks. It appears once she has a ship.

While the map or the menu is up at the helm the cursor is free, so she steers by the keys but does not aim.

**Scenes**: `building-names`, `trader-short`, `world-map-helm`, `ship-menu-helm`; `block-works` shows 1, 4 and 5; `treasure-route` shows N.

**Checked**: typecheck and lint clean; targeted tests pass (452 in 52 files, then 98 in 19); Free's digest `a3a8703f…` unchanged; `tools/starts.mjs`: no page errors; pictures at 1440x900, 1280x720 and 390x844, no overlaps but the corner of the round chart's box; German and Japanese size box.

**Not done or not proven**
- 2 was found in the rules and is covered by a test; it was not reproduced on screen.
- A real browser's hold of the cursor (let go for the map, taken back after) cannot be seen headless: to be tried by hand. Two-finger zoom was not tried either.
- `npm run perf:edit` was not run: nothing new runs on an edit.

**Shared files**: `src/app/main.ts`, `src/empire/jobs/frame.ts` (`hand`), `src/empire/lights-api.ts`, `src/life/lights/sea/start.ts`, `src/render/chart-window.ts` (picture up to 1024 px), `src/ui/interface.ts`, `src/ui/lights/{index,dock}.ts`, `fighting/town-attack/town.ts`, `sea/fishing/fishing.rules.ts`, the locales.
