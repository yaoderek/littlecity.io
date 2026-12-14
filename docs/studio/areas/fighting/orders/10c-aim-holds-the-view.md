# 10c the aim holds the view            (fix, by eye)
Model: Opus   Branch: studio/fighting/10c-aim-holds-the-view   From: lights/main at 63e3187e or later
Starts: now. Browser: yes (the only one). About 60 turns: stop at 75 whatever is left, with the Result written.

## Why
10b gave the helm cursor look and a click that fires at a circle. Its Result: a foe in the outer quarter of
the screen cannot be aimed at, because the view starts turning and the water slides under a still cursor. And
the keys' line wraps to two lines at 1440. Derek wants to tweak the camera himself from the playtest panel.

## What the player gets
She can put the circle on a foe anywhere on the screen and it stays there; one short keys' line; the camera's
feel set from the panel.

## Done when
Seen in the built game at 1440 × 900 (`ready=duel&seed=7`, take the helm through `window.__lc.sea.takeHelm()`
as 10b's `shoot.mjs` does), each picture opened, in `.context/fighting-10c/`. A commit after each line.
1. **The aim holds the view.** While the cursor's circle touches a foe's hull (or lies within one hull's
   length of it), the edge turn eases to nothing within 0.3 s and the circle stays on the foe; off the foe the
   turn comes back as smoothly. Seen: the sloop in the outer quarter, the cursor on it for 2 s, the view still,
   then a click lands in the circle. `hold-1.png`, `hold-2.png`. A test of the rule in `helm.test.ts`.
2. **One keys' line.** At most one line at 1440 × 900 and at 1024 × 700, in all nine languages (measure the
   longest). For instance "W/S sail · A/D steer · cursor at an edge looks round · click fires". `keys.png`,
   `keys-1024.png`.
3. **The camera in the panel.** `src/ui/lights/debug.ts` (`&debug=1`) gets a Camera row: the edge turn speed,
   the dead middle's size, the zoom limits, from `HELM_VIEW` (`src/empire/jobs/helm.ts`) and whatever holds
   the dead middle; set live; English only (the panel is). Match the panel's existing rows. `panel.png`.
4. **Easy to find while loading.** The pale loading circle on bright water: give it the ink outline it has when
   loaded, at half strength, so it can be found. `loading.png`.
5. Targeted tests (`src/empire/jobs`, `src/life/lights/sea`, `src/ui/lights/debug*`), typecheck, eslint on your
   files, the Free build line unchanged.

