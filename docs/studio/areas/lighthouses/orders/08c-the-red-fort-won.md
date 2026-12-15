# 08c The Red Fort won: every squad lands, the gate falls, five runs      (core)
Model: Opus   Branch: studio/lighthouses/08c-the-red-fort-won   From: lights/main with 08b merged
Starts: now. Browser: yes, one, port 5363. Platform 13b (the warm outline) runs beside on 5360 and owns
`src/render/`, `src/life/lights/taps.ts`, `sea/acts/`'s target type, `sea/start.ts` (`helmClick`, the helm's
update, the said-line sink) and `src/ui/lights/index.ts`. About 110 turns: stop at 130.

## Why
08b (read its Result and Asks, `08b-the-red-fort-played-through.md`) gave her the galleon's helm, the longships
apart, the garrison drawn and the scenes by day. It ran out of turns before anyone won the fort: in two runs all five
longships were sunk with no ship lost, but E landed only the squad on the ship nearest her, the second cog never came
near, and one squad of spears could not take twenty men. Derek's campaign: "a chain of differently guarded
lighthouses, simple fleet command". The Red Fort is the first one guarded by a fleet and a gate, and it must be
winnable by playing it the plain way.

## The design (the director's, decided)
- **E lands every squad.** At the landing ring, E lands the squads on every ship of hers within 40 of the beach
  ring, not only hers. Ships of hers further off that carry squads close on the beach by themselves (the fleet's
  follow already moves them; when she lies to at the ring, they come up to her and lie off the beach, never on each
  other: the 06c hull measure). Each squad that lands is said once as a passing line ("Two squads ashore"), nine
  languages.
- **The storm can be won by the plain play.** With the `red-fort` scene's two squads, the plain play (sail in, sink
  the five with the fleet, E at the ring, wait) wins the gate in two to four minutes, and loses a few men doing it.
  If two spear squads cannot take twenty men, change the garrison, not the squads' rules: the garrison is the
  fort's (`red-fort/`), so make it fewer (twelve is a fine number) or weaker, and say what you chose and why under
  Result. Do not retune the fleet or the squads' fighting rules.
- **Picking a ship at her pier.** Each ship of hers lying at a pier of hers with its helm free carries a tag
  `actTag({ how: 'click', words: 'Take the helm' … })` (the same words and key as the wheel's, `sea.take-helm`), and
  clicking it takes that ship's helm (08b's `takeHelm` with that craft). Only while she is not at a helm. One tag
  per ship, apart (the 16i rule: each tag over its own thing, clear of hulls).
- **Seeds 1, 12, 23.** 08b says the `fleet` base has no yard ships on those seeds, so the red-fort scenes there are
  only the look. Give the red-fort scenes her galleon and three cogs on every seed (build them in the scene's setup,
  as seed 7's are), so all four seeds play.
- **Her light at the fort.** In 08b's `approach.png` the fort's water still looks like mist (red-brown) while the
  water nearer home is blue. With lights 1 to 5 lit, is the fort inside her light? Measure it. If it is not, say so
  with the numbers under Asks; do not change the light rule. If it is, and the water is still drawn as mist, say what
  draws it.
- **The fort's word at the top-left edge** (08b's `gate.png`: "Storm the gate: 20 men" pinned to the screen corner):
  words nobody can act on are never pinned to a thing (Derek, 2026-12-14: "why even show text if i cant click or
  interact it"). The fort's state is said as a passing line, as 08b made it. If anything of the fort's still makes a
  bubble over the beacon or pins one to the edge, it goes.

## Done when
Seen in the built game at 1440 × 900, every picture opened, in `.context/lighthouses-08c/`. A commit after each line.
1. Every squad lands, the ships close on the beach, with a test (two cogs with squads, one far: after E and a wait,
   both squads ashore, no two hulls overlapping).
2. The gate winnable: five runs by script from `ready=red-fort` on seed 7 (08b's driver is gone with
   its worktree; write yours in `src/life/lights/lighthouses/red-fort/testing/play.mjs` and commit it), the way Derek plays (W/A/D, mouse turns,
   click fires, E lands). Say for each: won or not, the time, ships lost, men lost. At least four of five won.
3. The pier tags, with a test; the four seeds' scenes with her ships.
4. Pictures: `fight.png` (the longships out, rings, smoke, her fleet firing), `gate.png` (the squads at the gate,
   red men falling, the gate in view), `won.png` (number 6 lit, her ships at the fort's jetty), `pier.png` (two ships
   at her pier, each with its "Take the helm" tag).
5. Lines in nine languages for anything new said; targeted tests (`lighthouses/red-fort`, `fighting/fleet`,
   `fighting/squads`, `src/empire/jobs/helm`), eslint on your files, every-scene by seed (7, 1, 12, 23) for the
   red-fort scenes, `fleet-fort` and `squads-fort`, the Free line `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` unchanged.

## Yours to touch
`src/life/lights/lighthouses/red-fort/`, `fighting/squads/` (the landing: who lands and from where; not the fighting
rules), `fighting/fleet/` (the ships closing on the beach when she lies to; not the firing rules or sizing),
`src/empire/jobs/helm.ts` and its test, the scenes' setup. Not `sea/start.ts` (13b's), not `fighting/duel/`, not the
turnback rule.

## Asks

## Result   (the builder fills this in, then stops)
