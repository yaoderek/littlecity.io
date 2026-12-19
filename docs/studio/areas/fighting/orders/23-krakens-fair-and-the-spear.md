# Fighting 23 Krakens fair: never at home, rarer for a small fleet, and the kraken spear      (core)
Branch: your Conductor workspace's branch, reset to lights/main first.   Port 5430.
Model: Opus 5.5. No turn cap. Commit after each unit, no attribution lines.

## Derek, 2026-12-19 (his words)
"Decrease the frequency of kraken appearances. It should scale with the strength of your fleet, not just be constant.
Right now you can encounter krakens even in your own harbor. First off, your harbor should be a safe space. That sea area
shouldn't allow spawning krakens. Second, kraken spawn rates should scale with the strength of your fleet, like number of
ships. And add an item to the shop called kraken shot … a one-time use thing that can instantly kill a kraken. Maybe you
click F to use the kraken killer, or a kraken spear, to get rid of a kraken immediately, because right now they're a bit
annoying."

## Where it is
`src/life/lights/fighting/kraken/kraken.rules.ts`: the comment at the top and `KRAKEN`.
- **When it comes:** the sea's deck (`../../sea/met/deck/deck.rules.ts`) deals it when:
  - she has a gun aboard;
  - she has taken the helm at least `sails: 2` times;
  - she is at least `away: 45` columns from her home berth;
  - at least `rest: 300` s have passed since the last kraken.
- **The deep:** past `deep: 220` columns, and more so in rough water or a storm (`wild`), the rest is cut to as little as
  0.15× (45 s).
- **Why it reaches the harbour:** 45 columns from the berth is still inside the home harbour since World 12/15 made home
  a big harbour, and the first boat's fitted gun counts from the start.

## The work
1. **Home waters are safe.**
   - No kraken rises, and none follows her in, within the home harbour's water plus a margin past its mouth. Work the
     area out from the home harbour's real water body (World 12's harbour), not a radius from the berth; any friendly
     harbour she owns is safe too.
   - A kraken chasing her gives up at the line: its arms sink and its head turns away, with the line "It won't follow you
     into the harbour".
   - At the helm, crossing out of home waters says "Open sea" once a sail, and coming back says "Safe waters". Plain,
     short said-lines.
2. **Its rate follows her fleet's strength.**
   - **Strength:** the ships she owns, weighted by kind (first boat 1, skiff 1, cog 2, pathfinder 2, frigate 3,
     galleon 4) plus one for every two upgrade levels across them. Put it in one pure function with a test.
   - **The rest between krakens:**
     - strength 1–2: no kraken at all (her first boat and one small ship are never hunted);
     - strength 3: about 15 minutes of play;
     - shortening smoothly to about 5 minutes at strength 12 and above.
   - **The deep and the weather:** they still shorten it, but gently (×0.7 deep, ×0.6 rough, ×0.5 storm), never below
     2 minutes.
   - Size and toughness already grow with the fleet; keep that.
   - Tell the player once: when the first kraken can come (strength reaches 3), a Missions/hint line says "Bigger fleets
     draw krakens in open water".
3. **The kraken spear** (the Shop on a ship's card: Sea 29's shop, `src/empire/lights/sea/gear.ts`).
   - **Buying it:** a new item, the "Kraken spear". It is unlocked once and then bought per piece; a piece is used up
     when thrown. The rule for unlock prices is a few hundred gold; spears are cheap enough to carry two or three.
     Pieces sit on the ship as a count, not in an equipment slot, so they need no slot.
   - **Using it:** at the helm, while a kraken is up and she carries one, a clear prompt shows: "F Kraken spear (2)". If
     F is already taken at the helm, pick the nearest free key and say why in the Result.
   - **What happens:** the spear flies from her bow on a rope to the kraken's head, or to its middle if the head is under.
     It strikes and the kraken is driven off at once: every arm lets go and sinks, the head sinks, and the water churns.
     Reuse the "driven off" ending (`kraken-won`), shortened, with its hoard, so a spear is a real way to win.
   - **On deck:** the spear shows on her deck while she carries one.
   - **No spear:** if she has none and a kraken rises, the first time only, a line says "A kraken spear from the Shop
     drives one off at once".
   - **Fleet:** when her fleet is out, the spear is thrown from the ship she commands.
