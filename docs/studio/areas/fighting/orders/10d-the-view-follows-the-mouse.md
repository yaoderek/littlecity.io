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
