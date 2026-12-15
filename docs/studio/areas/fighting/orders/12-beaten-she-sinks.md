# 12 Beaten, her ship sinks for good and she is back at her own base      (core, Derek's note)
Model: Opus   Branch: studio/fighting/12-beaten-she-sinks   From: lights/main after Fighting 11 is merged
Starts: when Fighting 11 is merged (both touch the fleet's beaten ships). Browser: yes, one; its port is given at
launch. About 90 turns: stop at 110.

## Direction (Derek, 2026-12-14, his words)
"also when your ship dies it should just sink ngl" · "and you got moved back to ur own base" · "no like you
dont get hte ship rebuilt htat shits just gone u gotta buy a new one" · "make the shipyard build way faster" (done by
the director: skiff 15 s, cog 30 s, galleon 90 s, `a616d631`)

## The design (the director's, decided)
Today her last hit cripples her: no gun, a third of her pace, foes turn away, and she limps home to be mended for
blocks (`duel.rules.ts` header, 05g). That goes. Instead:
- **Her ship sinks.** At her last hit (or boarded: the raid's share of gold still goes) her ship heels, settles and
  goes down where she is, in about 3 seconds, with wreckage and a ring on the water. Foes stop firing. One line:
  "Your ship is sunk" (your words, short) in nine languages.
- **She is back at her own base, and the ship is gone for good.** The view fades out over the sinking and in at
  her home pier: she stands on it, on foot. The sunk ship is taken out of her ships for good; nothing rebuilds it.
  What she carried aboard (casks, blocks, goods, a lighthouse's carried things) went down with it, said once on
  arriving ("Lost with her: 2 casks of oil", your words). Gold in her purse is never lost, except what boarders
  take. The fight ends; the foes' hits are forgotten as now after DUEL.whole.
- **Back to sea: take another or buy one.** If another ship of hers lies at home, she takes its helm as she does
  today. If none, a line points her to the shipyard ("Your ship is lost: buy a new one at the shipyard") and the
  yard is marked; she buys one there (ships now build in 15 to 90 seconds). **Never stuck:** if she has no ship,
  no yard or not the gold for the cheapest she may build, the first boat is laid at her berth again for free (a
  small boat, no gun, so she can go earn); say which case it is and test it.
- **Her fleet's ships sink too**, and those are lost for good (her yard builds new ones): each goes down where it
  is beaten, wreckage on the water, no limping home. The fleet's "crippled, makes for her mooring" goes.
- **Her ships at risk too (from 11's play-through).** In `fleet-fort` she won five of five, because the longships
  go only for her boat. A longship now picks the nearest of her ships in reach, hers first only when equally near,
  so her cogs take hits and can sink. Tune `fleet-fort` played by script the way Derek plays (W/A/D, mouse, click
  fires) so she wins about four in five and loses a cog in about one fight of three; say the numbers.
- Nothing crippled is left in an Empire: no "No gun", no third pace, no mend cost, no `unmended` tag (keep
  `mendHull` only if something else calls it; say what).
- **Old saves.** A save with her ship crippled loads with her whole at her berth; a fleet ship crippled loads
  mended at home (not sunk: we never take what a save had). Never throws.

## Done when
Seen in the built game at 1440 × 900, every picture opened, in `.context/fighting-12/`. A commit after each line.
1. Rules and tests: sunk at the last hit and boarded; the ship gone from her ships, she on her pier;
   another ship taken, a new one bought, the never-stuck first boat; cargo lost and counted;
   fleet ships sunk and gone from her ships; old saves as above.
2. The show: the sinking (heel, settle, down, wreckage), the fade home, the two lines. `ready=duel-lost` becomes
   her ship one hit from sinking against the sloop; fight it by script till she sinks and is home.
   Pictures: `sinking.png` (mid-sink), `home.png` (on her pier after, the lost-cargo line, no ship), `yard.png` (the
   shipyard marked, a new cog bought and launched), `first-boat.png` (the never-stuck case), `fleet-sunk.png` (a
   cog of her fleet going down in `fleet-fort`).
3. Guide entries and lines that speak of crippled, limping home or mending her ship say the new way, nine languages.
4. Targeted tests (`fighting/duel`, `fighting/fleet`, `fighting/foes`, `sea/acts`, `raid`), every-scene by seed
   for duel, duel-lost, duel-two, fleet, fleet-fort, gun, raid-thieves, typecheck, eslint on your files, the Free line
   `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` unchanged.

## Yours to touch
`src/life/lights/fighting/duel/`, `fighting/fleet/` (beaten ships only), `src/life/lights/sea/` where she is
crippled or mended, `src/empire/lights/fighting/`, `fighting/foes/longship*` (its choice of target). Not `src/life/lights/battle/` (06d), not the lighthouse folders.

## Asks

## Result   (the builder fills this in, then stops)
