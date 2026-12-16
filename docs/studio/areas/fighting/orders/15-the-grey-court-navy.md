# Fighting 15 The Grey Court navy: enemies worth a fleet      (core)
Branch: `studio/fighting/15-navy`   Worktree: `prague/.context/wt-studio-fighting15`   From: lights/main (latest)   Port 5398.
Model: Opus 5.5. No hard turn cap; high quality bar; commit as you go. Beside you: Platform 21 (terrain streaming) and
World 11 (lookout towers, which call the nearest enemy ship: give them a clean way to call your patrols). Never touch
their worktrees.

## Derek, 2026-12-16 (his words)
"The enemy ships aren't actually very formidable right now. The longship is kind of a joke; this is the lowest tier of
enemy in my mind. I envision enemies having craft similar to yours, the big multi-sailed craft … There should be an enemy
fleet that actually requires a lot of effort to defeat, that you have to chisel down over time, and that requires you to
bring your own fleet." "You should always be on edge, fighting and exploring." And the early game's progression
everywhere: Missions, tuckable hints, the hand, unlock moments, gold and blocks.

## The ladder (the director's design; this order builds tier 3, and gives tier 2 its teeth if cheap)
1. Raiders' longships: the weakest (exist).
2. Red Sails pirates: fast two-masted sloops/brigs hunting in pairs (sloops exist: `foes/sloop`).
3. **The Grey Court navy (this order)**: three-masted warships (frigates and a ship of the line), many guns a side in
   broadsides, patrolling the sea lanes and their own waters (the Grey Court region, World 10's fjord island) in fleets:
   a ship of the line with two or three frigate escorts. Damage they take stays between fights (a ship limps home,
   repairs slowly), so a fleet is chiselled down over several sorties.
4. The Iron Fleet's city: later, its own order.

## What the player gets
1. **Grey Court warships drawn like hers** (the Free/Empire ship kit, `src/parts/actors/ships/`, at warship size: three
   masts, square sails that fill (Look 01's billow), gun ports in rows, the Grey Court's grey and white livery), clearly
   bigger and more dangerous than her early ships.
2. **They fight as fleets**: they sail in formation, turn to bring a broadside to bear (the guns' "!" and turning of
   World 08), fire volleys with longer range than hers, and focus her weakest ship; escorts screen the big ship. A lone
   first boat must flee; a fleet of upgraded ships can win, ship by ship, over more than one fight.
3. **Persistent damage**: each enemy ship's hull (and lost masts) is saved; a beaten ship sinks for good; a damaged one
   withdraws to its harbour and mends over minutes of play. Their fleet strength is visible (a small card when one is in
   sight: ships and their hull bars).
4. **Progression**: first sight of a Grey Court patrol brings a Mission ("The Grey Court's patrol: sink its frigates")
   with its hint; **fight missions show at the helm** (today the Missions and the guide are hidden at the helm, so the
   kraken's row is never seen: make the current fight's mission show as a small line at the helm, tuckable, the same
   manner as the Missions card); sinking the first frigate is an unlock moment (e.g. "New: Grey Court gunnery, +1 Guns
   level cap" or the frigate in her yard if her yard is tier 4: your design with Sea 24's tiers); wreckage pays gold and
   Blocks.
5. Lookout towers (World 11, running) can call the nearest patrol: expose a function they can call.

## Read first
`docs/studio/HOW-TO-WORK.md`, `STUDIO.md` §3, `FIRST-PRINCIPLES.md`; the Results of Fighting 11–14, Sea 24, Look 01,
World 10; `src/life/lights/fighting/foes/` (warship, sloop), `fleet/`, `guns/`, `wonder-guns/`.

## Hard requirements
Free build unchanged (`78d81893…`), `tools/free-graph.test.ts` passes. Every line in nine languages. Prepared scenes:
`ready=grey-patrol` (her fleet of three upgraded ships meeting a patrol), `ready=grey-patrol-lone` (her first boat alone),
`ready=grey-limping` (a damaged frigate withdrawing). Pictures from the built game at 1440 × 900 in `.context/fighting-15/`,
opened. Memory and sailing frames no worse with a patrol in sight. Targeted tests; typecheck via
`tools/turn.sh heavy npm run -s typecheck`. Commit after each unit, no attribution. Write the Result.

## Result (2026-12-16, branch `studio/fighting/15-navy`, last commit before this Result f7d13523)

**Done.** The Grey Court's navy: tier 3 at sea, built in `src/life/lights/fighting/foes/grey-navy/`. lights/main was
merged in at 738bebed (World 11's towers) and the director's note on it is answered below. I played it in the built
game (`vite build`, preview on 5398, `tools/turn.sh gpu`, 1440 × 900 at 1x, seed 7). The scripts aim with the mouse
and click to fire, as Derek does.

**What it does**
- **The ships** are the frigate's part (`src/parts/actors/ships/`) in two new looks (`rig.ts` `GREY_LOOK`; `paint.ts`;
  `frigate.part.ts`).
  - The frigate is slate grey with a thin white band down each row of black ports, a man-of-war's chequer, and white
    sails with a slate cross.
  - The ship of the line is a real three-decker: longer, broader and higher in the side, with three rows of ports and
    three tall masts carrying course, topsail and topgallant.
  - Sails fill and breathe through Look 01's `billowSails`. A mast shot away is drawn as a splintered stump
    (`frigate.lost`, a new vocab parameter), and the mast stands again once the ship is mended.
  - A ship sinks by the stern and lists as it goes down.
- **Patrols.** There are two, laid once on the chart's own water:
  - `court`: a ship of the line and three frigates on a loop west of World 10's Grey Court island.
  - `lane`: a ship of the line and two frigates on the z=508 sea lane.
  - A patrol sails in formation: a frigate ahead and the others on the quarters, at 0.7 of the slowest ship's pace.
- **The fight.** A patrol sees her within 32 columns, inside its own waters.
  - Every ship then takes a station round her **weakest** ship (`prefer`: the duel aims at that ship of hers). The
    line stands back at its 19 reach; the frigates fan out at their 17 reach, between her and the line.
  - Each ship turns its side to her and fires **rolling broadsides**, gun after gun down its side (the duel's new
    `armed.volley`). It fires 4 balls (frigate) or 6 (line) every 10 or 12 s, each ball from its own gun with its own
    smoke. Her guns reach 15.
  - The fight is over when she is 46 columns away or outside its waters. A lone first boat (pace 2.6, theirs 2.25 and
    1.8) gets away if she runs.
- **Damage stays.**
  - Hits are saved for each ship. A frigate takes 60, the line 140.
  - At 40% and 70% of its hits a ship loses its mizzen, then its foremast, and sails slower.
  - With 40% of its hull left it "limps home" to its harbour on the Court's west coast. There it mends a hit every 4 s
    of play (a frigate about 4 minutes, the line about 9), then rejoins its patrol.
  - A ship sunk is gone for good. It leaves its own wreckage (frigate 3 × 80 gold + 6 Blocks; line 5 × 120 + 10), and
    the default foe wreckage is now off for it. A patrol with every ship sunk is gone.
- **Progression.**
  - At first sight the helm's caption says "The Grey Court's navy!", each ship's pin shows a one-time "!", and the
    patrol becomes her mission: "The Grey Court's patrol: sink its frigates (n of m)", then "Sink the Grey Court's
    ship of the line".
  - The mission's hint, "Their guns outrange yours. Bring your fleet, close in, and sink the frigates one at a time",
    shows under it. Her first hit on a Court ship also makes its patrol her mission.
  - The first frigate she sinks gives "New: Grey Court gunnery. +1 Guns for every ship that fought", which raises Sea's
    `s.sea.up` Guns level by one, to the top at most.
- **The patrol card at the helm**, on the left under Leave, while a patrol is in sight. It lists each ship with a hull
  bar in foe red, "limping home" or "mending" under the ships that are away, and sunk ships struck out.
- **The fight's Missions at the helm** (`fighting/helm-missions/`). This is the Missions card's own paper and rows,
  top right, at the helm only.
  - It shows every show's mission row: the navy's, the towers' ("Take the lookout tower") and the kraken's.
  - The fight nearest her leads, with its hint under it (a new optional `hint` on `TodoLine`).
  - A small – tucks it down to "Missions +", and a tap brings it back.
- **Lookouts.** A Grey Court tower that sees her calls the nearest free patrol to where she is: `answerTowerCalls`
  handles `people === 'grey-court'`. Any rules can also call `callPatrol(ctx, x, z)`. A called patrol leaves its route
  for up to 150 s, or until it arrives, unless it finds her first.
- **Her ships mend ashore.** In the duel, while she is off the helm (and has been at one this session), each of her
  ships mends a hit every 12 s of play. Without this the multi-sortie loop could not work, because her own hits never
  mended before.
- All lines are in nine languages: `grey-navy.lines.ts`, `helm-missions.lines.ts`, and `towers.hint` added to
  `towers.lines.ts`.

**Tuning, played in the built game**
- `grey-patrol`, her three upgraded ships (Hull 2, Guns 2, Sails 1), fighting on with hard turns:
  - In about 90 s she sank one frigate and drove the line (118/140) and both other frigates home.
  - She lost her helm frigate at about 45 s, and her galleon and other frigate were left at 9–13 of 14.
  - A sortie that breaks off when one of hers is at a third drives one frigate off.
- Standing still, lying to with no hard turns, the patrol's focused broadsides sank her frigate in about 12 s.
- `grey-patrol-lone`: her first boat lying to is sunk by the first broadside or two (about 14 s). Running, she gets away.
- `grey-limping`: chasing the 72%-damaged frigate, her fleet sank it in about 20 s. It fired back (4 hits on her), then
  "Grey Court frigate sunk", the gunnery line, and the card struck it out.
- Sizing by test (`grey-navy.sizing.test.ts`, 4 seeds, her fleet AI only, no aimed hand):
  - A sortie drives off one frigate and never sinks the whole patrol.
  - Fought to the end, she drives all the frigates off, sinks 1–2 ships, and loses 1–3 of her 3.
- Earlier tries were far too easy (frigate 20 hits: all three frigates sunk in about 20 s) and then too deadly (volley 5
  every 6 s with ±0.25 hull margins: her whole fleet gone in about 40 s). The numbers above sit between.

**Scenes** (each opens at the helm by day in the Court's water)
- `?empire=new&ready=grey-patrol`: her frigate at the helm with a galleon and a frigate astern, all upgraded, and the
  patrol 42 columns off her bow, coming on.
- `ready=grey-patrol-lone`: her first boat alone, its long gun fitted, the same patrol.
- `ready=grey-limping`: her fleet, with a frigate 14 columns off her bow at 72% damage, two masts gone, limping to its
  harbour. The rest of its patrol is about 160 columns north on its route.

**Pictures** in `.context/fighting-15/` of this worktree. I opened each one.
- `patrol.png`: first sight. The line and three frigates come on, with pins, the card on the left and the Missions
  with the hint on the right.
- `close.png`: a Grey Court frigate's slate-and-white chequered side beside her frigate and galleon, with the red rings.
- `fight-by-the-coast.png`: the fight under the Court's mountains.
- `fight-limping-home.png`: two frigates "limping home" on the card.
- `limping.png`: the limping scene.
- `frigate-sunk.png`: "Grey Court frigate sunk" and the gunnery line.
- `gunnery.png`: the card with the frigate struck out.
- `lone.png`, `lone-hit.png`, `lone-sunk.png`: her first boat alone, struck by a broadside, then "Your ship is sunk".
- `tucked.png`: the helm's Missions tucked to "Missions +".
- `sheet-L.png` and `sheet-lone.png`: the chase and the lone fight, four frames each.
- The scripts are `.context/fighting-15/shoot.mjs` (steps: wait, shot, keys, wheel, fight with weave and aim) and
  `ascii.mjs` (the chart's water as text).

**Checks**
- vitest, 207 passed:
  - `grey-navy.test.ts` (11) and `grey-navy.sizing.test.ts` (3).
  - The duel, `foes.test.ts`, kraken, towers, pins, wreckage, `tag/tag.test.ts` (the passing-line test rewritten for
    the new rule), `ships.test.ts` (new: the Grey looks whole and dismasted, and their sails).
  - `app/ready/scene.test.ts`, `src/i18n`, fleet and hulls, warship, and `tools/free-graph.test.ts`.
- Typecheck is clean, and eslint is clean on every touched file.
- `tools/translate/lines.test.ts` fails on other areas' keys only (`place.act.ts`, `stack.show.ts`, `finds.ts`, extra
  locale strings). None are mine, and it fails the same way on the base.
- The Free digest is unchanged at `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.
- Memory at ×2 (`page-memory.mjs`, 40 s, seed 7), `grey-patrol` against `grey-court` (the same water, no patrol near):
  graphics 613 against 606 MB, live heap 172 against 154 MB. That includes her three ships, which `grey-court` does
  not have. Peak heap was lower (284 against 455).
- Sailing frames at the helm, 300 frames:
  - `grey-court` and `grey-patrol-lone` are steady at 16.7 ms.
  - `grey-patrol` mid-fight has a median of 16.7 ms, 2–4 frames over 25 ms and none over 50 (`fleet-fort` had 0). The
    first measure at first sight had 59 frames over 25 ms, likely the new looks' meshes and cards being made. See
    Not done.

**Files outside the folder** (all small; the owners' are named)
- Fighting's own:
  - `duel.rules.ts`: `volley`, `scatter` and `ripple`; the `prefer` target; hull-shaped hits for a broadside's balls;
    `hullLeft`; `onHull`; her ships mending ashore.
  - `duel.show.ts`: a broadside ball's smoke at its own gun.
  - `foes.ts`: `FoeArms.volley` and `FoeClaim.prefer`.
  - `pins.ts` and `pins.show.ts`: the navy's pins and "!".
  - `wreckage.rules.ts`: `grey-navy` added to `NOT`.
  - `kraken.show.ts`: the row's hint.
- World's `towers.show.ts` and `towers.lines.ts`: the row's hint `towers.hint`, in nine languages.
- Platform's `src/life/lights/todo.ts`: an optional `hint`.
- Platform's `src/life/lights/tag/passing.ts`: one passing line at a time, where it was two. A line that comes while
  another has shown under 2.5 s waits its turn (at most two wait, the oldest dropped). This is the director's ask that
  the helm never stack three captions: the keys line, the fleet tip and the tower hint.
- Sea's and the kit's: `rig.ts`, `paint.ts`, `frigate.part.ts`, `ships.vocab.ts` (`frigate.lost`), and
  `ships.test.ts`.

**Not done, and judgement calls**
- **Red Sails tier 2** got no extra teeth.
- **The sim's upgrades.** The sizing test passes `sea.up` through `fleetSea`'s saved state, and it may not reach the
  dock levels there. The browser tuning is the one to trust.
- **First-sight hitch.** The first frames when a patrol comes into sight stutter while its meshes are made. The meshes
  could be warmed earlier, but I did not.
- **Pins over the caption.** At first sight the pins can stand over the helm's caption for a moment.
- **Missions ashore.** The Grey Court row is listed only after the town's stops, so it often sits fourth and faint.
  At the helm it leads.
- **Furled at station.** A Court ship holding its station with its side turned eases its pace, and its canvas then
  shows mostly furled. These are fighting sails; it reads a little bare up close.
- **The gunnery unlock** is a free Guns level, the same shape as the kraken's hide. A "+1 Guns level cap" would need
  Sea's `UPGRADE_TOP`.
- **Home after sinking (not mine).** In the fleet scene, after her helm ship sank, the view at home was a blank sandy
  screen for a while: the town was not drawn, with the Missions card over it.

**Asks**
1. **Director, for Derek:**
   - Is a patrol this hard right? Her full upgraded fleet drives it off but loses about one ship a fight; a lone boat
     must run.
   - Is "focus her weakest" too cruel at the helm when she lies still? Hard turns spoil their aim, as with the sloop.
2. **Platform** (`passing.ts`): I changed the passing line to one at a time with a short queue. Please check that no
   town-view or job line now waits too long.
3. **Slice/Home** (`todo.ts` `storyOf`): a fight row could lead the Missions ashore too while a patrol is in sight.
4. **Sea**: `UPGRADE_TOP` if the Court's gunnery should raise the Guns cap rather than give a free level.
5. **Platform**: the blank home view after a sink in `grey-patrol` (see Not done), seen once at 0bcb49ac.
