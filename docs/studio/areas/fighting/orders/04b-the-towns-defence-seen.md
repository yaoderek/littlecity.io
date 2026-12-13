# 04b the town's own defence, seen            (core)
Model: Fable   Branch: studio/fighting/04b-the-towns-defence-seen   From: lights/main with 02b, 03b and 04a merged
Starts: when 02b, 03b and 04a have merged. Browser: yes (one of the studio's two).

## What the player gets
At the bell her Cannon's crew run to it and it fires over the roofs at the longship; her castle's troop
marches out under its banner. She taps the Cannon, sees it from behind and above with the town, the shore
and the longship in one picture, waits for the ring to draw tight on the ship, and fires.

## Done when
- **The Cannon by itself** keeps 04a's plan: every ball it fires is seen (smoke, the ball's arc over the
  roofs, a splash, a hole in the longship, a raider knocked into the water and swimming). A longship hit
  three times goes down where she is; her crew swim away.
- **The gun in her hand is third person.** Tapping the Cannon's bubble moves the view, in 0.6 s, to 10
  columns behind the gun and 7 above it, looking over the gun and its two crew at the foe that wears the
  ring; she can turn and tilt as anywhere. It never looks along the barrel, and the old sight, "Move the
  mouse to aim", and the manned-gun job's first-person view are deleted. The ring, the click on another
  foe, E, Enter, "Loading" and the fall of shot are 02b's, the same code. Esc, or the end of the raid,
  gives the view back where it was.
- **The bubble** stands still over the gun from the bell to the end (it does not slide as the view
  settles); a tap within 24 px of it takes the gun; no tap within 60 px of it ever builds or erases.
- **Reach is drawn**: a soft ring on ground and water at 18 columns while she places a Cannon, and round
  each Cannon from the bell to the end line. A Cannon with no shore in reach says so when placed, once, on
  the shared paper card: "No shore in reach of this gun."
- **The troop and the squad** march out as 04a says: Free build's troop, its banner and its drill reused
  (`src/life/people/garrison.system.ts`, `src/life/raid/sally.ts`), no second kind of soldier; raiders they
  reach drop their torches and run.
- **A power in a raid**: picked in Tools and tapped on the beach, it is seen to throw the raiders in its
  circle and to wreck what of hers is in it; the circle is drawn before she lets go.
- **Scene `raid-gun`**: the first raid at midday, a Cannon 9 columns from the landing beach, nothing else.
  **Scene `raid-held`**: two longships, a Cannon in reach and a keep 12 columns from the beach.
- **Pictures** (1440 × 900, 1x) in `.context/04b/`. `raid-gun`, hands off: (1) the Cannon firing by itself,
  ball over the roofs; (2) the end line. `raid-gun`, at the gun: (3) the view behind and above with gun,
  crew, roofs, shore and longship; (4) the ring tight on the longship; (5) the hit. `raid-held`: (6) the
  troop under its banner meeting a party; (7) the end line. (8) placing a Cannon with its reach drawn. Run
  each scene to its end three times and give what was burnt each time. Look at each picture before you list it.
- Targeted tests pass (`src/life/lights/raid`, `src/life/cannon`, `src/empire/jobs`), typecheck and eslint
  clean on your files, the Free build line unchanged.

## Yours to touch
`src/life/lights/raid/**` (`defence.system.ts` above all), `src/empire/jobs/gun.ts` and its view,
`src/life/cannon/**` and `src/life/people/garrison.system.ts`, `src/life/raid/sally.ts` only behind
options off by default; the two scenes as `<name>.scene.ts` in `src/life/lights/raid/`.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/fighting.md` above the rule. Orders 02b's and 04a's
Results. `src/life/lights/raid/defence.system.ts`.

## Not in this order
New pieces (07). Ships' fights (05, 06). Sound beyond the gun, the bell and the horn.

## Result   (the builder fills this in, then stops)
