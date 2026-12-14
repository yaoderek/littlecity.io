# 10d the view follows the mouse: no edge turn at the helm            (core, by eye)
Model: Opus   Branch: studio/fighting/10d-the-view-follows-the-mouse   From: lights/main at the 08e merge (Fighting 06c runs beside: it deletes the old fleet fight; touch nothing in src/life/lights/fighting/fleet or battle)
Starts: first browser slot free (Derek's note comes before Home 08c). Browser: yes, port 5352. About 100 turns:
stop at 120, Result written.

## Why (Derek, 2026-12-14)
"I don't like the cursor at edge mechanic, it should just follow cursor." 10b made the view turn only when the
cursor nears the screen's edge (a dead middle, then a turn speed); 10c held it still on a foe. He wants the view
to follow the mouse itself, as in any third-person game.

## What the player gets (decided by the director)
At a helm the mouse turns the view directly: move it right and the view swings right round her ship by that much,
at once and smoothly, all the way round; up and down tilts it a little, within limits. Stop the mouse and the view
stops. No dead middle, no edge, no turn speed. The aim circle sits where the view's middle meets the water, a
little ahead and below the screen's middle; tilting the view down brings it nearer, up sends it out, and it stops at
the gun's reach as now. A click fires there. Turning the view to put the circle on a foe is how she aims.

## Done when
Seen in the built game at 1440 × 900, each picture opened, in `.context/fighting-10d/`. A commit after each line.
1. **The mouse turns the view.** At a helm the pointer is locked to the game (`requestPointerLock` on a click on the
   water or on taking the helm, as `src/empire/jobs/frame.ts` already does for other jobs) and the mouse's movement
   turns the helm's eye round her (`turnEye`), yaw all round, pitch within the chase eye's own limits. One
   sensitivity number in `HELM_VIEW` (`look`, degrees per pixel), shown in the playtest panel in place of "Edge
   turn" and "Dead middle". Escape frees the cursor but she stays at the helm (it must not end the job as it does
   for other jobs); the next click on the water takes the mouse back. While the cursor is free the view holds still.
   The wheel still zooms; the keys steer as now; she stays in the picture, third person. Delete the edge turn whole:
   `cursorTurn`, `CURSOR`, the look's `rate` and the 10c aim hold (`aimOnFoe`, `aimHoldStep`, `aimHoldTurn`, the
   frozen eye) and their tests, since a still mouse is a still view. Where no lock is given (a headless browser, an
   embedded page) the movement of the free cursor still turns the view.
   `look-ahead.png`, `look-abeam.png`, `look-astern.png`.
2. **The circle and the click.** The circle at the view's aim point as above, the reach arc and the loading drawing
   as now; a click fires there (`fireAt`). A thing with an act of its own under the aim point still answers E as now.
   `circle-near.png`, `circle-at-reach.png`, `fired.png`.
3. **Fought through the page.** `ready=duel` fought by a script that moves the mouse (movement events) and clicks,
   leading the sloop: the fight's length, shots, hits each way. Say honestly how aiming felt.
4. The keys' line says the new way once ("Mouse to look and aim, click to fire, Esc frees the mouse" or shorter),
   in nine languages, one line at 1024 × 700. Targeted tests (`src/life/lights/sea`, `src/empire/jobs`,
   `src/ui/lights/debug.test.ts`, `src/life/lights/fighting/duel`), typecheck and eslint on your files, every-scene
   `duel` and `gun` by seed, the Free line `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` unchanged (`main.ts` loads
   `sea/eye.ts` in the Free chunk: it must not pull in `helm.ts`).

## Yours to touch
`src/life/lights/sea/{eye,start,fight-view,show}.ts`, `src/empire/jobs/{helm,frame}.ts` (the helm's lock and
Escape only; other jobs unchanged), `src/ui/lights/debug.ts` (the camera row), `sea.css`, the gun's act and lines.

## Read
The Results of `10b-the-helm-by-the-cursor.md` and `10c-aim-holds-the-view.md`.

## Not in this order
Fleet command's view from above (it keeps its free cursor). A town's Cannon. A phone's way to look.

## Result   (the builder fills this in, then stops)

Branch `studio/fighting/10d-the-view-follows-the-mouse`. Pictures in `.context/fighting-10d/` (scripts `shoot.mjs`,
`look.mjs`, `circle.mjs`, `keys.mjs`, `fight.mjs` there), all in the built game at 1440 × 900 (the keys also at
1024 × 700), `ready=duel&seed=7`, after `takeHelm()`. Every picture opened.

