# 10b the helm by the cursor: look, aim, fire            (core, by eye)
Model: Opus   Branch: studio/fighting/10b-the-helm-by-the-cursor   From: lights/main with 10a merged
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

Branch `studio/fighting/10b-the-helm-by-the-cursor`; code in 3435bdfa and 1d0880a4. Pictures in
`.context/fighting-10b/` (built game, vite preview, 1440 × 900, `ready=duel&seed=7`), each opened; the script
that took them is `.context/fighting-10b/shoot.mjs` (`--only=look,circle,fight,e`).

**1. The cursor leads the view: done.** `sea/eye.ts` `CURSOR` and `cursorTurn`: the middle half of the screen
turns nothing; past it the turn grows smoothly (smoothstep) to full speed at 96 % of the half-width, and the speed
eases in and out over 0.3 s, so the view never jolts. `turnEye` swings the helm's eye about her ship, so she stays
where she was on the screen, third person, at every angle; `start.ts` lays it over the helm's eye each frame (after
the glide in) and the fight view is laid over that. Over a button, link or card the cursor turns nothing; leaving
the window or losing focus stops it too. At the very edge a full turn takes **4.0 s** (measured 4.02). Over Leave
the yaw moved 1.5° in a second, the last of the ease. Drag to look is gone with a mouse; the wheel zooms; keys
steer as before. Pictures: `look-ahead.png` (her ship, the foe's red ring round her, the sloop ahead; wrong: the
circle under the centred cursor lies across her mast), `look-abeam.png` (swung about 90°: the sloop to port, her
ship and ring to starboard, the circle between; right), `look-astern.png` (the town and lighthouse astern, no
first person; wrong: her ship is not quite where it was on the screen, because the fight view let go of the sloop
and eased back to the plain helm eye during the swing).

**2. The circle: done.** An SVG on the water under the cursor, radius `aim(p).r`; past the reach it stops at the
reach and a faint dotted arc of the reach is drawn ±0.5 rad round the bearing. Loading is shown by the drawing: a
pale whole ring with the ink arc growing round from the far side until it closes. Ink `rgba(58,46,38)`, the pale
`rgba(255,246,220)`: warm, no grey. Pictures: `circle-near.png` (a clean ink ellipse on the water to starboard,
right), `circle-at-reach.png` (the circle held at the reach near the horizon with the faint dotted arc; wrong-ish:
the circle is visibly off the cursor there, as it must be, but nothing says why except the arc, which is faint at
that distance), `circle-loading.png` (half the ink arc; a "Short" pill from the last ball).

**3. A click fires there: done.** A click on the water at the helm with a gun aboard calls `fireAt`; a click on a
thing with its own act still does that act first. The deck gun turns to the cursor's point. `gun.show.ts` now
flies each ball over its own fired-to-lands time (up to about 2 s), so it lands in the circle as a splash or a hit.
The gun's offers are filtered out at the helm in `start.ts`, so the old ring on the nearest foe and its "Turn her
side" word are gone, and E fires no gun (checked in the page: E pressed, no ball, crew not loading). The foe's red
ring and the hard-turn dodge are untouched. Pictures: `fired.png` (smoke at the deck gun, the ball in the air, the
circle open), `hit.png` ("A hit!", splinters; the sloop very close alongside her).