## Yours to touch
`src/empire/jobs/helm.ts`, `src/life/lights/sea/{eye,show,start}.ts` (the helm's view and aim only),
`src/life/lights/sea/acts/gun.*`, `src/ui/lights/debug.ts` and its css.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/fighting.md` (top). The Result and Director's notes of
`10b-the-helm-by-the-cursor.md`, and its script `.context/fighting-10b/shoot.mjs` in `wt-studio-cursor`.

## Not in this order
Movement and what is solid (Sea 19b is in `src/empire/voyage` and the craft movers). Touch.

## Result   (the builder fills this in, then stops)


Branch `studio/fighting/10c-aim-holds-the-view`. Pictures in `.context/fighting-10c/` (script `shoot.mjs` there), all taken in the built game at 1440 × 900 (keys also at 1024 × 700), `ready=duel&seed=7`, after `takeHelm()`.

**1. The aim holds the view: done.** `helm.ts` has `aimOnFoe` (the circle touches a hull or lies within one hull length of it, the hull taken as a box along the foe's heading), `aimHoldStep` (a hold from 0 to 1 over `AIM_HOLD.ease` = 0.3 s) and `aimHoldTurn` (the edge turn times one minus a smoothstep of the hold). `start.ts` uses them on the look's yaw. Three things beyond the order were needed for the view to really stand still, all in `start.ts`, helm view and aim only:
- Only foes whose middle is on screen count, or the hold stopped the turn toward a foe still off the edge.
- While held, the fight view keeps the foe it is on (it let go when the sloop left the cone, and the view swung under the cursor), and the eye is frozen, moved with her and blended in by the hold, because the fight view's fit kept sliding the water.
- The on-foe test runs through the held eye and not when the circle is pulled in at the reach, or the hold rocked (0.6 and back).
Run: hold reaches 1 within 0.3 s; the eye stays at the same place, yaw and pitch from 0.32 s to past 2 s; off the foe the hold goes 0.61, 0.22, 0 over 0.35 s and the turn comes back smoothly to full. Tests in `helm.test.ts` (the geometry, and the ease within 0.3 s with no jolt and back).
- `hold-1.png`: right, the sloop in the outer right quarter, the circle on her bow, the view still after 1 s, the keys line one line. Wrong: nothing seen.
- `hold-2.png`: right, the ball in flight a short way from the circle, which is where it falls; the view has not moved. Wrong: the sloop sails about two hull lengths out from under a still circle in 2 s, so the ball falls behind her; to hit, a hand must lead her (see Asks).

**2. One keys' line: done.** `gun.keys` and `gun.keys-unarmed` shortened in all nine languages (`gun.lines.ts`). Measured armed and unarmed in every language: one row at 1440 × 900 and at 1024 × 700; the widest is German (477 px at 1024).
- `keys.png` and `keys-1024.png`: right, English at the bottom and German (the widest) above it, each one line with room to spare. Wrong: with the cursor in the middle the circle sits on her own mast.

**3. The camera in the panel: done.** A "Camera at the helm" row before Storm: Edge turn (`HELM_VIEW.turn`, 15 a step), Dead middle (`CURSOR.still` in `sea/eye.ts`, now writable; `cursorTurn` clamps it), Zoom in to and Zoom out to (`HELM_VIEW.minZoom`, `maxZoom`), each with − and +, English only. The dead middle stays in `eye.ts` because `main.ts` loads `eye.ts` in the Free chunk and it must not pull in `helm.ts`. The panel's button and card now carry `data-ui-keep`, so they stay shown at the helm (they were put away with the rest of the interface). Measured: the edge turn went from 92°/s to 153°/s after four presses of + (150°/s); a press on + fires no ball. Test in `debug.test.ts`.
- `panel.png`: right, the new row matches the others (small grey heading, name, value, − and +), live. Wrong: the open panel covers the right fifth of the helm view, and the backquote key does not open it at the helm (the job frame keeps all keys, `frame.ts`), only the button does.

**4. Easy to find while loading: done.** A whole ring at half the ink outline's strength (`.lc-sea-aim-ghost`) is drawn under the loading arc while the gun loads.
- `loading.png`: right, on bright water the pale ring is found at once, with the loading arc darker over it and the "Short" pill above. Wrong: the ghost is thin (1.5 px), it reads as a pencil line rather than ink.

**Asks**
- `src/life/lights/sea/sea.css` was touched (one rule, `.lc-sea-aim-ghost`), though not on the list.
- While the aim holds, `start.ts` overrides Sea's fight view (keeps its foe, freezes its fit). Sea may want this inside `fight-view.ts`.
- A still circle on a sailing sloop misses: she leaves it within about 2 s. Lead marks or a circle that rides on the foe are a Fighting question for the director.
- The panel's key at a job: `frame.ts` swallows it; letting the backquote through there is outside this order.

**Checks**: targeted tests (`src/empire/jobs`, `src/life/lights/sea`, `src/ui/lights/debug.test.ts`) 29 files, 250 passed. `tsc --noEmit` clean. eslint clean on helm.ts, helm.test.ts, eye.ts, start.ts, gun.lines.ts, debug.ts, debug.test.ts. Free digest `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`, unchanged. The preview server on 5329 is stopped.

## Director's notes (after the merge, 2026-12-13)
Merged at 076a7499. Seen (the builder's script rerun): the circle on the sloop at the right edge, the view
still; one keys' line ("W/S sail · A/D steer · cursor at an edge looks round · click fires"); the panel's
"Camera at the helm" row (edge turn 150°/s, dead middle 50%, zoom 0.55× to 2.8×). Typecheck, eslint, 250 tests,
the Free build line clean. Asks decided: a circle resting on a foe leads her (it lies where she will be when
the ball falls, as 10a's `aim(p)` already leads) — 10d, after Derek has played this; the backquote at the helm
and the fight view's hold moved into `fight-view.ts` are fix cards.
