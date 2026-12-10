# Battle: running note

## Stage 5a (chapter 6, first half: the expedition against the Red Sails), on `lights/5-battle`

Owner of `src/life/lights/battle/**`, `src/empire/jobs/flagship.ts`, `src/parts/lights/battle.ts`,
`src/app/ready/battle.ts`. The first owner was stopped by the weekly limit on 2026-12-10; a second finished the
branch the same day (merged the trunk, the checks, the scenes played in the browser, this note).

### What is in

Every phase runs end to end against the real rules, in the browser with real keys and clicks (seed 7):

- **The fleet sails** (`fleetSailed` → `Expedition`, `expedition.ts`, `passage.ts`): the ships with the flagship
  gather and sail a course over open water to the fort's waters; "Sail on" skips a long voyage; the flagship
  explores her way for good and the others part the cloud as ships under way; a reload takes it up where it
  stood (`expedition()`).
- **The sea fight** (`fight.ts`, `flagship.ts`): the helm job over the boat's own helm (WASD, a drag looks, the
  wheel zooms); a click on the water fires the broadside that bears on that point, with a ring where the ball
  will fall, a reload mark by the cursor, and "Wide / Short / Over" after a miss; their longships come out in two
  waves, weave under the guns, and close to board; hurt and alone one strikes (E alongside takes her as a prize);
  three hits sink one (she settles and her crew swim to the nearest ship or the shore); the rest of the fleet
  keeps station astern and fights by itself. `battleBegun` when they come out, `battleOver` once at the end.
- **A fight always ends**: a longship that cannot reach any ship of ours finds a way round the land
  (`FightSetup.route`), and one out of touch for thirty seconds gives up and rows home (`fled`: not counted lost);
  300 seconds at the longest.
