# 03b the raid, seen            (core)
Model: Opus   Branch: studio/fighting/03b-the-raid-seen   From: lights/main with 03a merged
Starts: when 03a has merged. Browser: yes (one of the studio's two). May run beside any order with none.

## What the player gets
A bell; striped sails off one shore, and a line on paper that says which; raiders with torches up the beach
in daylight; a horn, and they run for the ship; then one line on paper that says what she saved and what
she lost. Two minutes from the bell, and she always knows where to look.

## Done when
- **`src/life/lights/raid/raid.system.ts` keeps 03a's plan** and decides nothing itself: each longship
  touches at its time, each raider is at his building, back aboard, and gone at his times (hurry or slow a
  walker to keep them; he walks on ground, round water and walls, never through). A raider the plan stops
  is seen to be stopped. The Free build's raid is untouched: its files change only by an option that is
  off by default.
- **The bell and the sails.** One bell at the plan's start. The longships are in sight on the water off
  the landing shore from the bell on, sails striped red and white, coming in for the full 60 s. The view
  is never moved for her: the line's naming of the shore is how she finds them.
- **The lines are on the shared paper card** (the game's one; make no new card), never bare ink: the shore
  line from the bell until the first keel touches; the warning line for 8 s; the end line for 8 s within
  5 s of the plan's end. Nothing else is said during a raid: the "Tap the bubble" note card is gone.
- **Daylight.** A raid is in day or dusk; raiders carry lit torches; a building that catches burns 20 s and
  is then a ruin that keeps its shape, blackened, with its people by a small fire beside it.
- **The horn** at the plan's horn time, and every raider ashore turns and runs.
- **Mend** cannot be picked in Tools while raiders are ashore (the tool is shown greyed, as a tool she
  cannot afford is); after the end line it works as today, and the price pill over a ruin is the shared one.
- **Nothing runs unseen.** `holdRaids` is called while she is not looking at the home town (the view is on
  another island or at sea). Order 05b and 06b add the helm and the fights.
- **Scene `raid` remade** (`?empire=new&ready=raid`): the first raid, at midday, the home town with its pier
  and a Mill 8 columns from the landing beach, no defence, 300 gold; the bell rings 5 s after it opens.
  Scene `raid-big`: 64 people, two longships, eight raiders, no defence.
- **Pictures** from the built game (1440 × 900, 1x) in `.context/03b/`, scene `raid`: (1) 10 s after the bell:
  sails, the paper line naming the Mill's shore; (2) raiders on the beach with torches; (3) the torch at the
  Mill's eaves; (4) the horn: raiders running back; (5) the end line on paper; (6) the ruin with its people
  by the fire. And the times, read from the game: bell, keel, horn, pushed off, end line. From `raid-big`: one
  picture of both parties ashore. Look at each before you list it.
- Targeted tests pass (`src/life/lights/raid`, `src/life/raid`, `src/app` scenes), typecheck and eslint
  clean on your files, the Free build line unchanged.

## Yours to touch
`src/life/lights/raid/**`; the two scenes (a `raid.scene.ts` and `raid-big.scene.ts` in
`src/life/lights/raid/`; take the old `raid` out of `src/app/lights-ready.ts`, lines only);
`src/life/raid/**` only behind an option off by default.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/fighting.md` above the rule. Order 03a's Result.
`docs/studio/areas/fighting/orders/01-survey.md`'s Result (what the old raid did, with times).

## Not in this order
The Cannon, the castle's troop, squads, powers, the gun in her hand (04a, 04b): in this order's scenes the
town has none. Assaults.

## Result   (the builder fills this in, then stops)

## Director's notes (2026-12-13, before the start)

Open with what 05b left unseen, ten turns at most, pictures in your own folder: in `ready=duel` do nothing
until the sloop boards ("They are aboard: {n} gold gone."); in `ready=duel-lost` row home and press "Mend
her" (with blocks, and once without: `duel.no-blocks`); one picture of the sloop beside a longship, a cog
and the hulk at 20 columns. A raid held while she is at a helm or in a fight is yours anyway: see it.
Start from the trunk with Fighting 05c merged.

## Director's notes (2026-12-13, before the start, after 05c)

Two more for the opening ten turns, both in `sloop.show.ts`: the sloop now takes six hits and the show
draws at most three holes, so hits four and five show nothing (draw all five); and the drawn sloop sails
at `SLOOP.speed`, which 05c moved to 1.2: look that its wake and sail still read right. Start from the
trunk with 05c and 05d merged.

## Director's notes (2026-12-14, the start)

Start from the trunk as it is now (05e, 05f, 10a to 10c and Home 12, no workers, all merged). Since these notes
were first written:
- The duel's loose ends are mostly seen (05e square on, 10b the circle). Of the opening ten turns keep only two: the
  sloop's holes for hits four and five (`sloop.show.ts`, draw all five), and its wake and sail at speed 1.2. Five
  turns at most, then the raid.
- Today's `ready=raid` has a Cannon and a Lightning in it. Keep that scene under the new id `raid-cannon` (lines
  only in `lights-ready.ts`, with its `sees` line), and make `raid` the first raid as above, no defence.
- No workers: a burnt building is a ruin and pays nothing until mended; its people sit by the fire. Nothing asks
  for hands.
- The menu's Raiders switch and its guide line stand: while it is off no raid comes. Your scenes set it on.
- Ripe bubbles: at most three kinds show before the Flag (Home 06c). The raid's own lines go on the shared paper
  card only; do not add bubbles.
- Port 5338. One browser only while Derek plays: use `tools/turn.sh gpu` for every browser.
