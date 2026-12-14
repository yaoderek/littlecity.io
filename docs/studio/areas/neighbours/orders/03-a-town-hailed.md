# 03 a town hailed with E            (core, life and screen; by eye)
Model: Opus   Branch: studio/neighbours/03-a-town-hailed   From: lights/main with Neighbours 02 merged
Starts: after 02. May run beside 06 (other folders). Browser: yes, one short run at a time. About 130
turns: stop at 150 whatever is left, with the Result written.

## What the player gets
Sailing up to Haverstock, her pier wears the word "Hail Haverstock"; E rings a bell, her name stands over
the town and she says, over her pier, what she makes and what she wants. Her want goes in the logbook, and
the boat can take a load on at home and give it to her at her pier, where her people carry it up.

## Done when
- **Three acts on Sea's acts slot** (`src/life/lights/sea/acts/`, one file each, `salvage.act.ts` as the
  model): `hail.act.ts` (target her berth, word "Hail <name>", E calls 02's `hail`); `take-on.act.ts` at
  Home's pier ("Take on 10 apples", the good her nearest unmet want asks, offered only with `stock` of it);
  `give.act.ts` at her pier ("Give Haverstock her apples", with it aboard). The net's "Cast the net" is not
  offered while a town's act is.
- **The meeting, seen.** On a first hail: a bell, her name in large type over the town for a few seconds
  (as a lighthouse found is named), her banner run up its pole. Her words (02's `hailWords`) are said over
  her pier through `show.say`, one line at a time, never in a card; hailed again she says her want again.
- **Carried, seen.** Taking on: two of your people carry crates down your pier into the boat; the crates
  ride on deck. Giving: her people carry them up her pier, and the want's thing is set there and stays.
- **The logbook** (Home 09's `storyOf` stops, `boatStops` as the model), one stop for the nearest town in
  sight: "Hail Haverstock" while unmet; "Carry Haverstock her apples" while a want is open; "Ask Haverstock
  to join: 800 gold" once friendly (its act is 05's). Each with her picture.
- **The town, from the sea**: the container crane is gone from survivor towns; unmet towns show their smoke
  on the map.
- **Prepared scene** `ready=hail`: chapter 4, at the helm ten squares off Haverstock's pier, unmet, Home
  holding three loads of apples. Pictures in `.context/neighbours-03/`: `hail-word.png` (the word over her
  pier), `hail-said.png` (her want said in the world), `give.png` (crates on her pier), `logbook.png`.
- Tests for the acts' targets and words; nine languages for every line.

## Yours to touch
`src/life/lights/sea/acts/{hail,take-on,give}.act.ts` and a `towns.lines.ts` beside them,
`src/life/lights/towns/**`, `src/ui/lights/guide/todo.ts` (the stops only), the scene file, the crane's
rule in the town maker for survivor towns only (the Free digest must not move).

## Read
`docs/studio/areas/neighbours.md` (top), `src/life/lights/sea/acts/README.md`, `salvage.act.ts`.

## Not in this order
The trader (04), joining (05), nations (06). No new kinds of town (07).

## Result (the builder fills this in, then stops)

## Director's notes (before the start, 2026-12-14)
From lights/main with 02 merged (the methods are reached through `neighboursOf(e)`). Port 5339 (5311 is held by
an old preview not ours). One other browser agent runs beside you (Sea 17b, port 5338): one short run at a time.
A town met by sailing near starts at 30 with no +5 until your hail act is in: make the hail the way a town is met.
