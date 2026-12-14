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
Built 2026-12-14 on `studio/neighbours/03-a-town-hailed`, last commit before this note 5ce3d1be. Free digest after
it: 78d81893f0ac28b8e2fbbaa8dc179c134e945fb1 (unchanged).

**Done.**
- The three acts are in `src/life/lights/sea/acts/{hail,take-on,give}.act.ts`, thin over `src/life/lights/towns/hail.ts`
  (targets, words, doing), with `towns.lines.ts` beside them in nine languages.
  - Her berth wears "Hail <name>" once she is in sight. E calls 02's `hail`, so hailing is now the only way a town
    is met: the meet-on-sight in `towns/start.ts` is gone.
  - Home's pier wears "Take on 10 apples" while a hailed town wants a good Home has `stock` of, with the hold
    empty.
  - Her berth wears "Give <name> her apples" with it aboard. Give and hail share her berth's target and give wins
    by name order.
  - The net is not offered while a town's act is near.
- On the first hail there is the bell, her name large over her roofs, and her banner run up (02's).
  - The name uses the pencil lettering a name is written in on the ground, via `towns/hail.css` on the sea's name
    plate.
  - Her `hailWords` are said over her pier one at a time through `show.say`.
  - Hailed again, she says her want again.
- `towns/hail.show.ts` handles the carrying:
  - Two people walk down Home's pier with crates, and the crates ride on deck while the hold has the load.
  - When you give, two of hers carry them up her pier, and a barrel of apples then stands on her pier for good.
- In the logbook, `townStops()` in `todo.ts` adds one stop for the nearest town in sight, after the story's stops,
  with her `town-<character>` picture:
  - "Hail <name>" while she is unmet.
  - "Carry <name> her <good>" while her want is open.
  - "Ask <name> to join: <price> gold" once she is friendly.
- The town from the sea:
  - Survivor towns are grown with `planTown(..., { noPorts: true })`, which skips the townmaker's
    port/port2/smallPort steps, so there is no gantry crane. Free never passes the option.
  - Every unmet town shows her smoke from chapter 4.
- The scene `ready=hail` (`towns/hail.scene.ts`, from 'trader') sets up:
  - chapter 4, at the helm, the boat ten columns off the first town's berth with her bow toward it;
  - the town unmet and unhailed;
  - three loads of apples at Home, on the orchard, or on the first seller if the town has no orchard yet.

**Pictures**, built game via vite preview on 5339, 1440x900, script `.context/neighbours-03/shoot.mjs`:
- `hail-word.png`: "E Hail Haverstock" over her berth, with her smoke up.
- `hail-said.png`: "Haverstock" written large under her banner and "Haverstock here. Well met, neighbour." over her
  pier. The want line ("We have no orchard here. Could you bring us a load of apples?") is in `frames/said-12.png`.
- `give.png`: her two people carrying the crates up her pier, with "Apples! There will be pies in Haverstock
  tonight." The barrel standing on her pier afterwards is in `frames/give-13.png`.
- `logbook.png`: "Carry Haverstock her apples" with her picture, under the trader's stop.

**Tests run** (targeted, through turn.sh heavy): `sea/acts/towns.test.ts` (6), `sea/acts/acts.test.ts`,
`towns/hail.test.ts` (the scene, seeds 7 and 1), `ui/lights/guide/towns-todo.test.ts`, `towns/no-crane.test.ts`.
All pass, and the typecheck is clean.

**Not done / still wrong.**
- The take-on at Home's pier was not seen in the built game. The script put the load aboard through the rules'
  `takeOn`, so the walk down Home's pier and the crates landing on deck are tested but not pictured.
- She hails and gives from about five or six columns off the pier's head, because the reach is measured from her
  bow. The carriers walk to the pier's edge, and the crates go from deck to their arms across that gap of water. The
  boat coming alongside first, as Sea 17b's davit does, would close it.
- The logbook shows three lines, so the town's stop (last in the story) appears only when fewer than three
  stops are open before it.

**Traps.**
- `e.stock(good)` sums every live producer's stock over the ten each keeps, so a scene must lower every seller's
  apples, not only the orchard's. Seed 1's start has no orchard.
- The sea's `say` holds a line below the top of the screen. A name put over the pole's top was pushed down across
  the banner, which is why it now stands at the pole's foot.

**Asks.**
- Two edits are outside the files listed:
  - `src/life/lights/sea/acts/net.act.ts` (its targets are empty when `townActNear`);
  - `src/life/lights/sea/acts/acts.test.ts` (the act list now has give, hail, take-on).
- `TownsHost.seen` and `announce` in `towns/start.ts` no longer meet a town. They are left in place for 05 or
  removal.

## Director's notes (before the start, 2026-12-14)
From lights/main with 02 merged (the methods are reached through `neighboursOf(e)`). Port 5339 (5311 is held by
an old preview not ours). One other browser agent runs beside you (Sea 17b, port 5338): one short run at a time.
A town met by sailing near starts at 30 with no +5 until your hail act is in: make the hail the way a town is met.

## Director's notes (after the merge, 2026-12-14)
Merged (the Free build line, typecheck, eslint clean; towns, acts, neighbours and scene tests pass). Fixed on the trunk
after it: the gift's three lines pruned from the eight translations; the cog's `route` scene befriends both towns
after its cogs are launched (standing falls on its own now). Decided: the scene opens five columns off her pier,
inside her reach, so "Hail <name>" shows at once. Seen by the director on seeds 7 and 12 (`hail5.png`,
`hail12.png`, `hail5-e.png`): the word over her berth, then her name large and "Haverstock here. Well met,
neighbour." over her pier: right. Wrong in it: after the hail her berth still says "Hail <name>" (hailed, it should
say what a second E does); her name sits at the screen's left edge, half off her roofs. Both go to 03b with the card's
own list. `TownsHost.seen` and `announce` stay for 05.

## Director's notes (after the full run, 2026-12-14)
Reverted one part. Growing survivor towns with `noPorts` changed the world itself: every landing's fingerprint moved,
and on seed 5 so did Home's beacon. An old save would have loaded into a different world. `grow.ts` calls plain
`planTown` again. The crane is to leave the look only, never the world: card 03c. HOW-TO-WORK now names the world
tests to run when anything the world is made from is touched.
