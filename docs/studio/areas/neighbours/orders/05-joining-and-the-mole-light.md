# 05 joining, and the Mole Light            (core, life and screen; by eye)
Model: Opus   Branch: studio/neighbours/05-joining-and-the-mole-light   From: lights/main with Neighbours 03 merged
Starts: after 03. May run beside 04 (05 keeps out of the trader). Browser: yes. About 140 turns: stop at
160 whatever is left, with the Result written.

## What the player gets
At a friendly town's pier E says "Ask Haverstock to join: 800 gold"; her banner comes down, yours goes up,
her people cheer on the pier and her light warms into yours, and you can build there. The farther town on
its harbour mole joins another way: carry her what she wants and pay the Mole Light's 1,500, and her
lighthouse is relit and she is yours (lighthouse 5).

## Done when
- **The join act**, `src/life/lights/sea/acts/join.act.ts`: at a friendly town's berth, word "Ask <name> to
  join: <price> gold" (02's price), offered only when she is friendly and not the Mole town; E pays and
  calls 02's `askToJoin`. Short of gold: a coin-less line "Not enough gold yet".
- **The moment, seen.** Her banner lowered and your Flag's colours raised on her pole; her people come out
  onto her pier and wave; her light's edge eases outward into yours over a few seconds (the mist's warm
  look, never grey); a line told once ("Haverstock is yours"). Then the build bar works inside her light,
  and her buildings' pay is in gold a second on the bar.
- **The Mole Light**, a lighthouse folder `src/life/lights/lighthouses/mole/` by that slot's README: claims
  number 5 (1,500 gold from `CHAIN`), placed on the mole the world already puts it on. Its carried part is
  the Mole town's want, brought with 03's take-on and give acts (her want entry: a second want, `loaves/`,
  in 02's want slot). Relit: the Mole town joins as in the moment above; gift as the lighthouses' brief
  says. Its line under "The ten" in `docs/studio/areas/lighthouses.md`.
- **Logbook**: the "Ask … to join" stop (03) is done by joining; the Mole town's stop reads "Carry Penmarsh
  her loaves, then relight the Mole Light".
- **Prepared scenes** `ready=join` (Haverstock friendly, 1,000 gold, at her pier) and `ready=mole` (by the
  README's `lieOff`, loaves aboard). Pictures in `.context/neighbours-05/`: `join-word.png`, `joined.png`
  (your colours on her pole, her people on the pier), `build-there.png` (a building placed in her light),
  and the lighthouse README's `contested.png` and `gift.png`.
- Tests: the act's word and refusal; the Mole claim and its town joining; an old save loads.

## Yours to touch
`src/life/lights/sea/acts/join.act.ts`, `src/life/lights/towns/**`, `src/life/lights/lighthouses/mole/**`,
`src/life/lights/towns/wants/loaves/**`, the line in `docs/studio/areas/lighthouses.md`.

## Read
`docs/studio/areas/neighbours.md` (top), `src/life/lights/lighthouses/README.md`, `src/empire/lights/shared/own.ts`.

## Not in this order
The trader (04). Building rules inside a joined light beyond what `own.ts` gives. Nations.

## Result (the builder fills this in, then stops)
Done, on `studio/neighbours/05-joining-and-the-mole-light` (last commit is the one carrying this Result).

- **The join act** (`src/life/lights/sea/acts/join.act.ts`, `src/life/lights/towns/join.ts`). At a friendly, hailed, not-joined town's berth the word is "Ask Haverstock to join: 800 gold" (the rules' `joinPrice`: 800, then 1,200), in place of "Ask … what she needs". E pays and calls `askToJoin`, then brings her alongside with the hail's own `bringAlongside` (Sea 21's way; unchanged). Short of gold, E says "Not enough gold yet" with no coin and takes nothing. The Mole town never wears it.
- **The moment.** Her banner is replaced by the player's Flag banner in the world's own flag colour (`towns.system.ts`). Four of her people walk down her pier, face the sea, cheer and wave for 8 s, then walk back up (`join.show.ts`). Her light becomes the player's (the shell's existing `joined`). "Haverstock is yours" is said once over her pier, 1.2 s after E. Afterwards a house placed beside her houses was refused before the join and placed after it, and the bar read "+3.2/s".
- **The Mole Light** (`src/life/lights/lighthouses/mole/`) claims number 5 at 1,500 gold (CHAIN), at the place the world gives it.
  - It holds the nearest town after Home's to her bread: the new want `towns/wants/loaves/`, or apples if she bakes. She is never asked to join for gold, and the relight stays guarded until the bread is given.
  - Given the bread, the light is contested. Her berth's word is then the relight, not "what she needs". Relit, she joins with the same moment, and its gift line is "Her harbour joins you". It is saved, given once, and old or broken bags load.
  - The bread on her pier is a basket (`hail.show.ts`). The light's line under "The ten" is updated.
