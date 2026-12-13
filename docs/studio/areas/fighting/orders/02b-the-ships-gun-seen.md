# 02b the ship's gun, seen            (core)
Model: Fable   Branch: studio/fighting/02b-the-ships-gun-seen   From: lights/main with 02a merged
Starts: when 02a has merged. Browser: yes (one of the studio's two). May run beside any order with none.

## What the player gets
She fits a gun at the pier, sails out, brings her side to a burnt longship adrift, watches the ring draw
tight on it, and clicks: smoke at her rail, a ball in the air, a hole in the hulk or a splash beside it.
Three hits and the hulk goes down and leaves its timber.

## Done when
- **`src/life/lights/sea/acts/gun.show.ts`** (a `defineSystem`) draws, from 02a's rules and nothing else:
  the gun on her deck, turned to the foe that wears the ring; at a shot a puff of warm smoke at her rail, the
  ball on a low arc for its 0.9 s, then a splash (a miss) or splinters and a hole in the foe (a hit); two of
  the crew reloading at the gun for the 3.6 s, standing clear when it is loaded. No bar, no number, no timer.
- **The ring** is Sea's own, drawn by Sea's code from the act's `r`: check in the built game that it is seen
  to draw tight in two seconds and to open on a hard turn. If Sea's ring cannot show a changing size, do the
  least that makes it so and say what in the Result (it is an Ask of Sea, not a new ring of ours).
- **The view at the helm stays Sea's**: behind and above her. Nothing looks along the barrel.
- **The gun is fitted at the pier**: one pill beside Sea's kit pills, "Gun · 250 gold", the shared pill, the
  same size as "Spyglass · 80 gold"; bought, it is gone and the gun stands on her deck. Lay the pills so
  none covers a ship or another pill at 1440 × 900 (today the kit pills lie over the ships at the pier).
- **`src/life/lights/fighting/foes/hulk/hulk.show.ts`**: the burnt longship adrift, black ribs and a stump
  of mast, told from a live longship and from Sea's wrecks at 20 columns; each hit shows on her (a hole, then
  a list, then she goes down by the bow in 3 s); her timber floats where she sank until it is taken aboard.
- **Words**: 02a's lines, shown the way Sea's acts show theirs. "A hit!" and "Short" are said once by the
  first shot of each kind in a voyage and then left to the splash and the splinters.
- **Pictures** from the built game, scene `gun` (1440 × 900, 1x), in `.context/02b/`: (1) the ring wide on
  the hulk as her side comes round; (2) the ring tight; (3) the ball in the air with smoke at her rail;
  (4) a hit showing on the hulk; (5) the pier with the "Gun · 250 gold" pill clear of the ships. Look at each
  before you list it.
- Targeted tests pass (`src/life/lights/sea/acts`, `src/life/lights/fighting`), typecheck and eslint clean
  on your files, the Free build line unchanged.

## Yours to touch
New: `src/life/lights/sea/acts/gun.show.ts`, `src/life/lights/fighting/foes/hulk/hulk.show.ts`, a css file
beside either if needed. `gun.rules.ts` and `gun.act.ts` only to give the drawing what it lacks.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/fighting.md` above the rule. Order 02a's Result.
`src/life/lights/sea/acts/net.show.ts` and `src/life/lights/sea/kit.show.ts` (an act's drawing; the pier's pills).

## Not in this order
The town's Cannon and its view (04b). A foe that fires back (05b). Sound beyond one shot and one splash.

## Director's notes (2026-12-13, after 02a merged at `14a39691`)
- Read 02a's Result first: the names, and two traps (the gun knows where she is only while the act tells
  it; a hulk appears only once the rules have been told where she is).
- `fit()` does not check where she lies: offer "Gun · 250 gold" only at the home pier.
- Yours to draw: the balls, the falls ("A hit!", "Short"), the hulk and her "Sunk" line. Scene `ready=gun`
  opens today with nothing of the hulk drawn.
- The act casts to read which craft is at the helm: add `craft` to `ActWorld['voyage']` (one line of
  Sea's, yours for this order) and drop the cast.

## Result   (the builder fills this in, then stops)