**4. Fought through the page: done.** The script keeps W down while the sloop is over 10 columns off, steers
toward it with A/D, puts the cursor on the sloop (to the screen's edge when it is out of the picture, which turns
the view to it), clicks when loaded on the sloop led by its way over the ball's flight, and holds A for 1.4 s
whenever a foe's ring round her is closing. The sloop struck her flag after **61 s**. Hers: **9 shots, 6 hits**.
The sloop's: **5 shots, 0 hits** (the dodge fired 31 times; her hull 0 of 4). Pictures: `fight-1.png` (10 s: the
sloop to starboard, its red ring round her, a "Short" pill), `fight-2.png` (45 s: the sloop ahead with its sails
holed, her ball in flight, the pale loading circle on its deck), `fight-3.png` (the end: "She strikes her flag."
over the sloop, smoke on its deck). Wrong in them: in `fight-3` the cursor's circle is hard to find; she had just
fired and the open ring is pale on bright water. A first try that held W blindly sailed out of the lit water into
the mist in 30 s and was still at it after 3 minutes (24 shots, 3 hits, the sloop's 2 shots, no hits): a player
who forgets the chase loses the sloop quickly.
How aiming felt, honestly: I am a script, so it "felt" only through its numbers and pictures. The circle is easy
to read and a click lands where it says. Two things will bite a hand: (a) with a 7 s reload and flights up to 2 s
every shot is a lead, and the script led with the sloop's exact speed, which a hand will not; expect well under
6 of 9. (b) A foe in the outer quarter of the screen cannot be aimed at without the view starting to turn, and as
the view turns the world slides under a still cursor, so the circle drifts off the target. The script got round
it by putting the cursor back on the sloop each 0.15 s; a hand will feel it as the aim "sliding".
Sea 14: the dodge is not spoiled; the sloop came hull to hull once in the first try and slid along her.

**5. Keys and checks: done.** The keys' line with a mouse is `gun.keys` ("W and S: forward and back. A and D:
steer. The cursor near an edge turns the view; a click fires at the circle.") or `gun.keys-unarmed`, in
`acts/gun.lines.ts`, nine languages; touch keeps the old line. At 1440 it wraps to two lines.

**The camera object.** `HELM_VIEW` in `src/empire/jobs/helm.ts`:
`{ turn: 90, drag: 0.3, lift: 0.2, minZoom: 0.55, maxZoom: 2.8 }` (turn: degrees a second at the edge; drag and
lift: touch look per pixel; the zoom limits). It is a plain mutable object read every frame, so the playtest
panel would `import { HELM_VIEW } from '@/empire/jobs/helm'` and set its fields from sliders; nothing else needed.
`CURSOR` in `sea/eye.ts` (still, edge, ease) is the cursor's own feel, `as const` for now.

**Not as the order says.** (1) Drag to look is kept for touch only (a phone has no cursor); that is in
`helm.ts`, beyond "for this alone". (2) The order lists "the helm's view in `boat.system.ts`": there is none; the
view is in `helm.ts` and `start.ts`. (3) Touch has no circle; a tap on the water still fires there. (4) `act.ts`
is untouched: the gun's offers are filtered at the helm in `start.ts`. (5) The sea's `debug()` gained `look`,
`aim`, `foes` and `falls` for the scripts.

**Asks.** (1) Should the cursor's turn hold still while the crew is loaded and the circle sits on a foe, so the
outer quarter can be aimed into? (2) The keys' line is two lines at 1440; shorten it, or is it fine for a line
seen once?

**Checks.** `tsc --noEmit` clean; vitest `src/life/lights/sea`, `src/empire/jobs/helm.test.ts`,
`duel.show.test.ts`: 22 files, 214 tests pass; eslint clean on every changed file; `vite build` OK; Free digest
`78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` after the last code commit. The preview on 5328 is stopped.

## Director's notes (2026-12-13, before the start)
10a is merged. From its Result: `aim(p)` gives the circle to draw; a ball fired by hand flies up to 1.94 s, so
`gun.show.ts` must draw it from its own fired and landing times (it plays every ball over a fixed 0.9 s now),
and such a ball names no foe. Sea 14 is merged: her hull now slides along another hull, so a fight fought close
may feel different; say so in the Result if the dodge is spoiled by it. Sea 16 may be in `sea/start.ts` beside
you (the mend's bubble, the crates' tags, the wheel): keep to the helm's view, keys and gun.

## Director's notes (after the merge, 2026-12-13)
Merged at 63e3187e. Seen at `ready=duel&seed=7` after `takeHelm()`: the circle under the cursor, a click fires,
"Short" and the loading arc. Wrong: the keys' line wraps to two lines; the sloop sits in the screen's outer
quarter and cannot be aimed at without the view turning. Typecheck, eslint, sea, jobs and voyage tests (290),
the Free build line clean. Asks decided: (1) yes, the view holds while the cursor rests on a foe; (2) the
keys' line one line. Both, and `HELM_VIEW` in the playtest panel, are 10c.
