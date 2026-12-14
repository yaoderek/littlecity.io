# 06 the nation slot, and the Red Sails noticing you            (core, rules then screen; by eye)
Model: Opus   Branch: studio/neighbours/06-the-nation-slot   From: lights/main with Neighbours 02 merged
Starts: after 02. May run beside 03, 04 or 05 (nations are their own folders). Browser: yes. About 140
turns: stop at 160 whatever is left, with the Result written.

## What the player gets
Before any fight, a friendly town warns of red sails and a red smudge sits on the map. When the Red Sails
notice you, a line is told, her horn sounds, her sails shake out, one longship stands on your horizon until
her first raid, and her fort and her sails are marked on the map.

## Done when
- **The slot**, `src/life/lights/nations/<name>/`, by HOW-TO-WORK's five files, `README.md` (at most 40
  lines) and `_template/`. One entry says: her home (a plan of parts from `src/parts/lights/nations.ts`'s
  pieces, and where the world sets it), what she sends (Fighting's raid and fleet kinds by name, never new
  fighting), what makes her notice (a fact: your light or boat within a distance of her coast, or a
  chapter), her notice line, her colours, how she falls (Fighting's) or is paid (tribute terms, or none).
- **The Red Sails moved in** as `nations/red-sails/` with today's numbers and look; `ready=redsails` and
  `ready=noticed` open as before. No tribute: she falls by war (lighthouse 6, Fighting's).
- **Heard of first.** While she is placed and unnoticed, a friendly or neutral town's hail adds her warning
  (02's key), and the map gets a soft red smudge on her side of the mist.
- **Noticed, seen.** A line told once in large type ("The Red Sails have seen your light"), her horn, her
  sails shaken out (today), and one longship sailing out to lie on the edge of your light, seen from your
  shore, until her first raid comes. `nations.marks()` gives her fort and sails, and the map shows them.
- **Her home fixed.** No knoll at her fort's gate on seed 7. Check by eye whether her buildings and piers
  stop walkers; if not, make them, or name it under Asks for Fighting.
- Pictures in `.context/neighbours-06/`: `smudge.png` (the map before), `noticed.png` (the line and her
  sails), `horizon.png` (her longship from your shore), `marked.png` (the map after).
- Tests: the notice fact, the marks, the warning key, an old save with `noticed` loads as it left.

## Yours to touch
`src/life/lights/nations/**`, `src/parts/lights/nations.ts`, the nation parts of `src/empire/lights/neighbours/` (`setNations`, `notice`), the map's
marks drawing, `src/app/ready/nations.ts`.

## Read
`docs/studio/areas/neighbours.md` (top), `docs/studio/areas/fighting.md` (top), `src/life/lights/nations/start.ts`.

## Not in this order
Any fight, raid or squad (Fighting). The Iron Fleet and the Grey Court (08).

## Result (the builder fills this in, then stops)
