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

Builder, 2026-12-14, branch `studio/fighting/03b-the-raid-seen`.

**Done**
- The plan is kept. `src/life/lights/raid/raid.system.ts` plans each rules raid with 03a's `planRaid` at its first
  ship and decides nothing itself; `src/life/lights/raid/kept.ts` holds the kept raid (times, lines, fires, ruins,
  camps). `src/life/raid/raid.ts` takes a `RaidScript` (off by default: Free raids are as before): the ship is
  paced to touch at the plan's time, each walker is hurried or slowed on the ground to reach, fire, turn and board
  at his times, she pushes off at hers; a raider thrown in the sea or a sunk ship is told to the plan (`stop`).
- One bell at the plan's 0; the sails are 34 columns out at the bell and come in for the full 60 s.
- Lines on the shared paper card only (the guide's first step, `raidSaid`): the shore line from the bell to the
  first keel, the warning for 8 s, the end line for 8 s at the plan's end. The "Tap the bubble" card and the old
  raid toasts are gone; no bubbles added.
- Daylight torches; a building that catches burns 20 s, then is a blackened ruin of its shape (stage 2), its people
  by a small fire beside it. Other fires are put out while a raid is on.
- The horn: every raider ashore runs for the ship. Mend is greyed while raiders are ashore (`tray.ts`).
- `holdRaids('away', …)` while the view is off her own land; lifted when she looks home and on dispose.
- Scenes: `raid` (first raid at midday, from the trader, her deals done, a Mill raised 8 columns from a beach,
  no defence, 300 gold, the bell 5 to 5.5 s after the page opens), `raid-big` (64 people, two longships, eight
  raiders, no defence), the old one renamed `raid-cannon` (lines in `lights-ready.ts` and its test; the four
  scenes built on it moved to `from: 'raid-cannon'`, a word each).
- The sloop draws all five holes (`sloop.show.ts`), its wake spaced by distance for speed 1.2.
- `window.__lc.raidTimes` (main.ts, a getter) reads the kept raids' times for pictures.

**Not done**
- The Mill is not the raid's aim in `raid`. The raid lands where the summon puts it, the beach nearest the
  treasury (the shop in the town square): the west beach by the pier, where a house stands 3 columns from the
  sand. The first raid's party goes for the nearest building, so the line names "the house" and the house burns.
  The Mill stands 8 columns from the north shore, where nobody lands. See Asks.
- The sails are not in picture 1: at the scene's zoom they are off the top-left of the screen at the bell + 10 s.
- `pushedOff` is not read in `raid` (the plan's end came first and the times stop at the end); in `raid-big` it was.
- The `raid-big` picture has one longship beached and the second still coming in, not both parties ashore.
- The sloop's wake and sail at 1.2 were not seen in the built game; no picture of it.
- `npm run perf:edit` not run.

**Pictures** (built game, 1440 x 900, 1x, seed 7), `.context/03b/`: `1-sails-and-line.png` (the paper line
"Raiders! Striped sails off the shore by the house."), `1b-sails-wide.png`, `2-torches-on-the-beach.png`,
`3-torch-at-the-eaves.png` (the house by the pier catching), `4-horn-running-back.png`, `5-end-line.png`
("Burnt: 1 building. Mend: Tools, Mend, tap the ruin."), `6-ruin-and-fire.png` (the house black, its shape kept, a
small fire's glow beside it; the seated people are hard to make out at this zoom), `raid-big-both-ashore.png`.
Times read from the game (`raid`, seconds after the bell): bell 0, keel 60.3, horn 71.1, end line 79.2 (plan end
79.2); pushed off not read. `raid-big`: keel 60.3, horn 75.6, pushed off 80.3, end line 86.1 (plan end 86.1).
Logs: `.context/03b/raid-log.txt`, `big-log.txt`; the script `.context/03b/shoot.mjs`.

**Tests run** (all through `tools/turn.sh heavy`): typecheck clean; eslint clean on the changed files;
`src/life/lights/raid` (with the new `raid.scene.test.ts`; `defence.test.ts`'s report check moved to the plan's
outcome), `src/life/raid`, `src/ui/lights/guide`, `src/ui/lights/raid.test.ts`, `src/empire/lights/fighting`,
`src/life/lights/fighting`, `src/app/lights-ready.test.ts`, `src/app/scene*`: all pass. The three raid scenes
opened as the every-scene check opens them on seeds 7, 1, 23 and 12 (a throwaway test, deleted): none throws,
none has an unreached home. Free line unchanged: `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.

**Traps**
- The plan turns the first raid's three at the catch (about 71 s), well before `plan.horn` (105). The horn sounds
  at whichever comes first, the plan's horn or the last landed raider's turn, so it sounds as they run.
- On seed 1 the Mill is not raised (no clear spot 8 columns from the beach `beachOf` picks). The town already has
  Mills of its own.
- `raid` is not exactly at midday: the sky is 0.41 to 0.59 through the day when it opens (the test allows 0.12).
- `tools/freeze-check.mjs` names the moment `raid`; it now opens the new scene.
- In `raid-big` the Blocks count shows 0 (the houses raised take them before the grant).

**Asks**
- Which beach for `raid`: put the treasury (or a bare beach) where the Mill can be nearest, or let the first raid
  go for the house by the pier as now? The scene can't make the Mill the aim without changing the town or the
  landing.
- The menu's Raiders switch (`src/ui/interface.ts`) sets the Free raids' `auto`, which Empire forces off, so it
  does not reach the rules' raids. It wants `e.holdRaids('menu', !on)` there (not my file).
- The four scenes moved to `from: 'raid-cannon'` belong to other areas (buckets, watch, gold-thieves, red-sails).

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

## After the merge (director, 2026-12-14)
Merged. The Free line unchanged (the Free raid's `script` is null), typecheck and eslint clean; raid, guide, ready
and menu: 17 files, 144 passed. Seen on the preview, seed 7: `.context/director/d-raid-keel.png` (64 s: the longship
off the pier, "Raiders! Striped sails off the shore by the house." on the paper card) and `d-raid-ruin.png` (100 s:
the house by the pier burning, "What they burnt stays burnt. Mend, in Tools…", Tools ringed). Decided: the first raid
goes for the house by the pier, as now; the Mill was a scene detail. The Raiders switch: taken out of an Empire's
menu (`9d1f5fe2`): raids there are the rules' to schedule, and it set only Free build's. Seen and left for cards: the
ship's price tags (Gun, Load 2 casks, Spyglass, Grapnel) pile over her at the pier; the scene's Mill stands alone on
the north plateau; the sails' stripes not made out at this zoom; the sloop's wake at 1.2 unseen.