- **The landing** (`landing.ts`): `landing` → two boats pull in, the squads form under their banner, march to
  the gate; the gate is thrown open by three balls from the flagship (a click on it from the helm) or broken by
  the squads in 45 seconds; a ball on the palisade tumbles its defenders; the brawls in pairs by the rules'
  numbers (soldier for soldier, a squad's drill worth a little more), the beaten sit down; the banner goes in and
  a soldier climbs to the beacon.
- **Relight**: the pill over the beacon, or E at the helm → `fortTaken` → the great light (id `fort:red-sails`,
  reach 60) is added to the field a moment after the lamp catches (`addGreat`), their part of the world clears.
  Lost at sea or ashore: `fortLost`, the survivors sail home.
- **Their assault met at sea** (`home.ts`): the warships at home put out and fight the raid's longships by
  themselves; the player may take the helm there too.
- **The drawing** (`battle.system.ts`, `figure.ts`, `src/parts/lights/battle.ts`): longships and crews, gunners,
  flash, powder smoke, splashes, timber, flames, white flags, swimmers, the boats, ranks, brawls, the stand-in
  palisade and gate. The horn at the sighting. All lines through `t()` in nine languages.
- **Prepared scenes** (`src/app/ready/battle.ts`, tests in `battle.test.ts`): `ready=fleet`, `ready=seafight`,
  `ready=landing`, `ready=relight`. `window.__lc.battle` (`dev.ts`): `send()`, `helm()`, `sailOn()`,
  `relight()`, `fire(x, z)`, `win()`, `state()`, `look()`.

Seams in other owners' files, each marked "Battle (Stage 5a, marked)": `src/life/lights/ships/fleet.system.ts`
(a ship at sea with the fleet is drawn where the battle has her and settles as she founders; `drawnHull`;
`quayLie`: see below), `src/life/cannon/guns.ts` (the cannon's sounds exported), `src/empire/jobs/types.ts`
(`JobId` `'flagship'`), `src/app/main.ts` and `src/app/lights-ready.ts` (the start and the scenes' lines).

**A bug of the trunk's found and mended** (`fleet.system.ts`, `quayLie`): at a pier whose water is itself open
sea (`Landing.open === Landing.water`, the usual case) every idle ship at the quay lay in the one place, so the
fleet scene showed one cog for three. The second and later now lie a ship's length apart on clear, lit water;
the first lies where it did. Checked by a test of the three places; **not yet looked at in the browser** (the
run allowance was spent): one look at `?empire=new&ready=fleet` is owed.

### What the Nations owner's real fort must provide

One call from the shell replaces the stand-in: `startBattle({ …, fort: (nation) => FortSite })` (the host's
optional `fort`; `fort.ts` has the type), and `setNations` with the beacon's column before the battle starts
(the stand-in gives it only if nobody has). A `FortSite`, in world columns:

- `beacon`: the dark beacon in the fort's middle. Battle draws nothing there when `real` is true except the
  climbing soldier and the "Relight" pill; the lamp's lit look comes from `nations()`'s `beaten`.
- `gate` (with `heading`, degrees, the way out toward the beach): a gap in the palisade a person wide. The
  real gate needs a shut and an open look (Battle's stand-in swings two leaves on `LandFight.gateOpen`).
- `beach`: flat ground at the sea's edge below the gate, walkable in a straight line to the gate (the squads
  march the line; no path-finding), 6 to 14 columns from it, the rise no more than three levels.
- `anchorage`: open water 8 to 14 columns off the beach, within 22 columns of the gate (a cog's gun must reach
  it), three ships' room abreast, reachable over open water from home (`courseTo` keeps 2 columns off land).
- `harbour`: the mouth their longships come out of: open water 25 to 45 columns from the anchorage with open
  water between; room for three abreast (4.5 columns apart).
- `palisade`: the stakes' columns (the gap at the gate left out), and `posts`: where defenders stand on it,
  facing out (`heading`); eight or more, the front ones first. Beyond 16 a side soldiers are counted, not drawn.
- `real: true`, so Battle stops drawing its stand-in stakes, gate and beacon.

Their longships at sea are Battle's drawing (`src/parts/lights/battle.ts`); if Nations has its own longship,
give its part and Battle will use it. The stand-in stands on the nearest landmass of the Red Sails' band, which
on seed 7 is the islet beside the survivor town Shingle: the real fort will not be.

### What the Interface owner must add

- **"Send the fleet" on a fort's card**: `nations()` for the card, the button calls `sendFleet(nation)`; it is
  refused (false) until they have noticed the player, once beaten, with an expedition out, or with no
  flagship that can fight. Until then the pill over the flagship
  shows only in `ready=fleet` (`data-ui="battle-send"`): remove it when the card has the button.
- **Ships' orders**: `setFlagship`, `setFleet(ship, on)`, `board(squad, ship)` on a ship's card. Nothing in the
  game sets these yet; the scenes do.
- **The fight's signs**, in the Interface's own hand if wanted: Battle's pills are plain bubbles
  (`battle-helm`, `battle-sail-on`, `battle-prize`, `battle-relight`) and its lines go through the job's hint
  and the toast. Two lines say the same when the sea is won (the toast and the helm's hint): one should go.
- **The result**: nothing is shown after the relight but the toast "Their beacon burns again: the Red Sails are
  beaten." A result card (ships lost, prizes, what cleared) is the Interface's.

### What is NOT done

- **Prizes are not kept**: a longship taken counts in the fight's result (`prizes`) but the rules have no call
  for a prize, so she is not added to the player's ships.
- **Fled longships** lie in their harbour for the rest of the expedition and do not come out again; the landing
  goes on with them there. A fight could be "won" by keeping away for a minute; the rules still weaken nothing
  for ships not beaten (`theirsLost` counts only the sunk, struck and taken).
- **Ships set afire** burn and may sink; nobody puts a fire out, and there is no order to the escorts
  (they keep station and fight the nearest).
- **Powers in the fight** (Lightning on a longship, on the gate) are not wired to the fights.
- **A galleon** fights by the same code (six guns a side, the broadside by the side clicked) and is in the
  fight's tests, but has not been played in the browser: no scene has one.
- **The landing is watched, not played**, but for the flagship's guns: the squads march and brawl by
  themselves. No order to a squad ashore.
- **Touch**: the helm's click and drag are the pointer's; on a phone there is no fire button yet.
- **Sound**: the cannon's own, and the horn; no sound for the brawls, the gate or the relight.
- **The scenes' squads are written** into the snapshot (two, aboard), not trained at a barracks.
- The stand-in fort is drawn only where the generator happens to leave room; other seeds than 7 were not
  looked at in the browser.

### How it plays (the second owner's honest read, 2026-12-10)

The sea fight reads well and ends in one to three minutes; laying a gun by clicking where she will be is the
fun of it. Its weak point is the close fight: a longship alongside grapples after 2.6 seconds and her boarders
take a ship with no squad aboard in seven more (the scenes' flagship carries none), and there is little the
player can do once she is grappled; the flagship was taken in two of the three logged fights, and the helm
passed to the next ship without much ceremony. **The one change that would most improve it**: a
few seconds' warning and a way out when a longship closes to board (her oars seen pulling in, a line "She means
to board: turn away or fire", and a point-blank shot that throws the grapple off), so losing the flagship is
the player's mistake and not a surprise.

Pictures: `.context/battle/` (`seafightd-*`, `landingd-*`, `looksd-*`, `lookse-*`; the play script `play.mjs`).
