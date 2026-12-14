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