- **Logbook.** The join stop ends by joining. The Mole town's stop reads "Carry Shingle her bread, then relight The Mole Light", then "Relight The Mole Light: Shingle joins you". The town's name follows the seed: Penmarsh in the order is Shingle on seed 7.
- **Scenes** `?empire=new&ready=join` and `?empire=new&ready=mole`. Both find her berth by function (the town's `berth`, `moleTownOf`, `lieOff`), never by coordinates.
  - In the browser I checked both on seed 7.
  - `join.scene.test.ts` opens both on seeds 7 and 1.
  - Please re-look at both on the trunk after the grow.ts revert, since piers and berths move.

Pictures, in the built game at 1440 x 900, in `.context/neighbours-05/` (all with `debug=1`, so the bar shows 100K gold, not the scene's 1,000):
- `join-word.png`: "Ask Haverstock to join: 800 gold" on her berth.
- `joined.png`: your yellow Flag on her pole, "Haverstock is yours", her people on the pier. The boat alongside hides part of the pier, so the cheering is small at this zoom.
- `build-there.png`: her island after the join, a house placed in her light (the hook's edit), and the bar at +3.2/s.
- `contested.png`: lying off the Mole Light, "Relight The Mole Light · 1,500 gold". It is from about 3 columns, not the README's 20, because the scene lies off at her berth.
- `gift.png`: relit, the beam, "Her harbour joins you" and "Shingle is yours", your Flag on her pole, +3.8/s.
- Scripts: `shoot.mjs <join|build|mole> <seed> <tag>` (vite preview on 5342).

Tests run, all passing:
- join.test (act word, pay, refusal, not friendly, the moment once), mole.test (held, guarded, contested, joined once, old saves, gift line), loaves.test, towns-todo.test (Mole stop), join.scene.test (both scenes, seeds 7 and 1).
- The towns folder, neighbours, lighthouses and sea acts folders (acts.test now lists `join`).
- Typecheck and eslint on the changed files. The Free build line is unchanged: 78d81893f0ac28b8e2fbbaa8dc179c134e945fb1.

Not done or still wrong:
- The light's ease is unconfirmed. The first frame, 0.7 s after E, already shows her bay lit. `src/app/lights.ts` sets the field at once on `joined` (outside my files), so whether the mist eases it over a few seconds was not seen.
- Gold rises by about 90 just after the join: her buildings, now the player's, are discoveries and pay their prizes. This was existing behaviour, and the scene test counts it.
- No unit test covers "the Mole town's hail gives way to the relight once fed"; it was seen in the browser instead.

Asks (edits outside the order's list, needed for it):
- `src/empire/lights/neighbours/rules.ts`: the hold hook (`TownHold`, `holdTown`, `heldTown`, `joinTown`), `joinWhy` 'lighthouse', `joinPrice` null for a held town, the pinned want first, `hailWords` terms only when a price exists.
- `src/ui/lights/guide/todo.ts` and `towns-todo.test.ts`: the Mole stop.
- `src/life/lights/sea/acts/acts.test.ts`: `join` added to the act list.
- In my own folder, `hail.ts` now imports the Mole rules, to drop the hail at a fed Mole town. A rules-side "waits for a light" answer would be cleaner.
- The light's ease on `joined` (above) belongs to the shell.

## Director's notes (before the start, 2026-12-14)
From lights/main at 0a64036d or later. Since this order was written: 03 and 03b merged (hailing is the only meeting;
a hailed town's berth says "Ask <name> what she needs"; the give and take-on acts in `src/life/lights/sea/acts/`);
02b merged (the gift is gone; her guns lower standing). At a friendly town not joined her berth's E word is the join
("Ask <name> to join: <price> gold"), not "Ask what she needs"; her want is still said by the logbook. The boat
coming alongside a pier is Sea 21's, running beside you: do not change how she is brought in; call what is there.
Use `ready=` scenes of your own (a friendly town at her pier, gold in hand; the mole town with her want carried).
Browser port 5342.

## Director's notes (after the merge, 2026-12-14)
Merged as a7104372 on a trunk that grows survivor towns as before 03 again. `ready=join` and `ready=mole` were seen
there on seed 7: the join word, your Flag up her pole, "Haverstock is yours", "Give Shingle her bread". Decided: once
a town is joined nothing more is asked at her pier (no hail, give or want; 57ec1ec0). The ~90 gold at a join (her
buildings found) stands: a one-time thing. Left as a card: her light easing outward over a few seconds (the shell sets
it at once in `src/app/lights.ts`); a test for the hail giving way to the relight.
