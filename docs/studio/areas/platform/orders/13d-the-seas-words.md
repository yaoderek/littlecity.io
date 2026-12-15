# 13d The sea's words: names said once, guarded lights in the logbook, every act saying itself      (content, Derek's note)
Model: Opus   Branch: studio/platform/13d-the-seas-words   From: lights/main with Platform 13, Fighting 12 and
Lighthouses 08b merged
Starts: after those three merge (this order edits `fighting/duel/`, `fighting/fleet/` and `lighthouses/red-fort/`,
which 12 and 08b own while they run). Browser: yes, port 5362 (may run beside 13b on 5360 and 13c on 5361: it
adds no `outline()` and touches no town file). About 110 turns: stop at 130.

Rows are the survey's: `docs/studio/areas/platform/survey-every-word-in-the-world.md`, part B, "At sea" and "Said
through `show.say`".

## Direction (Derek, 2026-12-14, his words)
"its pissing me off that its nonobvious what is actually interactable and whats not why even show text if i cant
click or interact it"

## The design (the director's, decided)
After 13, every `sayAtSea` already lands on the passing line at the bottom, not over the sea. This order gives
each line its right fate: said once where it is a name or a state, every time where it is news, a logbook row where
it names a to-do, gone where it says nothing the eye does not see. Each owner keeps its own "said" flag in its own
rules state, as the fleet does (`fighting/fleet/fleet.show.ts:269`, `f.said`); no new save field unless an owner
has none, and then a field with a default so old saves load as "not said".

1. **Names, said once on first sight** (each owner's flag):
   - row 12 `sloop-name` "The wreckers' sloop" (`fighting/foes/sloop/sloop.show.ts:282`) and row 13 `longship-name`
     (`fighting/foes/longship/longship.show.ts:133`): once a save each, when first in sight. Their `name: true` goes.
   - row 29 `nation-noticed` "The Red Sails have seen your light" (`nations/red-sails/red-sails.show.ts:41`): once a save.
   - row 30 `town-name` (`towns/hail.ts:382`): no separate name line; the first hail line is said as
     "{town}: {line}" (new frame key `towns.said-by`), and the act word ("Hail {town}") already names it.
   - row 9 `sea-name` (`sea/start.ts:1175`): deleted (13c's "Found: {name}" says it in both views).
2. **News, said each time:** rows 14 grapnels, 16 boarded, 17 strikes, 18 not enough blocks, 20 not enough gold,
   22 the squads' news, 23 the gift, 31 the town's lines (one at a time through the `sayOverPier` queue, which
   keeps its order), 32 "{town} is yours", 33 driftwood. Nothing to change but checking each reads well at the
   bottom in nine languages (cut any that only made sense pointing at a place: "Here!" and the like).
3. **States, said once and kept in the logbook** through 13's `addTodos` (`src/life/lights/todo.ts`), each row
   gone when its state ends, each with `at` the place so the row's tap points the guide there:
   - row 24 the Red Fort held (`lighthouses/red-fort/red-fort.show.ts:80`): said once when first in sight (no more
     life 1e9); row "Sink the Red Sails' longships, then storm their gate" (key `red-fort.todo-held`), the fort's picture.
   - row 25 its harbour open (`red-fort.show.ts:89`): said once; row "Land your squads at the Red Fort" (key
     `red-fort.todo-open`) replacing the held row. The beach's "E Land the squads" act word stays the doing.
   - row 26 the Fallen Tower (`lighthouses/fallen-tower/fallen-tower.show.ts:242`): said at each carry; row "Carry
     blocks up the Fallen Tower: {n} of {of}" (key `fallen-tower.todo`) while unfinished and once begun.
   - row 27 Wreckers' Rock guarded (`lighthouses/wreckers-rock/wreckers-rock.show.ts:478`): said once in sight;
     row "Beat the wreckers' sloop at Wreckers' Rock" (key `wreckers-rock.todo`).
   - row 28 the Sealed Light (`lighthouses/sealed-light/sealed-light.show.ts:311`): said once in sight; row "Break
     the Sealed Light's cap: the Big One, {gold} gold" (key `sealed-light.todo`).
   - row 15 crippled (`fighting/duel/duel.show.ts:483`): said once a crippling; row "Mend her at her pier" (key
     `duel.todo-mend`) while crippled; the pier's "Mend her · N blocks" tag (row 35) is the doing.
   - row 21 the fleet follows (`fleet.show.ts:276`): once a save as today; no row.
4. **No pill over a target that cannot be acted on.** Walk every act's `targets()` in `src/life/lights/sea/acts/`
   and every `*.act.ts` under `lighthouses/` and `fighting/`: a target that is drawn but whose `can()` is false
   for a reason the player cannot fix from where she is (a guarded light's relight, say) is not offered; the
   reason is the logbook row of line 3. A target she can fix (not enough gold) stays offered with the dimmed key cap
   (13's lacking rule).
5. **The prize and the fort's beach** (Fighting 12's and 08b's act words): check each says the act ("Take her",
   "Land the squads") with the E key cap and gets the lacking rule; change only words that do not say an act.

## Done when
1. In `seafight` (or `gun-chase`), `red-fort`, `red-fort-landing`, `fallen-tower`, `wreckers-rock`, `sealed-light`,
   `noticed` and `harbour` (a town's hail): each line is said at the bottom with the fate above; sail away and back,
   and a once line is not said again; reload the save, and a once-a-save line is not said again.
2. The logbook in `red-fort` shows the held row, then the open row after the longships sink, then neither after the
   fort falls; `fallen-tower`'s row counts up; `sealed-light-won` has no sealed row.
3. A browser check at the helm in each scene of 1: no element with words over the sea has `pointer-events: none`.
4. Pictures in `.context/platform-13d/`, at 1440×900: `fort-held.png` (the passing line and no tag over the fort),
   `logbook-fort.png`, `tower-count.png`, `hail-said.png`.
5. Every new and changed line in nine languages through `defineLines`, in the same commit; removed keys removed in
   all nine; old saves (a save from lights/main before this order) load with every flag "not said".
6. Targeted tests: `fighting/foes`, `fighting/duel`, `fighting/fleet`, `lighthouses/` (the four folders),
   `nations/red-sails`, `towns/`, `sea/acts`, the lines test; every-scene by seed for the scenes in 1; typecheck;
   eslint on your files; the Free line `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` unchanged.

## Yours to touch
The `*.show.ts`, `*.lines.ts` and `*.rules.ts` (for a said flag) in `src/life/lights/fighting/foes/`,
`fighting/duel/`, `fighting/fleet/`, `lighthouses/red-fort/`, `lighthouses/fallen-tower/`,
`lighthouses/wreckers-rock/`, `lighthouses/sealed-light/`, `lighthouses/price.show.ts`, `nations/red-sails/`,
`towns/hail.ts`, `towns/join.ts`, `sea/met/driftwood/`, `sea/start.ts` (the `sea-name` deletion), the acts' `can()`
and `targets()` for line 4. Not `battle/`, `src/render/`, the town's files (13c's), `main.ts`.

## Asks

## Result   (the builder fills this in, then stops)
