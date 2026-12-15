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

- Fighting 11: the longships hunt only her fleet ships in their water, never her own boat at the helm, so sailing her boat up to the jetty alone wakes nothing. When the fleet follows her helm this comes right by itself; if her boat should wake them too, that is the longship rules' call.
- Sea: at chapter 6 the fort's waters lie past her lamp, so at the helm there she is told "She is taking water: nearly full" at once, even fitted with oil and glass (see harbour.png). How she reaches the fort with her fleet needs settling with Fighting 11.
- Battle (06d): the old battle's stand-in fort (`src/life/lights/battle/fort.ts`) is still drawn a little east of the real one, a second palisade ring with a second dark beacon, and it lights too when the Red Sails are beaten (landing.png, relit.png). It should go when 06d deletes the old "Send the fleet" flow; that flow beating the nation is handled by my rules.
- Fighting 09b/11: the garrison's men are not drawn and there is no storm without the old ground orders; and a raid under way when they are beaten has its assault closed by the rules, but the life raid has no recall, so nothing is seen going home.
- Sea/fleet: her ships mooring at their jetty once it is hers needs the fleet's pier work; nothing of mine stops it.
- My show lays the fort's band and steps five of the nation's drawn ships aside in every Empire world, including the fleet-fort and squads-fort scenes, far from their action.

## Result   (the builder fills this in, then stops)

Lines 1, 4 and 5 are done. Number 6 is the Red Sails' own fort and beacon: no tower of its own (the slot draws nothing), no gold and no Relight while it stands, and the tag "The Red Sails hold it: sink their longships, then storm the gate" goes up over the beacon when her boat is within 40 columns. When both guards are beaten, the nation is beaten: the assault under way is closed, no raid comes again, the fort and harbour read as hers, and number 6 is relit free and at once with the four gifts and its gift line, said once. A save where the old fight beat them loads lit, lays nothing and asks no fight; saves with no bag or a broken bag never throw; fresh worlds are unchanged, and the Free digest still prints 78d81893f0ac28b8e2fbbaa8dc179c134e945fb1.

The placement parts of lines 2 and 3 are done. Five longships are laid at the five berths by the jetty (`layLongships`, the one small option added to the longship rules). Their home water covers the harbour, its mouth and the landing, and they stay at their berths until one of her ships comes into it, then come out (tested). Sunk ones stay sunk in the folder's bag, even if the longships' own bag is lost. With all five down, "Their harbour is open: land your squads" is said once over the landing beach. The `red-fort` garrison of 20 men holds the gate behind a timber wall; if squads-fort's own garrison is already claimed, it is kept.

The three scenes are built: `ready=red-fort` (her galleon and three cogs off the harbour with spears and ladders aboard, and her own boat 20 columns off the jetty), `red-fort-landing` (the harbour open, her ships off the beach) and `red-fort-won`. Every-scene passed for all three on seeds 7, 1, 23 and 12. Following the director's change, nothing is built on picking and clicking, and the scenes no longer pick her ships. The play-through from `red-fort` to the relight waits for Fighting 11. The win is tested by calling the rules directly: the longships are struck until sunk and the garrison is marked beaten, and then the relight, the gift, the beaten nation, no assault for a long while and a save loading the same are all checked. Before the change, a rules-driven fight took 37 seconds at sea for all five longships, with none of her four ships lost, and 60 seconds ashore against the 20, leaving her 3 squads of 5, 7 and 5 men. On paper it was even and quick, but it was never felt in the page.

The pictures are in `.context/lighthouses-08/` in the worktree. `harbour.png` is at the helm 20 columns off: the five red-and-white longships at the jetty read at once, with the palisade, banners and the dark beacon under its tag. Beside `plain-dead.png` (a plain dead tower alone above the mist) it is plainly a held place, not a ruin. It is spoiled by the "taking water" note and the old stand-in's second tower (Asks). `landing.png` shows the open-harbour line over the beach, her ships off it and the gate. `relit.png` shows the beacon burning, her banner on the gate, blue water and her ships in their harbour. `after.png` is the same at dusk. `sea-fight.png` and `storming.png` are not taken: they wait for Fighting 11. Tests passed: my folder, lighthouses, fleet, squads, nations, red-sails, longship and the scene list (34 files, 174 tests). Typecheck and eslint on my files are clean.

## After the merge (director, 2026-12-14)
Merged: the Free line held, typecheck and lint clean, 170 tests passed. Seen in `harbour.png`: it reads as a held
fort, not a ruin. Wrong, for 08b after Fighting 11: the five longships drawn into each other at the jetty (hulls
must never overlap); she is in the first boat and taking water (in 08b she comes at the helm of her galleon with the
fleet following, the earlier lights lit as a player would have them); the garrison not drawn; her ships to moor at
their jetty once hers. The stand-in fort goes with 06d.
