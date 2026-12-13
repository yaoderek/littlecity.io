# 10b the helm by the cursor: look, aim, fire            (core, by eye)
Model: Fable   Branch: studio/fighting/10b-the-helm-by-the-cursor   From: lights/main with 10a merged
Starts: after 10a has merged and the browser is free. Browser: yes. About 110 turns: stop at 120 whatever
is left, with the Result written.

## Why (Derek, 2026-12-13, after sailing and fighting the sloop)
"When you sail around, I prefer it to be cursor-based look around instead of drag to look around. Dragging
is kind of annoying." "I enjoyed the combat, but I'd rather have it be click-based combat. You have a
circular crosshair of the cannon impact radius, and you can look around the ship… the crosshair would be
limited in how far it could go on your screen, but you could turn your cursor all around to shoot."

## What the player gets
At a helm the view follows her cursor: no button held, no drag. A circle on the water under the cursor is
where her gun will land; it stops at the gun's reach. A click fires there. She steers with the keys, looks
and shoots with the mouse, and a moving foe has to be led.

## Done when
Seen in the built game at 1440 × 900, each picture opened, in `.context/fighting-10b/`. A commit after each.

1. **The cursor leads the view**, at every helm, in a fight or not. With the cursor in the middle of the
   screen the view holds; toward an edge the view swings that way, faster nearer the edge, all the way
   round her ship; over a card or a button it does not turn. Always smooth: never a snap, never a fixed
   angle, never a locked pointer. Drag to look is gone at the helm; the wheel still zooms; the keys steer
   as now. The view stays third person, her ship always in the picture. `look-ahead.png`, `look-abeam.png`,
   `look-astern.png` from one sail, and the seconds a full turn of the view takes at the edge.
2. **The circle.** With a gun aboard, the water under the cursor wears one circle, the size of the gun's
   circle (`aim` from 10a). Past the gun's reach it stops at the reach, and there the reach shows as a
   faint arc. While the crew loads, the circle shows it by its drawing (open, then whole): no bar, no
   number. One look, in the paper's ink; warm, never grey. `circle-near.png`, `circle-at-reach.png`,
   `circle-loading.png`.
3. **A click fires there** (`fireAt`): the ball is seen to fly, and to land in the circle as a splash or a
   hit. A click on a thing that has an act of its own still does that act; E stays the key for acts and
   fires no gun. The old ring on the nearest foe and its "Turn her side" word leave the helm. The foe's red
   ring round her ship and the dodge by a hard turn stay as they are. `fired.png`, `hit.png`.
4. **Fought through the page.** `ready=duel` fought by a script that moves the pointer and clicks, leading
   the sloop and turning hard on its ring: the fight's length, shots, hits each way; three pictures from
   it. Say honestly how it felt to aim: too easy, too hard, what the circle hides.
5. The keys' line says the new way once, in nine languages. Targeted tests on the files you touch
   (`src/life/lights/sea`, `src/life/lights/fighting/duel/duel.show.test.ts`), typecheck and eslint on your
   files, the Free build line unchanged.

Lines 1 to 3 are the order.

## Yours to touch
`src/life/lights/sea/{eye,fight-view,show}.ts`, the helm's view in `boat.system.ts`, `sea.css`,
`src/life/lights/sea/acts/{act,gun.act,gun.show,gun.lines}.ts`, `src/life/lights/fighting/duel/duel.show.ts`
(only what the old ring leaves behind), the keys' line where it lives. No rules: `gun.rules.ts` and
`duel.rules.ts` are read, and a wrong number is an Ask.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/fighting.md` and `sea.md` (tops). The Results and
Director's notes of `10a-her-gun-aimed-by-her-hand.md` (the two calls) and of Sea's `10-the-helm-in-a-fight.md`
(the helm's view as it is).

## Not in this order
A town's Cannon aimed the same way (04b). Fleet command's view from above. Her sail in a fight (Sea 11).
A phone's way to aim (the phone pass).

## Result   (the builder fills this in, then stops)

## Director's notes (2026-12-13, before the start)
10a is merged. From its Result: `aim(p)` gives the circle to draw; a ball fired by hand flies up to 1.94 s, so
`gun.show.ts` must draw it from its own fired and landing times (it plays every ball over a fixed 0.9 s now),
and such a ball names no foe. Sea 14 is merged: her hull now slides along another hull, so a fight fought close
may feel different; say so in the Result if the dodge is spoiled by it. Sea 16 may be in `sea/start.ts` beside
you (the mend's bubble, the crates' tags, the wheel): keep to the helm's view, keys and gun.
