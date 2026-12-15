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

- Outside my list, touched because the design needed them (please look): `src/life/lights/sea/start.ts` (the helm's
  target gives `craft` from the duel's `next()` when her first boat is lost; a guard in `takeHelm`);
  `src/life/lights/sea/boat.system.ts` (a yard ship at the helm: the first boat's meshes are hidden, her pose kept);
  `src/life/lights/fighting/fleet/fleet.show.ts` (the ship at the helm gets her pose from the voyage, so Ships draws
  the galleon where she is: before this, a galleon's or cog's helm was drawn as the first boat).
- Coordinator item 1 (lack lines through `passLine`): `src/empire/jobs/helm.ts` says nothing itself; every lack in
  `sea/start.ts` and `sea/acts/` already goes through `sayLack` -> `passLine('sea-told')`. The toast must come from
  the sink in `sea/start.ts` line ~707 (`steerNow || frame.active` false at that moment sends it to `host.tell`).
  Not fixed: Platform's sink.
- Picking a craft at a pier has no UI: the helm takes the craft last at the helm (or the duel's next ship).
- Seeds 1, 12 and 23 have no yard ships in the `fleet` base scene, so the red-fort scenes fall back to the look
  unchanged there; the hulls test covers those seeds at rule level.
- The play-through: E lands only the squads on ships near her; the second cog never came near enough, and one squad
  of spears does not take 20 men in 2 minutes. Needs a fighting look (squads from every cog within reach of the
  beach, or the cogs closing on her when she lies to).
- The fort's passing line at the top-left edge when the beacon is off screen (gate.png): the said-line placing is
  Platform's.

## Result   (the builder fills this in, then stops)

Done:
1. The helm takes the ship she picks, or the duel's next ship; a won fort's jetty is a pier of hers. The longships
   lie apart off the jetty's planks (seeds 7, 1, 12, 23: least gap at rest 2.36 to 2.53, woken 1.41 to 1.51).
   Commits af741810, 1ef72b5a.
2. The garrison: 20 red-coated men in two ranks at the gate (pikes levelled as a squad comes within 9), falling as
   the squads beat them. The fort's words say what is left ("Sink their longships: N left", then "Storm the gate:
   N men", nine languages). Since Platform 13 these are a passing line, said again as she takes the helm.
3. `red-fort`, `red-fort-landing`, `red-fort-won` and `squads-fort` open by day with lights 1 to 5 lit
   (`litBefore`). `red-fort`: at her galleon's helm 30 off the jetty, three cogs astern, two spear squads aboard.
   The landing scene is at the galleon's helm too. The galleon at the helm is now drawn as the galleon. No "too
   rough" or "taking water" showed in any run. Commit 0ef5a1f7, merged with lights/main (Platform 13).
5. Targeted tests (red-fort, fleet, squads scenes, helm, tag): 56 passed. Typecheck and eslint clean. The Free
   digest is unchanged (78d81893...).

Not done (out of turns):
- Five play-through runs. Two full runs were played (seed 7, 200 s each, driver
  `.context/lighthouses-08b/play.mjs`):
  - Run A: all five longships sunk at 71 s, no ships lost, one squad landed at 96 s, fort not won by 200 s.
  - Run B: all five sunk at 42 s, no ships lost, one squad landed at 63 s, fort not won by 200 s (the second
    squad's cog never came near).
  - An earlier short run that sailed into the middle of them lost the galleon at about 35 s.
- The every-scene check on seeds 7/1/12/23.
- The `won` and `fight` pictures. Saved and opened: `approach.png` and `gate.png` (both by day).

## After the merge (director, 2026-12-14)
Merged as `f8ccb3c8`, with one lint fix (`pierNear`'s comma assignment). Free line unchanged, typecheck clean,
targeted tests pass. Seen: `approach.png` at the galleon's helm by day, the longships apart at the jetty. Not won in
either run: E landed only the nearest squad. The storm made winnable, the pier tags, seeds 1, 12 and 23, the five runs
and the `fight`/`won` pictures are order 08c. The toast at the helm is Platform's sink in `sea/start.ts`, given to
13b. The files touched outside the list (`boat.system.ts`, `fleet.show.ts`, `sea/start.ts`) were looked at and kept.
