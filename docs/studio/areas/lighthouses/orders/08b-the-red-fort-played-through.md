# 08b The Red Fort played through: her galleon, her fleet, the gate      (core)
Model: Opus   Branch: studio/lighthouses/08b-the-red-fort-played-through   From: lights/main after Fighting 12 and
06d are merged
Starts: now (Fighting 12 and 06d are merged). Browser: yes, one, port 5363. Platform 13 (the clickable tag) runs
beside on 5359 and owns `src/ui/lights/tag.ts`, the said-line, `sea/start.ts`'s `bubble`/`setWord` and
`towns/start.ts`; leave tag words alone except the fort's own (below). About 110 turns: stop at 130.

## Why
Number 6, the Red Sails' fort, is built (08) and the fleet now follows her and fights by itself (11), but nobody
has played the fort through as Derek will. Seen at 08's merge: she comes in the first boat and is told at once she
is taking water; the five longships are drawn into each other at the jetty; the twenty men at the gate are not
drawn; once the fort is hers her ships cannot moor at its jetty. Derek's campaign: "a chain of differently guarded
lighthouses, simple fleet command"; this is the first one guarded by a fleet and a gate.

## The design (the director's, decided)
- **She comes at the helm of her galleon.** She may take the helm of any ship of hers lying at home, the galleon
  included (`src/empire/jobs/helm.ts`; if Fighting 12 already lets her take another ship's helm, build on that).
  The galleon is her biggest ship and leads; her cogs follow her as 11 made them.
- **No "taking water" on the way.** `ready=red-fort` opens as a player would arrive at chapter 6: lights 1 to 5 lit,
  so the fort's water is inside her light; she at the galleon's helm about 30 columns off the fort, three cogs
  astern with two squads aboard, by day. If a real player at chapter 6 can still reach the fort only through water
  past her light, say so under Asks with the numbers; do not change the turnback rule.
- **The longships lie apart.** The five berth along the jetty with clear water between hulls at drawn size (the
  06c measure: hull outlines never overlap, at rest or when they wake). Test it on seeds 7, 1, 12, 23.
- **The garrison is drawn.** The twenty men stand at the gate as figures (the squads' `Trooper`, moved by 06d to
  `fighting/squads/figure.ts`), red-coated, in two ranks. They fall as the squads beat them; the count on the
  gate's tag goes down with them.
- **Once hers, her ships moor at the fort's jetty.** The jetty becomes a pier of hers: her ships lie there when she
  moors at it, and her helm may set out from it.
- **Taking another ship's helm** (Fighting 12's Ask): the helm job always calls `v.takeHelm(true)`, the first boat.
  It takes the ship she picks at her pier instead, and when her first boat is lost it takes the ship
  `next()` (`fighting/duel`) names. This is the same change as the galleon's helm; do both.
- **The fort's tag** (06d's Ask): "sink their longships, then storm the gate" still shows once the longships are sunk.
  It says what is left: the longships while any float, then the gate with the men left ("Storm the gate: 12 men"),
  in nine languages (`red-fort.show.ts`).
- **No "taking water" or "too rough" in any Red Fort scene**: `red-fort`, `red-fort-landing`, `red-fort-won` and
  `squads-fort` (06d saw "The water is too rough beyond your light. Turn back." there) all start with lights 1 to 5
  lit. The scenes open by day (`fighting/day.ts` `inTheDay`, as fleet-fort does).
- **Played through by script, the way Derek plays** (W/A/D, the mouse turns the view, a click fires when the circle
  is on a longship, E lands): from `ready=red-fort` sail in, the longships wake and come out, her fleet and she sink
  them, E lands the squads, they storm, the gate falls, number 6 relights free and the raids end. Five runs: say the
  wins, the time and the ships lost. Do not retune the fleet (12 did that); if it is wildly off here, say so.

## Done when
Seen in the built game at 1440 × 900, every picture opened, in `.context/lighthouses-08b/`. A commit after each line.
1. The galleon's helm and the jetty as a pier of hers, with tests; the longships apart, with the seeds test.
2. The garrison drawn and falling.
3. `ready=red-fort` as above; `red-fort-landing` and `red-fort-won` updated to match (galleon, fleet, lights lit).
4. The play-through, five runs. Pictures: `approach.png` (at the galleon's helm, the fort ahead, the longships apart
   at the jetty), `fight.png` (the longships out, rings, smoke), `gate.png` (the squads at the gate, men falling),
   `won.png` (number 6 lit, her ships at the fort's jetty).
5. Lines in nine languages for anything new said; targeted tests (`lighthouses/red-fort`, `fighting/fleet`,
   `fighting/squads`, `empire/jobs/helm`), eslint on your files, every-scene by seed (7, 1, 12, 23) for the red-fort
   scenes, fleet-fort and squads-fort, the Free line `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` unchanged.

## Yours to touch
`src/life/lights/lighthouses/red-fort/`, `fighting/squads/squads-fort.scene.ts` (its start only), `longship.rules.ts` (berths only), `src/empire/jobs/helm.ts` and its test,
the squads' figure drawing for the garrison, where the fleet moors (pier list only). Not the fleet's firing rules,
not `fighting/duel/`, not the turnback rule.

## Asks

## Result   (the builder fills this in, then stops)
