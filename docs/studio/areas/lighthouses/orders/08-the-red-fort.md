# 08 The Red Fort: lighthouse 6, the Red Sails beaten by war, fleet at sea then squads ashore      (core)
Model: Opus   Branch: studio/lighthouses/08-the-red-fort   From: lights/main at the 07 merge (10d merged)
Starts: now. Browser: yes, port 5355 (07b Wreckers' Rock runs beside on 5354: its folder and `sea/tag-spots.ts` are
its). About 130 turns: stop at 150. Lines 1 to 4 come first; if the budget runs short, stop after 4 and say so.

## Why
Derek asked whether the campaign is built. Of the ten, 1 to 5 are; 6 is the first real enemy and its pieces already
exist apart: the world places number 6 at the Red Sails' fort (`src/world/big/lighthouses.ts`, `fort:red-sails`,
kind `fort`); the nation (`src/life/lights/nations/red-sails/`, `falls: { by: 'war', lighthouse: 6 }`); its
raider (`fighting/raiders/red-sails/`); the fleet fight (`fighting/fleet/`, `ready=fleet-fort`, five longships,
fought in the clear since 06c); the storming (`fighting/squads/`, `ready=squads-fort`, 16 men, a timber wall and a
gate, `groundOf(st).lay('red-fort', …)`). None of it is the lighthouse yet: fleet-fort's longships lie off home's
pier, not off the fort. The old fight (`src/life/lights/battle/`, "Send the fleet") still beats the nation on its
own; it is to be deleted after you (Fighting 06d), so build nothing on it, but read what it sets.

## Done when
Seen in the built game at 1440 × 900, every picture opened, in `.context/lighthouses-08/`. A commit after each line.
1. **The claim.** `src/life/lights/lighthouses/red-fort/` from the README's recipe: `n: 6`, no gold (a war: read
   `CHAIN.gold[5]` and make it 0 there if it is not), the fort's beacon as its tower (`drawLighthouse` with
   `tower: false` if the nation's stockade already draws one: one look, not two towers). Its card while the fort
   stands says what guards it in a line through `t()`: "The Red Sails hold it: sink their longships, then storm
   the gate" (your words, short), with no Relight button until both are beaten.
2. **Their ships at their harbour.** Five longships lie in the fort's harbour (by its jetty, out of the mist when
   she comes within the nation's notice reach) and come out to her fleet when she comes near, the way fleet-fort's
   do: fought by the fleet rules as they are. Sunk ones stay sunk (kept in your folder's bag). When all five are
   down the harbour is hers to land at: the line "Their harbour is open: land your squads" once.
3. **The fort stormed.** Its garrison is the squads' `red-fort` claim at the fort's gate, 20 men (the chain's
   number; the squads scene's 16 stays as it is), timber wall and gate, through `ctx.claimGarrison`; `Land here` on
   the fort's beach and `Storm the gate` as in squads-fort. When `garrisonBeaten`, the nation is beaten
   (whatever the nation slot reads, e.g. `nations()[…].beaten`), and the relight is free and at once: the beacon
   burns, the chain's four gifts follow (the fort clears 60, its rule).
4. **What it gives: fort, harbour, raids end.** Beaten, no Red Sails raid ever comes again (the raider never
   sends; a raid under way goes home), their huts stay standing as hers (empty, lit warm), and her ships may moor at
   their jetty as at a pier of hers. Its gift line, said once: "The Red Sails are beaten: their fort and harbour are
   yours, and no raid comes again" (your words). Nine languages for every line, in `red-fort.lines.ts`.
5. **Old saves.** A save where the old fight already beat the Red Sails loads with number 6 lit, the fort hers and
   no raids, and never asks her to fight again. A save without your bag loads and never throws. Today's fresh worlds
   stay the same (never re-take `src/world/big/no-throw/001-010.test.ts` or `src/life/lights/opening/before.test.ts`).
6. **Scenes.** `ready=red-fort`: her galleon and three cogs picked off the fort's harbour, spears aboard two cogs,
   ladders on one, the longships in the harbour; `ready=red-fort-landing`: the longships sunk, the cogs off the
   beach; `ready=red-fort-won`: beaten, relit. Fight it through by script once from `red-fort` to the relight (the
   fleet clicks, then the landing and the storming), and say the length, the losses each way, and honestly how it
   felt. Pictures: `harbour.png` (from 20 columns, the longships at their jetty), `sea-fight.png`, `landing.png`,
   `storming.png`, `relit.png`, `after.png` (the fort at dusk, hers, lit). Judge `harbour.png` beside a plain dead
   lighthouse: it must read as a fort with a dead beacon, not as a plain tower.
7. Its line under "The ten" in `docs/studio/areas/lighthouses.md`; targeted tests (your folder,
   `src/life/lights/lighthouses`, `fighting/fleet`, `fighting/squads`, `nations`, `fighting/raiders/red-sails`),
   every-scene by seed for your three scenes, typecheck, eslint on your files, the Free line
   `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` unchanged.

## Yours to touch
`src/life/lights/lighthouses/red-fort/` (new), the scene list, the fleet's and squads' rules only to place foes
and a garrison somewhere other than the scenes' spots (add an option, never change what fleet-fort and squads-fort
show), the nation and raider only to read beaten and stop the raids. Not `src/life/lights/battle/` (06d deletes
it), not the Wreckers' Rock folder or `sea/tag-spots.ts` (07b). Anything else you need goes under Asks.

## Asks

## Result   (the builder fills this in, then stops)
