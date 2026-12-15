# 12 Beaten, she sinks and is back at her own pier      (core, Derek's note)
Model: Opus   Branch: studio/fighting/12-beaten-she-sinks   From: lights/main after Fighting 11 is merged
Starts: when Fighting 11 is merged (both touch the fleet's beaten ships). Browser: yes, one; its port is given at
launch. About 90 turns: stop at 110.

## Direction (Derek, 2026-12-14, his words)
"also when your ship dies it should just sink ngl" · "and you got moved back to ur own base"

## The design (the director's, decided)
Today her last hit cripples her: no gun, a third of her pace, foes turn away, and she limps home to be mended for
blocks (`duel.rules.ts` header, 05g). That goes. Instead:
- **Her ship sinks.** At her last hit (or boarded: the raid's share of gold still goes) her ship heels, settles and
  goes down where she is, in about 3 seconds, with wreckage and a ring on the water. Foes stop firing. One line:
  "Your ship is sunk" (your words, short) in nine languages.
- **She is back at her own pier.** The view fades out over the sinking and in at home: she stands at her own
  berth, at the helm of her ship, afloat and whole (the yard has her back; no blocks, no gold, no wait). What she
  carried aboard (casks, blocks, goods, a lighthouse's carried things) is lost to the sea and said so once on
  arriving ("Lost with her: 2 casks of oil", your words). Gold in her purse is never lost, except what boarders
  take. Fights in progress end; the foes' hits are forgotten as now after DUEL.whole.
- **Her fleet's ships sink too**, and those are lost for good (her yard builds new ones): each goes down where it
  is beaten, wreckage on the water, no limping home. The fleet's "crippled, makes for her mooring" goes.
- Nothing crippled is left in an Empire: no "No gun", no third pace, no mend cost, no `unmended` tag (keep
  `mendHull` only if something else calls it; say what).
- **Old saves.** A save with her ship crippled loads with her whole at her berth; a fleet ship crippled loads
  mended at home (not sunk: we never take what a save had). Never throws.

## Done when
Seen in the built game at 1440 × 900, every picture opened, in `.context/fighting-12/`. A commit after each line.
1. Rules and tests: sunk at the last hit and boarded; her ship back at her berth whole; cargo lost and counted;
   fleet ships sunk and gone from her ships; old saves as above.
2. The show: the sinking (heel, settle, down, wreckage), the fade home, the two lines. `ready=duel-lost` becomes
   her ship one hit from sinking against the sloop; fight it by script till she sinks and is home.
   Pictures: `sinking.png` (mid-sink), `home.png` (at her berth after, the lost-cargo line), `fleet-sunk.png` (a
   cog of her fleet going down in `fleet-fort`).
3. Guide entries and lines that speak of crippled, limping home or mending her ship say the new way, nine languages.
4. Targeted tests (`fighting/duel`, `fighting/fleet`, `fighting/foes`, `sea/acts`, `raid`), every-scene by seed
   for duel, duel-lost, duel-two, fleet, fleet-fort, gun, raid-thieves, typecheck, eslint on your files, the Free line
   `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` unchanged.

## Yours to touch
`src/life/lights/fighting/duel/`, `fighting/fleet/` (beaten ships only), `src/life/lights/sea/` where she is
crippled or mended, `src/empire/lights/fighting/`. Not `src/life/lights/battle/` (06d), not the lighthouse folders.

## Asks

## Result   (the builder fills this in, then stops)
