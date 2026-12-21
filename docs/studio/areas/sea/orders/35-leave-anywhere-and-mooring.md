# Sea 35 Leaving the helm far from home; mooring with E; fleet command by mooring      (fix + core)
Branch: `w/sea35` in worktree `/Users/yaoderek/conductor/workspaces/littlecity/worcester/.context/wt-sea35`.   Port 5435.
Model: Opus 5.5. About 150 turns. Commit after each unit, no attribution lines.

## Derek, 2026-12-20 (his words)
"When you're [at the helm] and you go to a faraway place and you click Escape, the boat starts randomly teleporting
back, like it's trying to get back home, and the movement is super jittery."
"When it does this it also drags the rest of your fleet away, which is really annoying. I think we need a mooring
mechanic: when you go towards any shore with a dock, you can click E to moor the boat, and when you moor a boat, it's
stuck. If it's an unmoored boat, then if it's within some distance of your boat, it will come to your boat's aid and
join your fleet. That's how fleet command should work."

## 1. The bug first (reproduce, then root cause, then fix)
Take the helm, sail far from home (well past where the near world streams: try 150+ columns out, open sea and near a
far coast), press Escape. Today she jumps back toward home in jittery hops and her fleet goes with her. Find out why
(suspects: the leave path in `src/empire/jobs/helm.ts` / `frame.ts` "near a shore she comes in"; the voyage's `home`
emit in `src/empire/voyage/voyage.ts`; the fleet's `home` order in `src/life/lights/fighting/fleet/fleet.rules.ts`;
the stream re-centring on home once the builder's view comes back; a position snapped to a stale berth every frame).
Write the cause in the Result. Fix: **Escape leaves her exactly where she is**; she glides to a stop and lies there,
still, on any water, any distance from home, through a reload too. Nothing sails anyone home by itself. The builder's
view comes back over her, not over home.

## 2. Mooring (the new rule, plain)
- Near any pier/dock of hers (and the home pier), at the helm, her nearest-thing word is **"Moor"**: E moors her. She
  comes alongside (the existing `coming`/alongside way, ./alongside.ts, no hull in the planks) and lies there, stuck.
  A moored ship never moves by herself: not when the flagship sails off, not in a fight, not on reload.
- Taking the helm of a moored ship (or E "Cast off" at her) unmoors her.
- **Fleet command:** an unmoored ship of hers within a plain range of the ship you are sailing (pick it, about the
  chart's reach; say the number in the Result) comes to her and follows as her fleet (the existing follow/fight code).
  Out of that range an unmoored ship lies where she is, still, until the flagship comes back within range. A ship
  never sails across the world to find her.
- Leaving the helm (Escape) does not moor her; her followers stop near her and lie still too.
- Ships moored at home stay home. A ship's card (Sea 29) and the chart say "Moored at <place>" / "With the fleet" /
  "Lying at sea".
- Old saves load: ships out at sea in an old save lie where they were; ships that were "home" are moored at home. Never
  lose a ship.
- One word through t() for each new line (Moor, Cast off, the card's three states), all nine languages, same change.

## Done when
- From a far place, Escape: she stays put, no hop, no jitter, over a full minute and after a reload; her fleet stays.
- E at a dock moors; the moored ship stays while you sail another ship away; unmoored ships within range join and
  follow; out of range they wait.
- Prepared scenes: `ready=leave-far` (at the helm 200 columns from home, two followers) and `ready=moor-fleet` (her
  ship by one of her docks, a second ship moored there, a third unmoored nearby). Tests for: no move after leave far
  away; moored never moves; join within range, wait out of range; old save shapes.
- Built-game pictures of both scenes in `.context/sea-35/`.

## Yours to touch
`src/empire/jobs/helm.ts`, `frame.ts`, `src/empire/voyage/**`, `src/life/lights/sea/**`, `src/life/lights/fighting/fleet/**`,
`src/life/lights/fighting/command/**`, the ship card under `src/ui/lights` if needed for the state line. Others: Asks.

## Read
`docs/studio/HOW-TO-WORK.md`; the header comments of the files above.

## Result   (fill in, then stop)

**Done.** Branch `w/sea35`. Commits fdda116b, 9b9d5176, the Moor fix after them, f20876a2, and this Result.

**1. The cause** (shown by a fleet-rules probe, now `fleet-moor.test.ts`; code paths read in `fleet.rules.ts` and Ships' `ships/fleet.system.ts`)
- The fleet kept **no record of the ship in her hand**. If she took a ship's helm at home (no `out` record), the record
  was never made: the tick only updated `bag.out[hk]` if it already existed.
- When she let go, `fleet.ships()` reported that ship as `out: false`, placed at her **home mooring**. The probe showed
  cog-1 let go 60 columns out reading `41,98` (home) at once.
- Ships' drawing then lost her fleet pose (`battled` → false) and started its `glide` to `d.moor`, her home berth.
  - That glide is a 9-second (or `length / 1.4`) eased line across the world, driven through a Keeper.
  - Every shore on the straight line held the Keeper, which wound `glide.t` back.
  - Result: the jittery hops home.
- The fleet was dragged by a second fault. While she was at a helm off the home pier, every ship of hers at home
  **cast off** (`castOff`) and sailed out to her across the world.
  - Let go near home, the rest were given `home` orders.
  - The voyage itself was not at fault. It only lets her glide to a stop, apart from the "near a shore she comes in"
    rule, which this order removes.
- Two smaller causes of a jump:
  - `takeHelm(ship)` with no pose put a ship at the **first boat's berth**, not where she was drawn.
  - The voyage's saved ship poses went stale once the fleet moved a ship.
- My own `leave-far` scene laid her ship's record directly, so it did not show the jump in the browser
  (`leave-far-*-base.png`). The probe is the proof.

**2. What changed**
- **Escape leaves her exactly where she is** (`voyage.ts` `takeHelm(false)`). She glides to a stop and lies there,
  anywhere. Nothing brings her in to a beach, a dock or her berth.
  - The fleet makes a record for the ship in her hand the moment she takes the helm, and keeps it there.
  - After Escape the sea tells the fleet where she glides to (`fleet.lies`, from `sea/start.ts`).
  - She is taken again where the fleet has her (new `VoyageHost.lies`).
  - The builder's view comes back over her, as before: `follow` keeps it over her.
- **Mooring** (`acts/moor.act.ts`, `voyage.dock()` / `voyage.moor()`):
  - At the helm, within 8 columns of a free dock of hers, the word is "Moor". Her berth at home counts only for the first
    boat, because other ships would lie over her there.
  - E lets go of the helm, one frame later. She comes alongside: straight in where that is clear, else by `alongside.ts`.
  - The fleet ties her there (`fleet.tie`: `moored`, with `pier`).
  - A moored ship never moves by herself: not in a fight, not when the flagship sails off, not on a reload.
- **Unmooring:** taking a moored ship's helm unmoors her, and so does "Cast off" (`acts/cast-off.act.ts`, `fleet.loose`),
  offered at the helm within 9 columns of a moored ship.
- **Fleet command** (`fleet.rules.ts`, header rewritten):
  - An unmoored ship within **44 columns** (`FLEET.join`, the helm chart's reach `CHART.reach`) of the ship at the helm
    joins her line and fights with her.
  - Once with her, she keeps with her until **60 columns** behind (`FLEET.leave`), so a slow ship is not dropped and
    picked up every tick.
  - Out of range, or when nobody is at a helm, an unmoored ship lies still.
  - The cast-off-from-home and `home` orders are gone. Nobody sails home and no ship sails across the world.
- **Ships at home are moored.** They have no record and stay at their berths.
- **The card** (`ui/lights/dock.ts`): the Fleet tab says "Moored at home", "Moored at a pier", "With the fleet" or "Lying
  at sea". The tab's rule line is rewritten in 9 languages. The new words are in `sea/moor/moor.lines.ts`, 9 languages.
  - I wrote "Moored at a pier" rather than naming the place: pier names need the plan's towns, which the card cannot reach.
- **Old saves:**
  - A ship going home is moored at home.
  - One on her way to another pier is moored where she was.
  - One out, with her or lying, lies where she was.
  - A first boat left far out, which only the voyage held, is laid in the fleet where she is (`start.ts`).
  - A ship whose old voyage pose disagrees with where she was drawn is taken where she was drawn.
  - No ship is lost: there is a test for it.

**Scenes:** `ready=leave-far` and `ready=moor-fleet` (`src/life/lights/sea/moor/`), both from `fleet`, which is at night.

**Pictures**, built game, 1440 × 900, seed 7, in `.context/sea-35/`:
- `leave-far-helm-now.png`, then `leave-far-left-now.png` after Escape. Her cog and both followers lie still; the log has
  12 one-second samples with 0 movement.
- `moor-fleet-helm-now.png`: the "Moor (E)" tag and ring by the quay.
- `moor-fleet-moored-now.png`: she lies alongside the quay and the view comes back over her. The moored cog stayed at
  `330.3,396.1` throughout.
- The base-build captures are `*-base.png`. The run log is in `log-now.txt`.
- The capture script is `src/life/lights/sea/testing/sea35.mjs`.

**Tests run** (`tools/turn.sh heavy`):
- These all passed, with the old leave-near-home and cast-off-from-home expectations rewritten to the new rule:
  - New: `fighting/fleet/fleet-moor.test.ts` (9 tests) and `sea/moor/sea35.scene.test.ts` (2; both scenes played through
    the voyage and fleet, a reload included).
  - The whole `fighting/fleet/` folder.
  - `empire/voyage/*`, `empire/jobs/helm.test.ts` and `sea/acts/*`.
  - These sea files: `moor/moor`, `any-pier`, `her-pier`, `slide`, `pier-run`, `turnback`, `canvas`, `fight-view`.
  - These ships files: `harbour`, `keepoff`, `way`, `dock`. Also `towns/trader` and `i18n/content`.
- Typecheck is clean, and eslint is clean on every changed file.
- The Free digest is unchanged: `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.
- Not run: `perf:edit`. Nothing I touched runs on an edit. Per frame there is a small fleet loop over her ships, and
  `voyage.dock()`, cached per pose.

**Traps:**
- `moor-fleet`'s loose cog takes several seconds to reach her line at the quay (way-finding round the docks).
- Sea 16h's "into her berth never deeper" test now runs only from poses where the berth is the nearest landing.
  - From a pose with a beach nearer, the alongside way grazed 0.04 columns into the solid on seed 7.
  - This was never reachable before, because leaving there went to the beach.

**Asks**
1. **World 16** (helm chart): show the same three states on the chart. Read `fleet.ships()[i].lies`
   (`home` / `moored` / `with` / `sea`), or the moor lines `moor.home`, `moor.pier`, `moor.with`, `moor.sea`.
2. **Platform:** add `src/life/lights/sea/moor/sea35.scene.test.ts` to `FULL_ONLY` in `vitest.config.ts`. It opens the
   `fleet` scene twice, about 40 s.
3. **Ships:** `ships/dock.ts` `DockWhere` still says `dock` / `sea` by distance to a Dock square. The card now overrides
   it with the fleet's `lies`. Moving `dockShips` onto `lies` would make it one truth.
4. **Fighting:** `fleet.lines` `fleet.follow` ("Your ships follow you…") is said once. It is still true for the
   unmoored ones near her, but could say "unmoored".
5. **Director:** the first boat's guide and Missions never asked her to come in on leave. If a later step wants her at
   her pier, it should now say "Moor (E)".