**1. The mouse turns the view** (`look-ahead.png`, `look-abeam.png`, `look-astern.png`). At the sea helm the
mouse's movement turns the eye round her at once by `HELM_VIEW.look` (0.15 degrees a pixel): 600 px is a quarter
turn, the pictures are yaw 0, -90 and -180, and a still mouse is a still view (no ease back, no turn speed). The
view's way is held in the world (`mouseYaw` in `helm.ts`), so when she turns under it the view does not swing with
her; the keys steer her as before. Up and down tilts it within `TILT` (5 degrees up, 8 down, from a mouse eye set
a little higher and looking a little further ahead than the chase eye, so the circle clears her masthead). The
orbit is done inside `helm.ts` (`turnEye` is kept in `eye.ts` but nothing calls it now). `frame.ts`: for the
`helm` job only, the pointer is locked on taking the helm and on a click; Escape frees it and she stays at the
helm (a second Escape within 0.4 s is ignored, after that Escape leaves as before); the next click takes the mouse
back and does nothing else; while freed the view holds still. Without a lock (headless) the free cursor's movement
turns it (seen). The playtest panel's camera row is now Mouse look, Zoom in to, Zoom out to. Deleted:
`cursorTurn`, `CURSOR`, the look's rate, `AIM_HOLD`, `aimOnFoe`, `aimHoldStep`, `aimHoldTurn`, the frozen eye
and their tests. With a mouse the 10b fight view (`fight-view.ts`) is no longer stepped: the view is the mouse's
alone; on touch it runs as before.

**2. The circle and the click** (`circle-near.png`, `circle-at-reach.png`, `fired.png`, `fired-later.png`). The
circle is where the screen's middle meets the water (the middle itself, not below it: with the higher mouse eye the
middle already lies a little ahead of her). Tilted all the way down it sits 4.6 columns off her bow, just over the
tip of her yard; up, it stops at the gun's 12 with the dotted reach arc; the loading arc is drawn as before. A click
fires there (`fireAt`): smoke, the ball, the splash and "Short" under the circle. Bubbles, buttons and the
ring's word are checked at the aim point with a locked mouse; E still answers a thing in reach (the bottle's
"Pick it up" in `fight-end.png`).

**3. Fought through the page** (`fight.mjs`, `fight-end.png`). Headless Chrome gives no lock and stops a moving
cursor at the page's edge, so the script sends the movement as a locked mouse would: pointer movement events with
`movementX/Y` on the job's layer, three a tick, and real clicks. Each tick it turns the view toward where the sloop
will be 0.9 s on and tilts to bring the circle onto that point, clicks when loaded and the circle is within 1.6 of
it, and sails at her with W and A/D, circling her at about 8 columns. Won in 67.6 s: she struck her flag. 10 shots,
6 hits on her; she fired 6, none hit. Honestly: a script's hand is perfect, so this says the circle goes where the
view points and the shots land on it, not that it feels good. What it does show: with the view following the
mouse, leading her is one smooth movement (the error stayed under 6 degrees once on her), and the circle never
jumped. How a hand feels with 0.15 degrees a pixel is Derek's to judge; the panel's Mouse look changes it live.

**4. The keys' line.** "W/S sail · A/D steer · mouse aims · click fires · Esc frees mouse" (and "mouse looks
round" without a gun), nine languages, one line at 1024 × 700 in all of them (`keys.mjs`: the armed German widest,
494 px of a 512 box; Spanish, French, Portuguese and German say Esc's part shorter: `keys-de-1024.png`).
Tests: `src/life/lights/sea`, `src/empire/jobs`, `src/ui/lights/debug.test.ts`, `src/life/lights/fighting/duel`
(40 files, 311 tests pass); `tsc --noEmit` clean; eslint clean on every file touched; every-scene `duel` and `gun`
on seeds 7, 1, 23 and 12 open on the new Empire's landing (a one-off test file, removed); Free line
`78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` unchanged (`eye.ts` imports nothing new). Preview on 5352 stopped.

Not seen: the real pointer lock and Escape in a headed browser (headless refuses the lock; the lock, the freed
state and the retake click are written and typechecked, not seen); the wheel's zoom (unchanged code, not shot).

**Asks.**
- Derek to try it with a real mouse: the lock, Escape freeing it with her still at the helm, a click taking it
  back, and whether 0.15 degrees a pixel is right.
- The view holds its way in the world as she turns (the mouse alone turns it). If he would rather it swung with
  her, that is one line in `helm.ts`.
- The flagship job (also free-pointer) is unchanged and keeps its own cursor aim; 06c may delete it.
- `turnEye` in `eye.ts` is now used only by its test; delete it or keep it for the phone's look.
- With the mouse locked, the reach hint "Within reach: click it, or press E" reads oddly, since a click now fires
  at the circle; the hint's words are not mine to touch.
- Where no lock is given (an embedded page) the free cursor stops at the screen's edge and the view stops with it.

## After the merge (director, 2026-12-14)
Merged into lights/main: the Free line held, typecheck and lint clean, 311 tests in fighting and sea passed, every
scene opens on seeds 7, 1, 12 and 23. Seen in `look-abeam.png` and `fired.png`: the circle at the middle, the shot
going where the view looks. Left as cards: the reach hint's words under the lock, `turnEye` used only by its test,
the flagship job's own cursor aim (06d deletes the old fight). Derek to try the lock and Esc with a real mouse.
