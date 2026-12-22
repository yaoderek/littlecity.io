# Fighting 26: fights that never happen

Rules: `docs/studio/WAVE-2026-12-22.md`. Port 5426. Branch from `lights/main`.

Four reports, none explained yet. For each: reproduce it, find the root cause, say whether a player meets it in an
ordinary game or only in the prepared scene, fix the cause, and leave one test that fails without the fix. If a report
turns out not to be a bug, say so and show why; do not change behaviour to fit the report.

1. **Raids end the moment they begin.** In `?empire=new&ready=raid` the first raid begins and is over (`repelled: true`)
   in the same tick; `raid-red` showed no raid in 26 s. Seen on `5633da47` too. Start at `raid/raid.system.ts` and
   `raid/ledger.ts`. A raid must be seen coming, land, and be fought.
2. **The duel's sloop never fights.** In `ready=duel` and `duel-two` it ended about 93 columns off and did not fight in
   25 s. Start at `fighting/duel` and `fighting/foes/sloop`, `foes/helmsman.ts`.
3. **A trader stops partway to the first town** on seed 7 (noted by Platform 32).
4. **The first-sale moment can never fire** (noted by Platform 32). See `platform/orders/32-the-test-suite-cut-down.md`.

Then sail five minutes of an ordinary game by script and count what comes to fight her: a foe that is dealt but never
reaches her is the same bug.

Other sessions are at work on the serpent and the health bar (`fighting/bar`, `foes/serpent`), the lighthouses, the phone
layout and performance. Keep your changes small in files they share, and do not retune difficulty: Derek has just set it.

## Result

2026-12-22, branch `yaoderek/fights-that-never-happen`. All four were real bugs, and three of them are met in ordinary
games. The duel had two: one in the scene, and a worse one in play. No fight number was changed.

| Report | Met in an ordinary game? | Cause | Now |
|---|---|---|---|
| 1. Raids over as they begin | **Yes, every Empire game since 2026-12-15** | The sea search holds only its own box since Platform 14c, but the raid's planner still read it as the whole map. No way in was ever found, so no longship was made and the raid was `repelled` at once | `ready=raid`: bell, 60 s sailing in, three raiders ashore, off at 82 s, one building burnt |
| 1b. `raid-red` shows no raid | Scene only | It took the first Cannon in the world for hers. Since World 12 that is a fort's at (924,128), so the view opened there, and raids wait while she looks away from home | Three red longships, up to 12 raiders, land about 87 s after the raid is called; four buildings burnt |
| 2. The sloop 93 columns off | Scene only | The home bay had no spot with the room the scene asked for, so it laid no sloop. The one 93 off is the Wreckers' Rock sloop, asleep as it should be | Nearest spot with room; both scenes fight |
| 2b. **A foe fires once, then lies still for good** | **Yes** | Nothing broke a tie: a sloop with a shore on its short way round turned one step the long way and one step back for ever; a boarder lay with its bow on her hull; two camp longships blocked each other at their pier | It keeps turning the way it began, and after 4 s with no way made it backs off for a second |
| 3. A trader stops partway | **Yes, from some piers**, her own ships too | Lanes were checked every half column and grazed a corner of the shore between two looks (0.05 deep). A second place, with piers built in the way: a way round that met the lane again through the shore (0.75) was kept | Both laid clear |
| 4. First sale never fires | **Yes, every game** | A Stall that earns ends chapter 2, and the moment was allowed only up to chapter 2 | Allowed in chapter 3 |

**How common 2b was.** With her lying still on open water, 28 of 576 approaches ended with the sloop stuck for good; now
none. At Wreckers' Rock the sloop fired 1 ball, then froze; now 34 in about 500 s. Scorch Bay's two longships: from one
of three approaches neither fired; now both do from all five tried.

**Difficulty.** The 60-fight tuning record (`hand.test.ts`, full run) has the same wins as before: 1, 16 and 20 of 20. Hits
she took in the three sets went from 3, 28 and 19 to 3, 30 and 20. But raids, and foes that used to freeze, now
really fight, so an ordinary game is harder than the one Derek has been playing.

**The sail** (seed 7, by script, nearest place first; she never fires, and her hits are cleared):
- The first five minutes meet castaways and a squall but **no fight**; the first is the lookout at `strait-west`, about 5
  minutes in. Nothing was dealt and failed to come: the nearest foe on that way is 48 columns off.
- Over 15 minutes, 16 foes fired in a chapter 3 game and 20 in a fleet game: outpost sloops, lookout, tower and fort guns,
  the red pair. Every armed foe she came within 15 columns of fired.
- No raid in either: raids wait while she is at a helm, by the rules.

**Tests that fail without the fixes:** `raid/voyage.test.ts`, `red-sails.scene.test.ts`, `sea/scenes.test.ts` (`duel-two`),
`duel/duel.test.ts` (two), `longship.test.ts`, `ships/way.test.ts` (two), `gold.test.ts`. Typecheck clean, lint clean on the
changed files, 1,144 targeted tests pass, Free digest `78d81893…`, `free-graph` passes. In the full run `any-pier` is green.

