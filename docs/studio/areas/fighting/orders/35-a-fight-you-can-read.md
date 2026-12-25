# Fighting 35: a fight you can read
Derek, 2026-12-24: "really annoying about naval combat is getting outranged and also not knowing where they're gonna shoot. So like maybe where before the shot lands it should show like a little red circle right before it lands". "the red circles over enemies … I would prefer if they were just gone and … T to target would have like a red crosshair over the top, not a flag". "I can't even reach some of the cannons on the Iron Fleet because they're literally too high up".
Rule of the whole order: red on the water means "a shot lands HERE". Red over a ship means "this is my target". Nothing else on the screen is red.
1. **Where a shot will land.** Every enemy shot at her or her ships (ships, forts, wonder guns, iron city, mortars, town raiders) shows a small red circle on the water where it will come down, for the last 0.8 s or so of its flight (long flights no earlier, so the sea is not covered; pick the time by playing: long enough to turn out of it at a cog's pace). It fills or tightens to the moment it lands, then is gone in the splash. The place is the ball's true landing point, never a guess. On a broadside: one circle a ball, small. Shots at her own ship clear and full; at her other ships fainter. Drawn on the waves (not a flat screen mark), cheap (instanced, no work each frame when no ball flies). Boss attacks that already have a mark of their own keep it, and look the same family.
2. **The marks over enemies go.** The red pins, red rings round hulls and red edge arrows (`fighting/pins`, the fleet's red rings, the sea's edge mark): gone. What must still be told is told otherwise: health bar of whoever fights her as now; a gun that has just fired at her from off the screen gives one brief arc at the screen's edge, only while under fire. The one-time "!" when a gun first sees her stays if it reads well without its pin.
3. **T: a red crosshair** over the target, screen-sized, thin, the game's own ink style, in place of the gold ring and pennant. It drops in, follows the hull, is gone when the target is sunk or let go. T on nothing clears it. The phone's way of picking a target shows the same.
4. **Every gun can be hit.** Any enemy gun or thing with health that shoots at her must be hittable from the water by an ordinary long gun and a bow chaser, from anywhere it can hit her: the Iron City's high guns and the Iron Fleet's first, then the Sea Wall, Star Fortress, forts, towers. Aiming at it (cursor over it) raises the guns to it; the arc shown passes through it; a hit on the wall right beside it counts. Test each by the rules: for every gun, from three places within its own reach, a shot aimed at it lands. No "it is too high" left anywhere.
Fighting 32 (`ithaca`) is raising every ship's reach by a quarter: do not touch reach numbers, and leave `fleet.rules.ts` alone where you can. Rules: `docs/studio/WAVE-2026-12-22.md`. Scenes: `incoming` (she at the helm, a warship's broadside in the air, circles on the water), `iron-high-guns`; look at a filmed strip of a whole fight at full size, by day and by night, and in a storm. Frame time in `hard-fight` before and after. Commit item by item.

## Result

- **1, landing circles.** Every enemy ball at her or her ships shows a small red circle where it comes down, for its last 0.8 s, filling, gone in the splash (`fighting/landing`). Fainter at her other ships. They keep their red by night, and are drawn over gun smoke and hull sides.
- **2, marks.** Pins, rings and edge arrows are gone (`fighting/under-fire`: a brief arc for a gun off the screen, the one-time "!" in ink). The "!" over a struck ship is golden, not red. Left red: health bars, chart dots, the cathedral ghost boats' own arc.
- **3, T.** A thin red crosshair.
- **4, every gun can be hit.**
  - The limit on how high she could aim is gone; the ball is lobbed over what stands before a gun (`blast/arc.ts` `raise`), and the cursor over a gun is on it (`blast/aim-gun.ts`).
  - The view stopped before the crosshair got up to a high gun close by. Past the lowest view the crosshair now climbs the picture (`empire/jobs/helm.ts` `HIGH_AIM`).
  - Where no lob clears what stands between, her ball passes it, as the guns' own balls do.
  - `high-guns.test.ts`: all 134 guns of the made world, three places each. Long gun 402 shots, 1 passing what stands between; bow chaser 393, 3 passing.
- **In the game.** `iron-high-guns`: an ironclad 14 columns off a gun 17 up; one click took 11 of its 14 strikes.
- **Scenes.** `incoming`, `fleet-target`, `iron-high-guns`.

Not done, or to know:
- The bow chaser (14) cannot reach three of Babel's guns (`wgun-babel-2`, `4`, `5`) from any water; the long gun can. Many guns still outreach hers. Reach was not touched.
- Low in the Iron City's lagoon the eye stands outside the outer wall, so the wall hides her own ship while she aims up. The aim still works through it.
- Not looked at: phone, the arc at the screen's edge, the "!" in ink. Frame time in `hard-fight` was not measured.