4. **Look and feel:** the throw and the kraken's end must read well at full size. Picture a frame sequence and open it
   beside the existing kraken fight frames. Reuse the kraken's own meshes and the game's rope and harpoon pieces where
   any exist; nothing reinvented.

## Scenes
- `ready=kraken-spear`: at the helm in open sea, a frigate with two spears, a kraken just risen.
- `ready=home-waters`: her ship just inside the harbour mouth with a kraken following, which gives up at the line.

## Hard requirements
- **Languages and saves:** every line goes through `t()` with all nine languages. Saves keep working; a save with no
  spears loads with zero.
- **Free build:** unchanged: `node tools/digest.mjs | grep -v '^empire\.' | shasum` stays `78d81893…`.
- **Tests:** targeted tests only, never the whole suite on this Mac (the director runs the gate on GitHub). Write tests
  for:
  - strength and the rest it gives;
  - no kraken in home waters;
  - the chase giving up at the line;
  - a spear used up and the kraken driven off;
  - the shop unlocking and buying spears.
  Typecheck through `tools/turn.sh heavy npm run -s typecheck`. Browser only through `tools/turn.sh gpu`, short runs.
- **Jobs:** no `sleep` or poll loops, and no single job longer than about 4 minutes. Never push, merge or deploy.
- **Result:** write it in this order: the numbers chosen, the key, the pictures and the tests run.

## 5. Added 2026-12-19: more to fit in the slots
Derek: "add more viable items you could buy, like streamlining, better speed, better whatever. Make the boat a little bit
more modifiable. Right now there's not really items you can equip in the slots besides the mortar."

The Shop has net, lamp, long guns, heavy shot, chain shot, fire shot and the mortar (`src/empire/lights/sea/gear.ts`), most
of them guns. Add fittings that change how she sails and lasts, so the slots become real choices:
- **Copper sheathing:** +15% speed. The first cheap item, so there is something to buy early.
- **Topsails:** +25% top speed, −10% turning.
- **Big rudder:** +35% turning.
- **Iron plating:** +40% hull hits, −10% speed.
- **Pumps:** out of a fight she mends one hull hit every 20 s at sea.
- **Swivel guns:** her guns reload 30% faster.
- **Spyglass:** foes, finds and towns show on the chart from twice as far.
- **Big hold:** +50% fish and trade gold she brings in.

Rules for every fitting:
- **Prices:** in the same ladder as the rest (unlock once, then per piece).
- **Shown on her:** each is visible on the ship, e.g. copper at the waterline, plates on her sides, a taller topsail, a
  bigger rudder, a swivel on the rail.
- **Stat bars:** her card's bars (Speed, Guns, Sight, Hull) show the change with the fitting in (a "+15%" beside the bar).
- **Cheap and early:** two or three can be bought before the first fight, so early ships can be built for speed or toughness.

Keep the effects plain: one number each, read where speed, turning, reload and hull are already read. Add a test per
effect and a picture of a ship carrying three fittings beside a bare one.

## Result (2026-12-19, this workspace's branch `yaoderek/qy3v7`, from lights/main 6227bbe2)

**Done.** Commits 74d7bb3d (rules, Shop, card, deck), 784daa6b (F key, the throw drawn, lines, scenes) and cdfc5b76
(the throw made readable). Seen in the built game (`vite build` to `.context/dist`, preview on 5430,
`tools/turn.sh gpu`, 1440 × 900 at 1x, seed 7). Free digest `78d81893…` before and after.

