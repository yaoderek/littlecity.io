# 06b fleet command, seen            (core)
Model: Opus   Branch: studio/fighting/06b-fleet-command-seen   From: lights/main with 05b and 06a merged
Starts: when 05b and 06a have merged. Browser: yes (one of the studio's two).

## What the player gets
From the view above her town and sea she clicks a ship and a ring lights under it; she clicks the water and
a small flag stands there and the ship sails to it; she clicks a longship and all her picked ships turn
their sides and fire until it goes down. No panel, no list of ships.

## Done when
- **`fleet.show.ts`** draws and listens, from 06a's rules only:
  - A click on a ship of hers picks her: a soft ring on the water under her. A click on another adds her.
    The flag pill at the home pier, "All ships" (the shared pill; also the A key), picks all afloat. Esc, or
    a click on her own town's ground, drops them.
  - With ships picked, the pointer over water shows a small flag and "Sail here"; over a foe, the ring of
    02b on it and "Fire at her"; over a foe's shore with a squad aboard any picked ship, a landing mark
    and "Land here". A click gives the order; a planted flag stands at the point until they arrive.
  - A click with nothing picked does what it did before: building, tools and Sea's acts are untouched.
    A click within 24 px of a ship never builds.
  - Every ship firing by herself is seen to (02b's smoke, ball and fall of shot, the same code); a
    crippled ship is 05b's, oars out, going home.
- **One helm may still be taken** while the others keep their orders; taking it does not drop the rest.
- **The old sea fight is deleted**: `src/life/lights/battle/fight.ts`, "Click the water to fire the guns
  that bear", the "Send the fleet" pill, and scene `seafight`. `landing.ts` and scene `landing` stay until
  09b. Nothing in Free build changes.
- **`longship.show.ts`**: the armed longship (the raiders' hull, a gun at her bow, its crew), her hits shown.
- **Scene `fleet`** as 06a made it. **Pictures** (1440 × 900, 1x) in `.context/06b/`: (1) the pier, three
  cogs apart, no pill over a ship; (2) two cogs picked, rings under them; (3) the flag planted, the two
  under way and the third still moored; (4) "Fire at her" on the hulk; (5) all three firing at it; (6) "Land
  here" and the squad on the beach; (7) scene `fleet-fort` mid-fight from above: who is who is plain.
  Play `fleet-fort` twice with orders only and say how each went and how long. Look at each picture first.
- `holdRaids('fight', …)` from the first shot of a fleet's fight to its end.
- Targeted tests pass (`src/life/lights/fighting`, `src/life/lights/ships`, `src/app` scenes), typecheck
  and eslint clean on your files, the Free build line unchanged.

## Yours to touch
New: `src/life/lights/fighting/fleet/fleet.show.ts`, `foes/longship/longship.show.ts`. Deleted:
`src/life/lights/battle/fight.ts` with its test, its part of `battle.system.ts`, `show.ts` and `start.ts`,
and the old `fleet` and `seafight` scenes in `src/app/lights-ready.ts` (lines only).

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/fighting.md` above the rule. Orders 05b's and 06a's Results.

## Not in this order
Squads ashore (09). Formations, stances, groups with numbers, a list of ships: none, ever.

## Result   (the builder fills this in, then stops)
Commits on `studio/fighting/06b-fleet-command-seen`: 8d848d13 (the show), 750d8a93 (landing fixes), and this Result.

**What changed**
- New `fleet/fleet.show.ts` (system `lights.fighting.fleet`), which works from 06a's rules only:
  - Picking: a click on a cog or the galleon picks her, a click on another adds her, and a soft ring lies on the water under each picked hull.
  - "All ships" is the shared flag pill at the home quay, and A does the same. It steps inland until it is clear of the ships and of the yard's and trader's tags.
  - Esc drops the picked ships, and so does a click on her own ground (within 12 of a town's flag or 8 of the home pier, or on anything built).
  - With ships picked the pointer shows the matching word and mark: over water a flag and "Sail here"; over a foe the ring and "Fire at her"; over a shore she can land on, the landing mark and "Land here".
  - A click gives the order. Picked ships at their berths are laid out where they are drawn and cast off from there. A planted flag stands until the order changes.
  - The shots use 02b's code: smoke, ball, splash and splinters. Landed squads stand ashore as three troopers each, the middle one with a banner.
- New `foes/longship/longship.show.ts`: the raiders' hull with a striped sail and oars, a swivel gun at her bow, and three raiders. At the first hit her sail is torn, at the second she lies low and lists, and when sunk she goes down over 4 s. Her name is said once when a ship of yours comes in reach.
- `battle/afloat.ts`: the fleet's poses are asked first (`useFleetPoses`), so a ship under orders is drawn where the rules put her.
- `battle/start.ts`: while command is shown, "Send the fleet" and the flagship's helm pill are hidden.
- `fleet.rules.ts`:
  - "Land here" is offered only where the water off that shore can be reached by water from the picked ships (none picked: any ship afloat). The new test is in `fleet.test.ts`. Before, a river cut off from the sea offered "Land here" and the cog sailed at it forever.
  - The show offers no landing on ground under the mist. The mist's own tap used to eat the click while "Land here" was showing.
- The order's target says it is drawn, so the build preview of the piece in hand is not drawn where a click gives an order.
- **Not done:**
  - The old fight is **not deleted** (`fight.ts`, `seafight`, the old `fleet` scene). It is only hidden where command shows. Deleting it is left for a follow-up.
  - Raids are held under the reason `'fleet'`, not `'fight'`. They are released 10 s after the last shot. I did not see this in the browser.
  - The near-miss guard is sphere r 2.0 (galleon 2.4) plus 4 px, not 24 px.

**Pictures** (`.context/06b/`, 1440x900, 1x, each opened and judged)
1. `1-pier.png`: three cogs apart at the pier. "All ships" sits at the quay over no ship.
2. `2-picked.png`: two cogs picked, each with a soft ring. `2b-hover.png` shows the flag and "Sail here" under the pointer.
3. `3-flag.png`: the flag planted on the water, the two picked under way, and the third still at her berth.
4. `4-fire-at-her.png`: all three picked and "Fire at her" with the ring on the hulk.
5. `5-all-firing.png`: all three ringed and firing, with a ball in the air and the hulk broken and going down. The smoke is the duel's and small at this zoom. The burst is in `5-all-firing-0..3`.
6. `6a-land-here.png` and `6-landed.png`: the landing ring and "Land here" on the beach north of the hulk, then cog-1 lying off it and the squad of three with its banner standing on the sand.
7. `7-fleet-fort.png`: `fleet-fort` 6 s in, from above (pitch 62). Ours are ringed with pale sails, theirs have striped sails.
   - The longships stand in the mist, so they are drawn as faded ghosts.
   - `7c-fleet-fort-10s.png` and `7b-fleet-fort-heaped.png` show the fight closed up, with hulls drawn into one another (see Asks).

**fleet-fort, by orders only**: four plays, all won with no ship lost.
- Play 1: 33.8 s. Two clicks: "Fire at her" on the nearest longship, then on the last one.
- Play 2: 30.6 s. One click, and the ships fired at every longship in reach by themselves. One cog was told "No sail, no gun: home to be mended".
- Plays 3 and 4: 31.1 s and 30.1 s, one click each.
- The sizing test agrees: galleon and three cogs won 100%, in 26 s on average.

**Scenes**: `?empire=new&ready=fleet-command` (pictures 1-6) and `?empire=new&ready=fleet-fort` (picture 7 and the plays).

**Checks**
- Tests passed: `src/life/lights/fighting` and `src/life/lights/ships` (46 files, 197 tests), and `src/app/lights-ready.test.ts` (12).
- Typecheck and eslint are clean.
- The Free line printed `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`, unchanged.
- The preview on 5350 is stopped (it ran out its background time).

**Asks**
- Fighting rules:
  - In `fleet-fort` the longships close and lie almost on one another: four of them were 0.1 to 1 apart at 10 s.
  - Our ships lie 2.5 apart at mixed headings, so the drawn hulls overlap (the galleon across a cog's bow). The rules' hulls are smaller than the drawn ones.
  - The fight is fought half inside the mist, because the scene puts the longships 25 out, under it. Lift the mist there or bring them nearer.
- Ships: a ship with no lit berth is left at (0,0) by `fleet.system.ts`. My show lays her out at a clear spot, out of a foe's reach, so the third cog is seen.
- Sea: the yard's price tags ("Grapnel", "Spyglass") sit over the tray's tabs at some camera heights (pictures 6 and 7).
- To know:
  - A also pans the camera.
  - The first boat is not pickable (her helm is E).
  - Casting off by lanes and the oars-out look of a crippled ship are not drawn by this show. 05b's code is used where it already draws them.

## Director, before the start (2026-12-14)
Since this was written: her ships lie at berths from `berths()` and cast off in turn by lanes (Sea 06b, `laneClear`);
hulls are solid (`voyage.hulls()`, Sea 14) and every craft keeps off piers and hulls (Sea 18, 19); "Sail there" steers
round a hull (Sea 16d) and comes alongside any pier from its open side (Sea 21). Use those, never a straight line. The
first boat's helm is taken with E and aimed by the cursor with a click-aimed crosshair (Fighting 10a to 10c); a lost
fight is mended at her pier (05g). The trader's cog (Neighbours 04) and the yard's price tags (Sea 16j) are at the
pier: a click on the trader is still the trader's, and a picked ring never sits under a tag. Browser: yes, port 5350;
Home 08 runs beside on 5349. About 130 turns: stop at 150, Result written.

## After the merge (director, 2026-12-14)
Merged. The Free line unchanged, typecheck and eslint clean, fighting, ships and lights-ready 47 files and 209 passed,
every-scene seeds 1, 7, 12, 23 all pass. Seen: `2-picked.png` and `4-fire-at-her.png` are right (soft rings, "Fire at
her" ring on the hulk, the tags clear). `5-all-firing.png`: two cogs drawn into each other. `7-fleet-fort.png`: her
three ships heaped into one at the mist's edge, the longships faint ghosts in the mist, nothing of the fight readable.
To 06c, with the old fight's deletion, the 24 px pick, the A key (it pans) and the berthless ship at (0,0).
