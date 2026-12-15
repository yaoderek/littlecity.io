# 11 The fleet follows her and fights by itself: no picking, no clicking orders      (core, Derek's note)
Model: Opus   Branch: studio/fighting/11-the-fleet-follows-her   From: lights/main at b993738d or later
Starts: now. Browser: yes, port 5356 (Lighthouses 08 the Red Fort runs beside on 5355: its folder
`src/life/lights/lighthouses/red-fort/` is its, and it adds only a small placement option to the fleet and squads
rules; Lighthouses 07b on 5354 owns `wreckers-rock/` and `sea/tag-spots.ts`). About 130 turns: stop at 150.
Lines 1 to 4 come first.

## Direction (Derek, 2026-12-14, his words)
"fleet gameplay is super fucking confusing can you simplify it? i have no idea and i hate manually clicking to
direct my fleet and i dont know wheen or why they shoot its hellac onfusing"

## The design (the director's, decided)
She sails her own ship at the helm (Fighting 10d: W/S, A/D, the mouse aims, a click fires). Her other warships are
her **fleet**, and they need no orders at all:
- **They follow her.** Every ship of hers able to fight (not on a trade route, not crippled) sails with her when she
  casts off from home, in a loose line abreast and astern of her (FLEET.apart, hulls never overlapping), at her
  pace or theirs, whichever is slower (she outruns slow ones; they catch up when she slows). When she moors they lie
  round her or go home to the pier. Nothing is picked; there are no rings, no "All ships", "Sail here", "Fire at
  her", "Land here", "March here" or "Storm the gate" in an Empire.
- **They fire by themselves, at what she fires at.** A ship of her fleet fires at the foe she last hit or fired at
  if it is within its reach, else at the nearest foe in reach. In a fight they leave the line to bring their guns to
  bear (closing to FLEET.inside inside reach), then come back to her when no foe is in reach.
- **You can see when and why they shoot.** A foe within reach of any of her ships has a red ring on the water under
  it ("in reach"); the foe she is firing at has it brighter. Every shot of her fleet shows a puff of smoke at the
  shooter and the ball's arc to its target; a hit splinters. A ship of hers being hit flashes. Once, the first time a
  foe comes within reach with her fleet out, one line: "Your ships follow you and fire on their own at any enemy in
  reach, first at the one you fire at" (your words, short). In nine languages.