**1. The numbers chosen** (`src/life/lights/fighting/kraken/fair.ts`, pure, `FAIR`)
- **Strength** (`fleetStrength`, `shipsOwned`): first boat 1, skiff 1, cog 2, pathfinder 2, frigate 3, galleon 4
  (dinghy 1), plus 1 for every 2 upgrade levels across her ships. Counted: the first boat once mended, and every
  shipyard ship launched (a ship still building does not count).
- **Rest between krakens** (`restFor`):
  - strength 1–2: no kraken at all;
  - strength 3: 900 s of play;
  - shortening geometrically to 300 s at 12 and above. For example 6 → about 620 s and 9 → about 430 s.
  - The wild-water multipliers apply the strongest only: deep ×0.7, rough ×0.6, storm ×0.5. It never goes below
    120 s.
  - Toughness in the deep and in wild water is unchanged (×1.25 / 1.4 / 1.6), and so is growth with her guns and
    ships.
- **The first kraken:** its rest counts from when her fleet first reached strength 3 (`bag.since`). An old save
  that is already strong therefore waits one full rest from its first sail after this lands.
- **Home waters** (`inBay`, `safeWater`): a box round World 12's bay, from the plan's `landing.bay` (middle,
  half width, half depth, way out). It covers the bay, 12 columns of sea past the mouth, and 3 columns beside and
  behind. Each of her shipyards counts as a friendly harbour, safe for 14 columns round it. An older landing with
  no bay falls back to the old rule, 45 columns round the berth.
  - No kraken rises in home waters (`may`).
  - Its arms and head never rise or swim into home waters (`wet` refuses them).
  - The sea now hands the deck `bay` with `her` (one field on `Her`; one line in `sea/start.ts`).
- **Giving up at the line:** once its arms are up, she crossing into home waters ends the fight:
  - every arm dives;
  - its head turns away from her over 1.3 s (`KRAKEN.turn`, head phase `away`), then goes under;
  - the caption "It won't follow you into the harbour";
  - no hoard, no hide.
- **Said at the helm:**
  - "Open sea" the first time she leaves home waters on a sail;
  - "Safe waters" the first time she comes back (not said when a kraken gives up at that moment);
  - once ever, when she is out in open sea with strength 3 or more: "Bigger fleets draw krakens in open water".
- **The spear** (`src/empire/lights/sea/gear.ts`, the Shop):
  - Unlock 300 gold, then 50 a piece.
  - Carried aboard as a count, with no slot, 3 at most a ship (`SPEAR.most`). Bought from her card, a spear goes
    straight aboard; once she carries 3, it is kept in store. A store's spear can go aboard another ship with "Fit".
  - Saved in the shop bag as `spears` by ship key. A save with none loads with none, and a broken count reads as
    none.
  - A sunk ship takes hers down with her (`dropGear`), and the Shop tidies away spears on ships she no longer has.
  - Flight time is 0.6 s + 0.045 s a column (about 1 s).
  - The spear's kill ends the kraken in 0.6× the usual time. The full `kraken-won` ending runs: the hoard, and the
    first time the hide.
  - While a spear is in the air, the kraken's next blow waits.
  - The first kraken that rises with none aboard is followed by "A kraken spear from the Shop drives one off at
    once" (once ever).

**2. The key: F.** F is free at the helm (not one of the job keys W A S D, arrows, Space, E, Enter, Q, T, and the
mortar has R).
- The helm's `keyFirst` hook in `sea/start.ts` passes F to the kraken's `throwSpear()` while she is at the helm.
- The kraken's card at the helm gets a foot line, "[F] Kraken spear (2)", with the key in the tags' key-cap. It
  shows only while a spear may be thrown: a kraken up and fighting, none already in the air, at least one aboard.
- Tapping that foot line throws a spear too (a phone has no F).
- With her fleet out, the spear is thrown from the ship at her helm, and her spears are counted on that ship.

