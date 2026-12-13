# 09a slots: squads, landed and marched, by the rules            (core)
Model: Opus   Branch: studio/fighting/09a-squads-rules   From: lights/main with 06a merged
Starts: when 06a has merged. May run beside 07a, 08a and any seen order. Browser: no. Seen half: 09b.

## What the player gets
Squads she trained go ashore from her ships or march over a bridge, and fight a fort's men at its gate by
themselves while she helps with a gun or a power. Spears hold, ladders go over a timber wall, archers fell
from a distance. Nobody dies: the hurt come home and stand again. The Red Fort and the Iron Wall fall this way.

## Done when
- **The squads' slot**: `src/life/lights/fighting/squads/<name>/<name>.rules.ts` default-exports
  `defineSquad({...})`, found by file name: price, people, seconds to train, what it does at home at the
  bell (a defence, through 07a's slot), what it does ashore. `train` names no kind. `squads/README.md`.
  - `spears`: today's squad, moved in: 2,000 gold (26 minutes at the Flag, 7 to 11 with a route), 8
    people, 120 s. At home it drives one party back (04a). Ashore: 8 men.
  - `ladders`: 1,200 gold (15 minutes; 4 to 7 with a route), 6 people, 90 s. At home, nothing. Ashore:
    6 men; over a timber wall in 10 s, and the gate is open from inside 10 s later.
  - `archers`: 1,500 gold (19 minutes; 5 to 8 with a route), 6 people, 90 s. At home: from the bell, one
    raider within 8 columns of their barracks thrown in the sea every 8 s. Ashore: 6 men who fell from 4
    columns off and are not felled while another squad of hers stands between.
- **The ground fight**, `src/life/lights/fighting/squads/ground.rules.ts` (`defineRules`, numbers as `GROUND`):
  - A squad ashore takes 06a's kind of order: `marchTo(x, z)`, over ground and bridges only (the settlers'
    way-finding, handed in), 1.5 columns a second; `storm(garrison)`. With no order it holds where it is
    and fights what comes within 2 columns.
  - **A garrison** is declared by other content, `claimGarrison(id, where, men, wall, gate)`: wall `none`,
    `timber` or `iron`; `beaten(id)` answers. The Red Fort: 20 men, timber, a gate. The Iron Wall: iron on
    every side but the islet's, where a bridge can land.
  - A wall stops a squad. A gate takes one squad 20 s to break, two squads 10 s. Guns and powers do
    nothing to iron; a Bomb or the Big One breaks a timber gate at once.
  - Met within 2 columns, they fight: every 3 s each man standing fells one of the other side one time
    in four (by the seed). A squad down to 2 men falls back to its boat or its bridge by itself.
  - **Nobody is gone for good.** Her fallen are back at their barracks, and the squad is whole and ready
    300 s of play later, free. A garrison's fallen stand again after 600 s.
  - A ship's gun in reach of a garrison with no iron between fells one man a hit.
- **Sized by test** (300 seeds, no hands): two `spears` beat 16 men behind a timber gate four times in
  five and lose to 20 three times in five; with `ladders` beside them they beat 20 three times in five;
  three squads over the bridge beat the Iron Wall's men three times in five. Change only the "one time in
  four" to get there and say the number.
- **Scenes**: `squads-fort` (two cogs off the Red Sails' fort, `spears` aboard each and `ladders` aboard
  one; its garrison 16, timber), `squads-bridge` (three squads on an islet, a bridge to the open back of
  an iron-walled garrison of 20), `barracks` remade (5,000 gold, a barracks, nothing trained).
- **Lines** in nine languages: each kind's name and "{name} · {n} gold", "March here", "Storm the gate",
  "The gate is down.", "They fall back to the boats.", "The fort is yours."; **tests** beside every file.
- Targeted tests pass (`src/life/lights/fighting`, `src/empire/lights/fighting`), typecheck and eslint
  clean on your files, the Free build line unchanged.

