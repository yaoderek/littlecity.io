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
- **Taking an idle ship's helm** (`src/empire/jobs/helm.ts`, not mine): the helm job always calls `v.takeHelm(true)`, so the first boat is always the one taken. When her first boat is lost and a cog lies at home, the rules (`next()`) know which ship she should take, but no UI does it yet. The helm job should take `next()`'s ship when `firstLost`.
- **The yard is not marked.** The `to-yard` line is said, but there is no marker on the shipyard. That needs whoever owns the map markers (`src/app/lights*.ts`).
- **On foot at her pier**: she is carried home and the view eases to her pier, but no figure of her is stood there (Voyage/helm own that).
- **Cog-loss tuning not reached.** In fleet-fort her fleet never lost a cog in any fight I could play (12 seeds by script, plus a browser play lying to). Getting to about 1 in 3 needs stronger longships or a weaker fleet, and those numbers are pinned by `fleet.sizing.test.ts` and the tuning files I may not edit. A tuning order should set the longship's hits and reach together with the fleet's.
- `src/empire/voyage/sailing.ts` comments still speak of a crippled ship (not mine).
- A scene's own sky: `fighting/day.ts` pins fleet-fort and duel-lost to daytime with a one-shot setter on `state.sky`, because `readyScene` writes the sky after `make`. A real `sky` field on a scene def (in `src/app/lights-ready.ts`) would be cleaner.
- If she sinks while at the helm of a shipyard ship (on a voyage), the voyage is not told; it is handled only for the first boat and for fleet ships.

## Result   (the builder fills this in, then stops)
Branch `studio/fighting/12-beaten-she-sinks`, last commit `57854aec`.

**Done**
- At her last hit, or when boarded, her ship heels, settles and goes under in about 3 s, with a ring of foam and wreckage left on the water. Foes stop firing, and "Your ship is sunk" is said at the spot. The view fades to dusk-blue and clears with her home at her pier.
- The ship is lost for good. Cargo (oil, blocks, a load of goods) is lost and said once on arrival ("Lost with her: …"). Gold is kept, except what boarders take.
- If another ship lies at home, `next()` names it (the UI does not take its helm yet, see Asks). If there is none but a yard exists: "Your ship is lost: buy a new one at the shipyard".
- Never stuck: with no yard, or no gold for the cheapest ship, the first boat is laid again at the pier, free, with no gun, and a line says why.
- Fleet ships sink the same way ("One of your ships is sunk"), with their cargo, and leave the save.
- A longship targets the nearest of her ships; hers first only when equally near.
- Nothing crippled is left: no oars, no limp, no mend pill or price. Old saves with a crippled ship load whole at her berth (tested).
- Coordinator asks: fleet-fort follow spacing fixed (astern 6). No two hulls overlap as drawn over 40 s on seeds 7, 1, 12 and 23 (`fort-play.test.ts`). fleet-fort and duel-lost open in daytime on all four seeds, and both pictures are in daylight.
- Lines are in nine languages (`duel.lines.ts`). The old crippled/mend/no-blocks keys are removed.
- Checks: 174 targeted tests pass (duel, fleet, fort-play, empire fighting, foes, sea/acts, raid). Every-scene passes for duel, duel-lost, duel-two, fleet, fleet-fort, gun and raid-thieves on seeds 7, 1, 12 and 23. Typecheck and eslint on my files are clean, and the Free digest still reads `78d81893…`.

**fleet-fort, how it felt**: by scripted hand over 12 seeds (`FORT_SEEDS=12`), she won 11 of 12 (about 5 in 5), her boat was sunk in 1, and **no cog was lost in any fight**. In the browser her fleet won alone while she lay to, with 1 hit on the galleon. That is easier than the 4-in-5 / 1-in-3 target; see Asks.

**Pictures** in `.context/fighting-12/`: `sinking.png` (duel-lost, daytime: heeled and settling, foam, the line), `home.png` (her pier, the first boat laid again with no gun, the "No shipyard…" line), `first-boat.png` (the same moment).
**Not taken**: `fleet-sunk.png` and `yard.png`. Her fleet never lost a ship in fleet-fort, and the page has no way to wound one. The fleet sinking and the yard line are covered by tests only.


## After the merge (director, 2026-12-14)
Merged as `3cd53f15` beside 06d. Free line unchanged, typecheck and lint clean. Two fleet tests broke at the merge and
were fixed by the director (`595bf40e`): the fort scene's distance check for her line 6 astern, and the sizing bar for
three cogs against three, now 78% cheap wins on 60 seeds since the longships go for her ships (bar 75%). Seen:
`sinking.png` by day, `home.png` with the first boat laid again. Still too easy (a galleon and three cogs beat five in
every fight): Derek plays it before any retune. The helm taking another ship and the fort's tag go to Lighthouses 08b;
the yard marked, her figure on her pier and a sunk voyage ship are a card (12b) after 08b.