**Pictures** (1440×900, opened): `.context/pictures-26/` in this workspace. Scenes: `raid`, `raid-red`, `duel`, `duel-two`.

**Not done**
- `solid-check` (full run) is still red. Its twelve held lanes are mended, which uncovered a later count: 106 of 172 fleet
  orders arrive among the check's own piers, most of the rest 3 to 6 columns off. Not looked into; its comment says so.
- Raids were watched, not fought by hand, and only on seed 7 in the browser.
- A save in chapter 3 with almost no gold and no Block bought could show the first-sale coin once more after a reload.

**Asks**
- Longships beach through the moored trader and her boat (see `raid-red-17.png`). Raids have not landed since the map grew,
  so nobody has seen it. A card for whoever has raids next?
- `life/ships/barge.ts` and `L41.river-barge.rule.ts` read the sea search the same wrong way as 1, so river barges are probably
  missing in Empire. Left alone: the Free game uses both.

## Follow-up, 26b (the director, 2026-12-22): a raid worth meeting
Merged as `1505281e`. Raids look good on seed 7; these remain, in this order.
1. **Longships beach through moored ships** (`raid-red-17.png`). They pick beach clear of her boats, the trader and each
   other; with no room, they come in beside, never through.
2. **A raid out of view.** `ready=raid` without a seed opens on another island: a building burnt and two people were lost
   between 74 and 88 s with not one raider seen. (a) The scene looks at the beach they land on, on any seed, and opens with
   the sails already in sight: landing within about 20 s. The same for `raid-red`. (b) In play: from the bell until it ends, a
   red marker at the screen's edge points to the raid; a click takes the view there, and the sails' pin is on the chart. The
   camera never moves by itself (Derek's rule). On a phone, a tap.
3. **While a raid is on, only the raid speaks:** "A trader is at your shore" came up in the middle of it.
4. **River barges in Empire:** same misread as the raids. Fix it for Empire only; the Free digest stays as it is.
5. **`solid-check`:** 106 of 172 fleet orders arrive among the test's own piers. Say whether a player meets it; fix it if so.
Then one honest look at the first raid of an ordinary game: with nothing but one gun or none, what does it cost her? It should
sting and be mendable within about two minutes, never undo a town. Say the numbers; do not retune beyond that first raid.

## Result, 26b (2026-12-22)

1. **Longships and moored ships.** The raid was planned without being told of any ship but the other longships. It now
   keeps clear of every hull at her shore (her fleet, her first boat, the trader, her town's two fishing boats) with 0.8 of
   a column for the oars, where it beaches and on its way in (`raid/moored.ts`). In `raid-red` the three longships beach
   either side of the trader, touching nobody. Not covered: a ship that comes in after the bell.
2. **A raid out of view.** (a) The scene looked for the beach on the whole map, found another island in her light 70
   columns off, and opened there; seed 7 is also what no seed means. It now asks as the raid asks. `raid` and `raid-red`
   open on the beach, the sails 1 s in and the first keel at 19 s (a lead only a scene can ask for: a raid of the game
   keeps its 60 s). `raid-big` looks at the right beach too; its lead is as it was.
   (b) From the bell to the end a red round marker stands at the screen's edge with an arrow to the raiders, clear of the
   cards; a click or a tap takes the view there, and at the helm it leaves the helm first. The view never moves by itself.
   The sails are marked off their beach on the map and on the helm's chart. The marker has no new words (its label is "Go
   there", already in nine languages).
3. **Only the raid speaks.** Between the raid's own lines the guide's note is put away, and passing lines are not said in
   the town's view (a whale was told of over the sails). At the helm they still are. The trader's Trade bubble stays: it
   can be clicked.
4. **River barges.** The rule and the barge read the sea search by the map's columns. Now by its own box: a dock on a river
   has its barge on the wide map. Free's map is that box, so nothing there changes.
5. **`solid-check`.** No player meets it. The failing orders are `fleet.sailTo`, which only this check gives (no order has
   been clicked since order 11). Played instead: her first boat sailed to the same marks through the same piers, three cogs
   following, on `goods`, `voyage`, seeds 7 and 12: none went through a pier, 68 of 72 ended within 16 columns of her and
   the other four within 19, still following. Replaced since (the director's yes): the check now
   sails this following on those four places, each cog within 20 columns of her and following still, 72 of 72.

**The first raid of an ordinary game** (the scenes' town of 28 people, about 310 gold and 12 Blocks, seeds 1, 3, 7, 12):

| | no gun | one Cannon, nobody at it |
|---|---|---|
| Burnt | 1 house (4 squares) | nothing in 34% to 47% of raids, else the same house |
| Gold taken | 0 (the first raid never goes for it) | 0 |
| People out until mended | 2 of 28 | 2, when it burns |
| Income lost | none (a house earns nothing itself) | none |
| Mend | 2 Blocks, or 26 gold: 12 to 23 s of income | the same |

It never undoes a town, and she can pay for it at once from what she holds. The sting is the sight of it and two people by
a fire, not the price; it is on the light side. Not retuned. These are from the rules' plan and price; the time the builders
then take was not measured.