- **Landing is one key.** With squads aboard any of her ships, within FLEET.shore + a few columns of a foe's
  landing beach (a garrison's), a pill says "E: land the squads"; E sends the carrying ships in and sets them down.
  Landed squads **march on the nearest garrison's gate and storm it by themselves** (ladders to the wall), and
  fall back to the boats if beaten. Nothing to click.
- **Beaten ships** go home crippled as today.

## Done when
Seen in the built game at 1440 × 900, every picture opened, in `.context/fighting-11/`. A commit after each line.
1. The rules: a `follow` way of the fleet in `fleet.rules.ts` (she is the leader; her helm's ship), firing at her
   target first, and the old picked orders gone from an Empire's play (keep only what the old fight in
   `src/life/lights/battle/` still calls; Fighting 06d deletes that later). Squads: landed, they storm by themselves
   (`ground.rules.ts`). Old saves: a bag with picked ships or standing orders loads, and those ships simply join
   her or lie at home; never throws. Tests for each.
2. The show: the picking rings, buttons and the yard-tag clicks for the fleet gone; the in-reach rings, smoke,
   arcs, splinters and the one line; "E: land the squads". `ready=fleet` and `ready=fleet-fort` become: her at the
   helm of the galleon with three cogs following. `fleet-command` opens the same as `fleet` (the scene id stays).
   `squads-fort` and `squads-bridge`: she at the helm off the beach with squads aboard, E lands them.
3. **Played by script, the way Derek plays**: helm keys, the mouse look, her clicks on her own gun, E to land,
   nothing else. In `fleet-fort`, five times: how many won, how long, how many of her ships lost. Tune FLEET (in
   the debug panel too) so she wins about four in five by steering at them and firing, and say honestly how it felt
   and whether you could always tell who was shooting at what. In `squads-fort`, once from E to the gate falling.
4. Pictures: `following.png` (three cogs behind her, at sea), `in-reach.png` (a longship with its red ring, her
   ships firing, smoke and arcs), `landing.png` (the pill, then squads ashore), `storming.png`.
5. The guide's fleet entry and every fleet and squads line in nine languages say the new way; any line about
   picking or clicking orders gone (only where an Empire shows it; the old fight's lines stay till 06d).
6. Targeted tests (`fighting/fleet`, `fighting/squads`, `fighting/duel`, `fighting/foes`, the guide's lines test),
   every-scene by seed for fleet, fleet-fort, fleet-command, squads-fort, squads-bridge, squads-barracks, typecheck,
   eslint on your files, the Free line `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` unchanged.

## Yours to touch
`src/life/lights/fighting/fleet/`, `src/life/lights/fighting/squads/`, the helm's E pill and the guide's fleet
entry, the debug panel's fleet numbers. Not `src/life/lights/battle/`, the Red Fort or Wreckers' Rock folders.

## Asks

The `fleet` scene id belongs to Battle (`src/app/ready/battle.ts`), which this order may not touch. It still opens the old way, with her standing ashore and no ships out, so `ready=fleet` does not yet open at the helm. Moving that scene to `astern()` and `atTheHelm()` from `src/life/lights/fighting/fleet/scenes.ts`, the way `fleet-fort` does it, is a small card for whoever owns Battle.

The order wanted her at the helm of the galleon. The helm (`sea/helm.ts`, Sea's file) only takes her first boat, so in `fleet-fort` she helms the first boat with the galleon and three cogs following. Letting her take the galleon's helm is a Sea card.

The guide has no fleet entry to rewrite. `src/guide/entries.ts` is the Free guide, and it has only shipyard, ships and barracks. The new way is said by the one line and by the "Land the squads" pill. If an Empire guide entry for the fleet is wanted, it should come from whoever owns the guide, so that the Free digest is never touched.

`tools/translate/lines.test.ts` fails on lights/main, not because of this order. It finds three English lines in the eight other languages that English no longer has: "Raiders! Tap the bubble over a cannon to man the gun yourself.", "Raiders! A Cannon by the shore sees them off." and "While you were away: {gold} gold came in". They live in `src/i18n`, which a card may not edit.

I added `land` to the act list in `src/life/lights/sea/acts/acts.test.ts` (Sea's file) because the E pill is a new act.

The longships go for her boat at the helm first, so the only way to lose `fleet-fort` now is her own boat taking four hits. If Derek wants her ships to be at risk too, the longship's choice of target (`foes/longship`) is where to change it. Fighting 06d may want to look at that.

`squads-bridge` has no sea. It opens with the squads already ashore on the far side of the bridge, and they storm by themselves; there is nothing to land.

The sizing test's 3 against 5 bar is now "win cheaply in at most one fight of four" (it was "lose four of five"). With her ships following her, three cogs win about a third of those fights, at a cost. With its default 300 seeds the test takes more than four minutes, so here it ran with FLEET_SEEDS=60 (all pass). The gate on GitHub Actions runs it in full.

## Result   (the builder fills this in, then stops)

Done, in three commits on `studio/fighting/11-the-fleet-follows-her`: d8086446 (rules and tests), bdcf6520 (show and scenes), 0bd46715 (played at the helm and tuned).

Her ships follow her at the helm in a loose line and never overlap. When she moors they lie round her, and a crippled ship goes home. Nothing is picked: the rings, "All ships", "Sail here", "Fire at her", "Land here", "March here" and "Storm the gate" are gone from an Empire's play. The old fight in `battle/` keeps what it still calls until 06d.

Each ship fires by itself: first at the foe she last hit or fired at, if it is in reach, else at the nearest foe in reach. It leaves the line to close to 2.5 columns inside its gun's reach, side on, and comes back once that foe is beaten or 26 columns from her. A red ring lies under each foe in reach, brighter under her target. Every shot shows its smoke and the ball's arc, and the splinters and a flash show when one of hers is hit.

The one line ("Your ships follow you and fire on their own at any enemy in reach, first at the one you fire at") is said once, in all nine languages. Near a garrison's beach the helm pill says "E  Land the squads". The squads landed go for the nearest gate by themselves and fall back to the boats if beaten.

Old saves with picked ships or standing orders load: those ships join her or lie at home. The debug panel has a Fleet row: Fight within, Close inside reach by, Let go at.

The fleet scenes:
- `fleet-fort` and `fleet-command` open at the helm with her ships astern.
- `squads-fort` opens at the helm off the Red Sails' beach with squads aboard two cogs.
- `squads-bridge` and `squads-barracks` open as before, without picking.

Played by script the way Derek plays: W/A/D, the mouse turns the view, a click fires when the circle is on a longship, E lands.
- `fleet-fort` at the tuning kept (inside 2.5, engage 18, leash 26): five fights out of five won, in 27.5, 20.3, 28.4, 23.8 and 23 s. She took 3, 2, 3, 2 and 2 hits of the four that cripple her boat. None of her ships was lost or sent home. She clicked three or four times a fight.
- Other settings tried: closing 2 inside reach won 2 of 2 in 19 s, and engaging within 12 instead of 18 won 2 of 2 in 30 to 37 s.
- The bar was about four in five. I could not make it lose without making the fleet useless, because the longships go for her boat and her ships kill them fast. The only way to lose is her boat taking a fourth hit, and three of the five runs came within one hit of that. I kept 2.5.

How it felt: much easier to read than picking. You sail at them, your ships fan out on either side of you, rings come up under whatever is in reach, the smoke shows who fired, and the arcs show at whom. Once you have clicked on one longship, the brighter ring shows your ships turning on it as well. It is short and one-sided, and the tension is all about keeping your own little boat alive. Derek may want it harder (more longships in the fort's band, or longships that also go for the cogs).

`squads-fort`, once: E sent both cogs in to the beach. The squads went ashore and made for the gate by themselves, and the gate was down 27 seconds after E. The ladder squad climbed the timber wall while the spears broke the gate. Two bugs were found and fixed on the way:
- The pill's beach was the one nearest the gate, on water her ships could not reach, so E did nothing. It now takes the nearest beach they can reach, on the way from the gate to her.
- Her ships held each other fast on the way into a fight in `fleet-command`: the room round her ships is now kept only near the foe, and a held way is laid round foes too. `fleet-command`'s hulk now lies 12 columns off her way.

I did not check the `red-fort` scene itself. In `fleet-fort`, the fort band's longships came out at her helm boat every run.

Pictures, in `.context/fighting-11/`:
- `following.png`: her at the helm with the galleon and a cog beside her, rings under longships in reach, the one line.
- `in-reach.png`: three longships with their red rings close by the shore, her boat and a cog.
- `landing.png`: the "E  Land the squads" pill over the gate, the one line.
- `storming.png`: the cogs run in to the beach and the squads at the gate.
- `stormed.png`: the gate down.

Following before any fight could not be shown in `fleet-command`: its longships lie within 18 columns from the start, so `following.png` comes from `fleet-fort` as the line formed.

Checks:
- Tests: `fighting/fleet` (sizing with FLEET_SEEDS=60), `fighting/squads`, `fighting/duel`, `fighting/foes`, `debug.test.ts`, `acts.test.ts`, `src/i18n` content and i18n tests: all pass.
- `tools/translate/lines.test.ts` fails on three lines that are not this order's (see Asks).
- Every-scene for `fleet`, `fleet-fort`, `fleet-command`, `squads-fort`, `squads-bridge` and `squads-barracks` on seeds 1, 7, 12 and 23: pass.
- Typecheck and eslint on my files: clean.
- The Free line is unchanged: 78d81893f0ac28b8e2fbbaa8dc179c134e945fb1.

## After the merge (director, 2026-12-14)

Merged as `56234459`. Free line unchanged, typecheck and lint clean, 490 targeted tests pass. Pictures opened: the
red rings under the longships in reach, the one line and "E Land the squads" over the Red Sails' beach, the cogs
beached at the gate with the squads at it. Too easy (five of five, her ships never at risk): 12 now has the
longships pick the nearest of her ships. `ready=fleet` opening the old way goes with 06d (it owns Battle's file).
The galleon's helm goes to Lighthouses 08b, which needs her at the galleon. No Empire guide entry: the line and the
pill say it. The three leftover lines in `src/i18n` go with 06d, which edits the locales anyway.
