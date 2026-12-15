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
- Sea or Fighting: a cog's helm cannot be taken. The helm job (`src/empire/jobs/helm.ts`) always calls `takeHelm(true)`, which takes her first boat. So `ready=sealed-light` lies her own boat 7 columns off the tower with three cogs abreast astern, not a cog. If the cogs' helm is meant to be hers, that is the helm job's to change.
- Platform: at the helm the bottom bar, its Tools tab included, is hidden, so the Big One cannot be bought or dropped without Leave. Leave is one click and her boat stays where she lies, so I did not add a key. If Derek wants it from the helm, a key at the helm that opens the powers would be the helm's or the bar's change.
- Sea: a sea tag said while her boat is near but the camera looks elsewhere is pinned to the screen's top-right corner (seen with number 9's tag while looking at number 10). It is the sea show's drawing of lines (`src/life/lights/sea/show.ts`), shared by every tag.
- Files of mine outside my folder, small and for line 1 and 3: `src/ui/lights/finds.ts` (number 9's guarded words with the Big One's price), `src/life/lights/raid/pay.ts` (`spentWhereItFalls`) and `src/life/lights/raid/defence.system.ts` (the Tools drawer's Big One is now spent at the point it falls, so it breaks claimed stone there as the power's own drop does).
- The tag turns to "Relight · 4,000 gold" the moment the Big One is dropped (the stone is broken on the drop), 2.4 seconds before it lands; the drawing waits for the blast. Harmless, but a careful eye sees the word come first.

## Result   (the builder fills this in, then stops)
All six lines are done.

Number 9 lives in `src/life/lights/lighthouses/sealed-light/`: claimed at 4,000 gold (`CHAIN.gold[8]`), its stone claimed at the tower, its gift a Monument piece. While sealed its card and its sea tag (within 24 columns) say "Capped in stone: only a power from above breaks it. The Big One · 1,000 gold" with the Big One's price as it stands, and there is no Relight. Broken, which is kept in its bag for good, the Relight is offered at 4,000. A save with no bag or a bad bag loads sealed and never throws; fresh worlds are the same, and the Free digest still prints 78d81893f0ac28b8e2fbbaa8dc179c134e945fb1.

Drawn sealed, it is a pale round tower of grey dressed stone with two string courses, a cornice, a smooth stone dome over the lantern with a finial and a grey pennant, and its door walled up under a lintel. Beside the plain dead tower (number 10, dark with a glass lantern) at the same view it is plainly another thing (`sealed.png`). Broken, the seaward half of the drum and dome is gone, a jagged landward wall and its dome rim stand, the lantern room is open to the sky and stones lie at the foot. When it breaks live, the Big One falls and bursts as the power's own; the cap holds until the fireball lifts off the ground (3.6 seconds after the drop), then its seaward piece tips out and falls in view, and the rubble is left.

How Derek breaks it: lying off it at the helm, he clicks Leave (top left; the bar is hidden at the helm), opens the Tools tab, taps the Big One (with none held the tap buys one, 1,000 gold, then 1,150), and clicks the ground within 6 columns of the tower. To pay, he takes the helm again and presses E ("Relight The Sealed Light · 4,000 gold"), or uses the card's Relight. Nothing in the drawer or the helm had to change for this, except that the drawer's Big One is now spent at the point it falls, so the stone breaks there (`raid/pay.ts`, `raid/defence.system.ts`). I fought it once by script in the built game that way (`.context/lighthouses-09/fight.mjs`): Leave, Tools, the tap bought it (5,207 to 4,213 gold), the click by the tower dropped it, the stone broke, the cap fell once the fireball lifted, the helm again, E, and it was lit with 262 gold left, the gift line said over it and the Monument ×1 in the Build tray.

How it felt: the break itself is good. The mushroom cloud is the Big One's own and big, and the cap falling once it lifts reads clearly when the drop is a few columns off. Dropped on the tower's foot, the column of smoke stands over it for about ten seconds and the break is only seen after. It is quick and one-shot: buy, drop, pay. Nothing fights back, as the chain says.

The scenes: `ready=sealed-light` (her boat 7 columns off it with three cogs astern, sealed, 5,200 gold: enough for the Big One and the price), `ready=sealed-light-broken` (broken, the 4,000 to pay) and `ready=sealed-light-won` (relit, the Monument in her tray). Every-scene passed for those three and power-stone on seeds 7, 1, 23 and 12. The tests in my folder, `src/life/lights/lighthouses`, `fighting/powers`, `raid` and `ui/lights/finds` pass; typecheck and eslint on my files are clean. Its line is under "The ten" in `docs/studio/areas/lighthouses.md`, and its words are in all nine languages in `sealed-light.lines.ts`.

Pictures in `.context/lighthouses-09/`: `sealed.png` (it beside number 10), `falling.png` (the Big One coming down), `cracking-4.png` (the cap just fallen beside the smoke), `broken.png`, `relit.png` (lit, with the gift line), `gift.png` (the Monument ×1 in the tray).

## After the merge (director, 2026-12-14)
Merged: the Free line held, typecheck and lint clean, 124 tests passed. Seen: `sealed.png` reads as the Grey Court's
(grey stone, a dome, a pennant) beside the dark plain tower; `broken.png` the cap open but small at that distance, the
smoke column long. Left: two cogs drawn into each other in its scene (hulls must never overlap); the Big One only
from the bar after Leave (no power at the helm); the scene at the helm of the first boat, not a cog; the corner tag;
"Relight" on the tag before the bomb lands.
