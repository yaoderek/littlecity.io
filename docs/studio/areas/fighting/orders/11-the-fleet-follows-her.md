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

## Result   (the builder fills this in, then stops)