## Yours to touch
New: `src/life/lights/fighting/squads/**` (no `.show.ts`). `src/empire/lights/fighting/` (`rules.ts`,
`war.ts`, `tuning.ts`, tests); the line for `claimGarrison` in `shared/context.ts`.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/fighting.md` above the rule. Orders 06a's and 07a's
Results. `src/life/lights/battle/landing.ts` (the old landing: what to keep of it is yours to say).

## Not in this order
Drawings, the barracks' pills, pictures (09b). The Red Fort and the Iron Wall themselves (Lighthouses).

## Result   (the builder fills this in, then stops)
Say first: `claimGarrison`'s shape and the lines Lighthouses 6 and 7 write.

**`claimGarrison`** (on the context, put there by `installFighting` before any content installs, as `claimStone`
is; `src/life/lights/fighting/squads/garrisons.ts`):

    ctx.claimGarrison(id: string, where: { x, z }, men: number, wall: 'none' | 'timber' | 'iron',
                      gate: { x, z, open?: true } | null): void

`where` is the men's place, `gate` the way in: a gate to break (shut), `{ x, z, open: true }` for a wall's open
side, null for no way in but over a timber wall (ladders only). Claims are made again every load, in the
content's install; what happened (the fallen and when, the gate, beaten) is saved in `s.content['@garrisons']`.
`garrisonBeaten(ctx, id)` (exported from `src/empire/lights/fighting/rules.ts`; `beaten` in garrisons.ts) answers,
false for an id nobody claimed.

Lighthouse 6, in its install (the gate and the beacon from the fort's site):

    ctx.claimGarrison('red-fort', site.beacon, 20, 'timber', { x: site.gate.x, z: site.gate.z });
    // its goal:
    ready: () => garrisonBeaten(ctx, 'red-fort'),

Lighthouse 7, in its install (`bridgeEnd` the square where the islet's bridge lands; iron everywhere else):

    ctx.claimGarrison('iron-wall', wall.middle, 20, 'iron', { x: bridgeEnd.x, z: bridgeEnd.z, open: true });
    ready: () => garrisonBeaten(ctx, 'iron-wall'),

**What was built** (commits 153d313f, 029dc604, bc18fb5e, 475daf79, ad1ae943, and this one):
- The slot: `src/life/lights/fighting/squads/<name>/<name>.rules.ts` → `defineSquad`, found by file name
  (`squads.ts`), a README. `spears` (2,000, 8, 120 s; 8 men; `first`), `ladders` (1,200, 6, 90 s; 6 men, over
  10 s, opens 10 s), `archers` (1,500, 6, 90 s; 6 men, reach 4). The Empire's `train(key)` names no kind (it
  trains the first); `ground.train(key, kind)` trains any. A kind is saved in `s.content['@squads']` only when
  it is not spears, so old saves are spears and a spears-only town saves as before (squads.test.ts: one trained,
  one 30 s into training, load and mean the same).
- The ground fight: `squads/ground.rules.ts` (`defineRules('ground')`, numbers `GROUND`; a pure `groundStep`
  used by the tick and the sizing). The api takes the fleet's shape: `pick/add/all/drop/picked`, `marchTo(x, z)`,
  `storm(garrison)`; also `cross(squad, x, z)` (over a bridge), `blast(power, x, z)`, `gunHit(garrison, x, z)`,
  `way(fn)`, `lay(...)` (a scene's garrison), `kinds/canTrain/train/kindOf/mending/homePieces`, `told`.
  Squads ashore come from 06a's `landed`.
- Her side strikes first in each volley (she comes on). Without it no change of the one number gives both
  "16 v 16 wins" and "16 v 20 loses".
- Archers at home is **a new defence folder**, `src/life/lights/fighting/defences/archers-home/`, riding an
  `archers` piece, through one new, optional bell field in `defence.ts`, `throws` (seconds; within `around`),
  and an optional `thrown` list in `defend`'s answer, present only when a defence throws. 07a's tests are
  untouched and pass. Spears at home is still the `squad` defence on a `barracks` piece.

**Sizing** (ground.sizing.test.ts, 300 seeds, no hands): the one number, "one time in four", is now
**two times in five** (`GROUND.fells` 0.25 → 0.4). Win rates: two spears v 16 behind timber 0.83 (≥ 0.8);
two spears v 20 0.33 (≤ 0.4); two spears with ladders v 20 0.97 (≥ 0.6); spears, spears, archers over a bridge
v the Iron Wall's 20 0.95 (≥ 0.6).

**Not done / left to others**
- The bridge in `squads-bridge` is not laid: the squads are set ashore at a bridge's end (`cross`) and the iron
  garrison stands 12 columns on. The scene `barracks` id is src/app's (pieces5.ts); the remake is
  `squads-barracks`.

**Asks**
- Life/shell: hand `defencesOf` the pieces from `ground.homePieces(at)` instead of one `barracks` piece per
  squad, or archers at home also march as spears.
- Shell: call `ground.blast(power, x, z)` where a Bomb or the Big One falls (the Empire's `usePower` takes no
  place), `ground.gunHit(garrison, x, z)` when a ship's ball lands on a garrison, and `ground.way(fn)` with the
  settlers' way-finding (the rules fall back to their own over land and bridge squares).
- 09b: draw `troops()`, `garrisons()` and `told`, with the lines `ground.*` and `<kind>.name/price`.
- App owner: point the old `barracks` scene at `squads-barracks`, or drop it.

## Director's notes (2026-12-13, before the start)
- 06a, 07a and 08a have merged. Squads at home are a defence already: `src/life/lights/fighting/defences/squad/`
  (07a's slot, `defend(plan, defences, seed)` gathers them). `spears` at the bell goes through that folder
  and changes no outcome; `archers` at home is a new defence folder or a part of the squad's own rules
  that the defences' slot reads: say which, and keep 07a's sizing tests passing untouched.
- 08a's powers are found by name (`src/life/lights/fighting/powers/`); "a Bomb or the Big One breaks a
  timber gate at once" asks them by their names through the powers' rules, as `broken` does for stone.
  A ship's gun felling a garrison's man reads the gun through `gun.rules.ts`'s exports (08a kept them).
- A squad's orders take 06a's shape (`src/life/lights/fighting/fleet/`): the same pick, the same word.
- The old expedition and chapter 6's ending stay until 06b, this order's seen half and Lighthouse 6 are
  in: `src/empire/lights/sim.test.ts` and `war.test.ts` must pass, `ASSAULT` stays exported, and
  `src/life/lights/battle/landing.ts` is read, not removed.
- An old save with a trained squad, and one with a squad training, must load and mean the same: a test.
- Nobody else is in Fighting's files now. Home 04b and 05d are in `src/life/lights/opening/**`,
  `shore/**`, `src/ui/lights/guide/**`, `src/render/**`: stay out of them.

## Director's notes (after the merge)
- Merged as it stands (`9e85d054`). On the trunk: the squads, defences, `src/empire/lights/fighting` and
  `sim.test.ts` pass (23 files, 130 tests), typecheck and eslint clean, the Free build line unchanged.
- Ruled: the two added fields in `defence.ts` (`throws`, `thrown`) stand; it only adds. "Two times in
  five" with her side striking first in a volley stands: the four sizings hold over 300 seeds.
- Routed to 09b (the drawing): draw `troops()`, `garrisons()` and `told`; call `ground.blast(power, x, z)`
  where a Bomb or the Big One falls and `ground.gunHit(garrison, x, z)` where a ship's ball lands; hand in
  the settlers' way-finding with `ground.way(fn)`; retire the old `barracks` scene in `src/app` in favour
  of `squads-barracks`. Routed to 03b or 04b (whichever calls `defencesOf` in play): hand it the pieces
  from `ground.homePieces(at)` so archers at home throw instead of marching.
- Lighthouses: `ctx.claimGarrison(id, {x, z}, men, 'none'|'timber'|'iron', gate)` and
  `garrisonBeaten(ctx, id)` are written into `areas/lighthouses.md` for 6 (the Red Fort, 20 men, timber,
  a shut gate) and 7 (the Iron Wall, 20 men, iron, the open side at the bridge's end). Lighthouse 7 lays
  the real bridge that `squads-bridge` stands in for.
- Fighting's rules are whole. Nothing of 03a to 09a is drawn: the drawing orders go one at a time as a
  browser frees, after Sea 10 (05b first: it needs the helm's new view).