**What is drawn:**
- **The throw:** the harpoon is drawn from the game's pieces: the duel's grapnel rope (`ropeMesh`, now exported) and
  a harpoon mesh (`harpoon()` in `kraken.meshes.ts`: an oiled-ash shaft, lashings, a long iron head with two barbs).
  It is thrown from her bow and lobbed high over her masts, then drops into the head, or onto the water where the
  head lies under, with its line paying out behind.
  - A flat throw was tried first. From the helm camera, straight behind her, it was seen end on as a dot.
- **The strike:** a burst of spray and ink, rings on the water, and "Speared! The kraken is driven off". The head
  jerks back with its maw open and sinks with the spear in it; the line stays taut a moment, then goes slack.
- **On her deck:** the spear lies fore and aft on two chocks on her foredeck, with a coil of line, while she carries
  one (`dress.ts`). Buying the first plays the Shop's fitting moment.

**Scenes** (both tested as the shell opens them, `fair.scenes.test.ts`, full run):
- `ready=kraken-spear`: her frigate in open sea by day, two spears aboard; the kraken rises at once.
- `ready=home-waters`: her armed first boat 4 columns inside the line, bow out to sea. The kraken rises just past the
  line ahead of her (a prepared `shore` layout), and once risen it gives up.

**3. The pictures** (this worktree's `.context/fighting-23/`, script `shoot.mjs`)
- `spear-ready.png`: the fight with the card's foot "[F] Kraken spear (2)", and `card.png`.
- `spear-00…23.png` and `spear-sheet.png`, beside the kraken fight frames as they stand:
  - frames 2–5: the harpoon climbing over her masts and dropping onto the head;
  - frames 6–8: the jerk, the arms going under;
  - frames 8–11: the head sinking in rings.
- `spear-after.png`: the hoard afloat and "New: Kraken hide".
- `home-00…27.png` and `home-sheet.png`: the kraken rising past the line, its arms sinking, its head turning away.
- `home-gives-up.png`: full size, with the caption, its back turned, and the no-spear line.
- `deck-a/b/c.png` and `deck-pair.png`: the spear on the frigate's foredeck, close.

**Judged:**
- The card's foot and the give-up read clearly.
- The throw reads, but it is quick. From behind her it shows as a dark harpoon arcing over the masts. The line is
  hard to see end on.
- On deck the spear is small at the usual zoom: like the shop's shot racks, it is seen close.
- In `home-waters` the sea past the mouth is still misted on a fresh start, so the kraken stands in the mist.
- The first-boat helm view hides some of the frigate's foredeck behind her rigging.

**4. Tests run** (targeted, `tools/turn.sh heavy`)
- `kraken.test.ts`: 31 tests, including 11 new under "krakens fair (Fighting 23)" and "the kraken spear in the Shop":
  - strength;
  - the rest and its curve, and wild water;
  - a lone first boat and a boat with one skiff never hunted;
  - the first kraken's rest from `since`;
  - no kraken in home waters;
  - the chase giving up at the line;
  - Open sea, Safe waters and the fleet warning, each once;
  - a spear used up and the kraken driven off with its hoard;
  - no spear: none thrown, and the line said once;
  - spear saves;
  - unlock, buying 3 aboard, the 4th to store, fitting to another ship;
  - a sunk ship's spears gone, and spears on ships no longer hers tidied.
  The old tests now give her a cog: with a lone first boat no kraken is ever dealt.
- `fair.scenes.test.ts` with `LC_FULL=1`: 2 passed.
- Also passed: `sea/shop`, `sea/met`, `ships/dress`, `ships/dock`, `ui/lights/shipyard`, `fighting/duel`,
  `app/ready/scene.test.ts`, `src/i18n`, `tools/free-graph.test.ts`. That is 224 passed in all.
- Typecheck is clean. Eslint is clean on every changed file. No world-making file was touched.

**Files outside the kraken's folder:**
- Sea: `sea/met/deck/deck.rules.ts` (`Her.bay`, optional), `sea/start.ts` (`bay` handed to the deck; F to the spear
  in `keyFirst`).
- Sea: `empire/lights/sea/gear.ts` (the spear: counted items), `sea/shop/shop.rules.ts` (`spears()`, tidy),
  `shop.lines.ts` (5 lines × 9 languages), `shop.test.ts` (the bag's new field).
- Interface: `ui/lights/dock.ts` (the spears row on Ship, "n aboard" in the Shop, "Aboard the …"),
  `ui/lights/gear-icons.ts` (its picture).
- Ships: `ships/dress.ts` (on her deck).
- Fighting: `duel/duel.show.ts` (`ropeMesh` exported).

**Not done, and judgement calls:**
- The keys line under the helm (W sail · …) does not list F; the card's foot says it.
- In the `kraken-spear` scene the fleet warning shows while the kraken is up, because it is the scene's first sail
  out. In play it comes on the first crossing into open sea, long before a kraken can.
- Friendly harbours are her shipyards' water. Conquered places and towns of hers with no yard do not count.
- No sound.

**Asks:**
1. Director, for Derek: are the rests right (15 min at 3 down to 5 min at 12, gentler in the deep and in storms)?
   Is the spear's price right (300 to unlock, 50 a piece, 3 a ship)?
2. Interface: the helm's keys line could add "F spear" while one may be thrown.

## Result, §5 more to fit in the slots (2026-12-19, same branch, after lights/main merged in at 673fcee5)

**Done.** f8e7e6d3 is §5 alone. 415349b8 is a fix to §1–4 found while testing §5 (see under Fix). Seen in the built
game (preview on 5430, 1440 × 900 at 1x, seed 7). Free digest `78d81893…` before and after.

**The fittings** (`src/empire/lights/sea/gear.ts`, `GEAR` and `GEAR_FX`; one pure reader each). Each takes a slot like
the rest, is unlocked once and then bought a piece at a time, gold only.

| Fitting | Unlock | A piece | One number | Read where |
|---|---|---|---|---|
| Copper sheathing | 60 | 35 | pace ×1.15 | the duel's `craftPace` (her helm and her fleet following) |
| Big rudder | 90 | 50 | turn ×1.35 | the helm's `stepBoat` (`Boat.turn`, set by `sea/start.ts`) |
| Pumps | 120 | 60 | a hit mended every 20 s | the duel's tick: at sea, no new hit and no foe laying on her for 20 s |
| Spyglass | 180 | 90 | chart reach ×2 | the helm chart (`ChartSource.reach`): foes, towns and lights from 88 columns, not 44 |
| Iron plating | 220 | 110 | hull ×1.4 (rounded), pace ×0.9 | the duel's `ofHull`; `craftPace` |
| Big hold | 240 | 120 | gold ×1.5 | Life 01's net haul; her trade route's rate (`home/rules.ts`) |
| Topsails | 260 | 130 | pace ×1.25, turn ×0.9 | `craftPace`; `stepBoat` |
| Swivel guns | 500 | 220 | reload ×0.7 | her hand's gun (`gun.rules`) and her fleet's guns (`fleet.rules`) |

- **Cheap and early:** copper, the rudder and the pumps together cost 415 gold, about five minutes of the first half
  hour's income. So a first boat can be built for speed or toughness before the first fight.
- **Where they sit in the Shop:** cheap first, mixed among the old items. The Shop now lists 16 rows.

**Seen on her** (`dress.ts`)
- **Copper and plating** are drawn on her hull itself, made for each hull shape, the way the hull bands are:
  - copper is a warm band at her waterline with a pale green weathered line along its top;
  - plating is five dark riveted plates a side.
- **The topsail** is a cream square of canvas on its own yard and topmast, over her yard.
- **The big rudder** is a tapered dark blade with iron straps on her sternpost, its tiller over her taffrail.
- **On deck:** the pumps (a well, a barrel, a long handle, a spout) to port amidships; the spyglass on its stand
  at her stern; the cargo of the big hold (crates roped down and a barrel) to starboard forward.
- **The swivel gun** stands on a post at her starboard rail near the bow.
- **The Shop has a picture for each fitting** (`gear-icons.ts`).

**Her card's bars** (`dock.ts`, `gearNotes`) say what her fittings do, beside the bar, with the fittings' names as its
title:
- Sails: "+29% ↻ −10%" (speed, then turning);
- Hull: "+40%";
- Guns: "↺ +30%";
- Lamp: "◎ ×2" (beside the bright lamp's "+50%").

The Speed bar and the next-level marks include the fittings. A long stat line now wraps under the bar instead of
being cut off.

**Scene:** `ready=fittings`, opened from the launch scene. Her ships lie at sea by day:
- a bare frigate at her helm;
- a frigate with copper, plating and topsails;
- a galleon with the rudder, pumps, swivel guns and spyglass.

Right-click a ship for her card. It is tested as the shell opens it (full run).

**Pictures** (`.context/fighting-23/`)
- `fit-wide.png` and `fit-wide-zoom.png`: the bare frigate beside the fitted frigate and the galleon.
- `fit-side.png`, `fit-stern.png` and `fit-close.png`: the fitted frigate, the bare frigate and the galleon, close.
- `fit-card-3.png` and `fit-cards.png`: the fitted frigate's card: "14 hits +40%", "+29% ↻ −10%".
- `fit-card-4.png`: the galleon's card: "↺ +30%", "↻ +35%", "◎ ×2".

**How they look:**
- The topsail and rudder read at the usual zoom.
- The plating reads as darker sheets.
- The copper is a thin warm line at her waterline: clear close up, faint at the builder's usual zoom.
- The deck pieces are as small as Sea 29's shot racks.
- The galleon's card with four slots is tall, as Sea 29 noted.

**Tests run:** `src/life/lights/sea/shop/fittings.test.ts`, 11 tests: one per effect through its real reader, the
Shop ladder and the card's notes, and the scene. Also passed (299 in all, `LC_FULL=1`): `sea/shop`, `fighting/duel`,
fleet and fleet-hits, `sea/acts`, fishing, chart, `ships/dress`, `ships/dock`, `ui/lights/shipyard`, stage4, away,
sailing, momentum, `src/i18n`, `tools/free-graph.test.ts`, kraken, `app/ready/scene.test.ts`. Typecheck and eslint
are clean.

**Fix (415349b8):** with §1–4, a kraken prepared by the deck with no spot given was no longer dealt. The deck asks
the kraken's `may`, which now required fleet strength and the rest. The deck now tells `may` the deal is prepared,
and a prepared deal is asked only where, not when. This was found by `fleet-hits.test.ts` "the kraken's blows go
round her ships"; the scenes were unaffected because they give a spot.

**Files outside the Shop:**
- Fighting: `duel.rules.ts` (pace, hull, pumps), `fleet.rules.ts` (reload).
- Sea: `acts/gun.rules.ts` (reload), `chart/chart.ts` and `chart/source.ts` (reach), `fishing.rules.ts` (hold),
  `start.ts` (turn).
- Voyage: `empire/voyage/sailing.ts` (`Boat.turn`, one multiply).
- Home: `empire/lights/home/rules.ts` (route × hold).
- Interface: `ui/lights/dock.ts` and `dock.css` (notes and wrap), `gear-icons.ts`.
- Ships: `ships/dress.ts`.

**Not done, and judgement calls:**
- Turning applies to her ship at the helm. Her fleet's ships follow their ways at their kind's pace, which copper,
  topsails and plating do change; the rudder does not change how they turn.
- "Finds" do not show on the chart at all (Sea 26 left them off), so the spyglass widens foes, towns and lights.
- Pumps mend only at sea. Ashore her ships already mend a hit every 12 s.
- Changes to her hold's trade rate show in her gold a second, not as a coin (quiet income).

**Asks:**
1. Director, for Derek: are the prices and numbers in the table right? Is the Shop's longer list of 16 fine?
2. Interface: the Shop could group items (Sailing, Guns, Gear) now that it holds 16.
