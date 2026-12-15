# 09 The Sealed Light: number 9, capped in stone, broken open from above      (core)
Model: Opus   Branch: studio/lighthouses/09-the-sealed-light   From: lights/main at ac807546 or later
Starts: now. Browser: yes, port 5357 (Fighting 11 runs beside on 5356 and owns `fighting/fleet/` and
`fighting/squads/`). About 110 turns: stop at 130. Lines 1 to 4 come first.

## Why
The campaign's chain (`docs/studio/areas/lighthouses.md`, "The ten"): 9. **The Sealed Light** · Grey Court ·
4,000 gold · capped in stone, no way in · a power from above breaks it open · a Monument piece · Fighting: bought
powers. Every piece exists: the lighthouse slot (`src/life/lights/lighthouses/README.md`, Wreckers' Rock and the Red
Fort the latest), the world's number 9 (`src/world/big/lighthouses.ts`), claimed stone and the Big One that breaks it
(`src/life/lights/fighting/powers/README.md`, `ctx.claimStone`, `broken(ctx, id)`, `ready=power-stone`).

## Done when
Seen in the built game at 1440 × 900, every picture opened, in `.context/lighthouses-09/`. A commit after each line.
1. **The claim.** `src/life/lights/lighthouses/sealed-light/` from the README's recipe: `n: 9`, `CHAIN.gold[8]`
   (4,000), gift `ctx.givePiece('monument', …)` (as the Dry Lamp gives its Lighthouse piece). Its stone claimed at
   the tower in its install (`ctx.claimStone('sealed-light', …)`). While unbroken its card says, through `t()`,
   that it is capped in stone and only a power from above breaks it, naming the Big One and its price, with no
   Relight button; broken, the Relight is offered at its price. Never offered while sealed, never lost once broken.
2. **Drawn sealed and broken.** Sealed: the Grey Court's look (grey dressed stone, a smooth domed cap over the
   lantern, the door walled up, a grey pennant), clearly not a plain dead tower: judge it beside one from 20
   columns. Broken: the cap cracked open and half fallen, rubble at its foot, the lantern room open to the sky. The
   Big One's fall on it as the power's own (no new effect needed), then the cap breaks in view.
3. **How Derek breaks it.** Say exactly how he buys and drops the Big One when he lies off it: from the bar's
   power drawer while at the helm (the mouse is locked there since Fighting 10d) or after Leave. If it cannot be
   done from where a player would be, make it so in the drawer's code or the helm's (Esc frees the mouse, so the
   drawer may need a key or to work after Esc), and say what you did. Fight it once by script the way he plays:
   sail there, buy the Big One, drop it, see it break, pay, relight.
4. **Scenes.** `ready=sealed-light`: lying off it at the helm of a cog, sealed, gold for the Big One and the price;
   `ready=sealed-light-broken`: broken, price to pay; `ready=sealed-light-won`: relit, the Monument piece named.
   Pictures: `sealed.png` (from 20 columns, beside a plain dead tower), `falling.png` (the Big One coming down),
   `broken.png`, `relit.png`, `gift.png`.
5. Old saves: a save without its bag loads and never throws; worlds made stay the same. Its line under "The ten".
   Nine languages for every line, in `sealed-light.lines.ts`.
6. Targeted tests (your folder, `src/life/lights/lighthouses`, `fighting/powers`), every-scene by seed for your
   three scenes and power-stone, typecheck, eslint on your files, the Free line
   `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` unchanged.

## Yours to touch
`src/life/lights/lighthouses/sealed-light/` (new), the power drawer only as line 3 needs, the scene list. Not
`fighting/fleet/`, `fighting/squads/`, `src/life/lights/battle/`, the other lighthouses' folders.

## Asks

## Result   (the builder fills this in, then stops)
