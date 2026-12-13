# 04a the town's own defence, by the rules            (core)
Model: Opus   Branch: studio/fighting/04a-the-towns-defence-rules   From: lights/main with 02a and 03a merged
Starts: when 02a and 03a have merged. May run beside 05a, 02b, 03b. Browser: no. Its seen half is 04b.

## What the player gets
What she built fights without her: a Cannon near the landing fires by itself, a castle's troop and a squad
at home each march out and drive one party back to its ship. Built defence saves about half; her own hand
at a gun, or a power, saves the rest.

## Done when
- **`defend(plan, defences, seed)`**, pure, in a new file `src/empire/lights/fighting/defence.ts`, answers
  03a's plan with its stops made. Life hands in what stands: each Cannon (where), each castle troop (where
  its yard is), each squad at home (where its barracks is).
  - **A Cannon** reaches 18 columns, over her own roofs. By itself it fires a ball every 7.2 s from the
    moment a longship is in reach, each ball a hit one time in two (02a's `own`): at the longship while
    she is afloat (3 hits sink her: nobody lands from her), then at the raiders ashore, the one nearest his
    building first (a hit throws him in the sea; he swims to his ship and is out of it). It never hits a
    building of hers.
  - **A castle's troop** (Free build's keep, or a yard walled with a gatehouse or turret: the base game's
    garrison) whose yard is within 20 columns of the beach forms up at the bell and marches at the keel's
    touch, 1.5 columns a second. It drives back the one party it reaches first: every raider of that
    longship not yet at his building turns for the ship; a torch already at the eaves is put out if the
    troop is there inside its 6 s.
  - **A squad at home** (ready, not aboard) does the same from its barracks, another party each.
  - **Her hand.** A Cannon she has taken fires when she says, by 02a's ring and reload (3.6 s), at a
    longship or a raider in its 18 columns; a tight shot always hits. While she holds it, it does not fire
    by itself. `stop` is called for each hit.
  - **A power** used on raiders is `stop` for everything in its circle; what of hers is in the circle is a
    ruin, as today.
- **Sized by test, not by guess.** Over 300 seeds for each raid size: a town with one Cannon in reach of
  the beach and nothing else loses between 40% and 60% of the buildings the same raids burn with no
  defence. Change only the 7.2 s to get there and say the number you ended on. A troop whose yard is within
  10 columns of the beach and nothing else: the first raid burns nothing; a two-ship raid burns what one ship's raiders burn.
- **The end line counts it**: `raidOver`'s saved half says ships sunk, raiders in the sea, parties driven
  back, each only when not zero. Lines in nine languages beside 03a's.
- **Prices unchanged**: Cannon 250 gold (3.2 minutes of the town's gold at the Flag), squad 2,000 (26
  minutes; 7 to 11 with a route). The reach, 18, is exported for 04b's drawing.
- **Tests** in `defence.test.ts`: each piece alone and together; reach at its edge; a Cannon behind her
  own houses still fires; her hand stops the gun's own fire; the same seed gives the same raid.
- Targeted tests pass (`src/empire/lights/fighting`), typecheck and eslint clean, the Free build line unchanged.

## Yours to touch
`src/empire/lights/fighting/` (`defence.ts` new, `rules.ts`, `tuning.ts`, tests, lines beside 03a's);
members in `src/empire/lights-api.ts`. No life file.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/fighting.md` above the rule. Orders 02a's and 03a's
Results. `src/life/raid/sally.ts`'s header (what the base game's troop does; you change none of it).

## Not in this order
Anything drawn (04b). New defence pieces (07). Assaults.

## Director's notes (2026-12-13, at the start, trunk `d10a8dac`)
- Worktree `.context/wt-studio-defence`. No port (no browser).
- After 03a merged I changed one rule on the trunk: a raid under way when she left the game is **called
  off**, not closed as seen off (`raidTick` in `rules.ts`; `RAID.afterCalledOff` 120). It comes again two
  minutes after she is back and still counts as her first if it was. Keep that.
- The pacing tests (`src/empire/lights/sim.test.ts`, about three minutes) play raids through the old
  report (`raidOver(id, { repelled, burnt, stolen })`): run that file once before you finish, since your
  folder's tests do not cover it. 03a's missed it and two of them broke.
- The Mac is busy: scene tests time out under load. A timeout in a test you did not touch is not yours;
  rerun that file alone once before believing it.

## Result   (the builder fills this in, then stops)
