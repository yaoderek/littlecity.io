# 08a slots: ships' weapons and powers, by the rules            (core)
Model: Opus   Branch: studio/fighting/08a-guns-and-powers-rules   From: lights/main with 05a merged
Starts: when 05a has merged. May run beside 04a, 06a, 07a and any seen order. Browser: no. Seen half: 08b.

## What the player gets
Two more weapons to fit at the pier: a bow chaser that fires ahead when she is chasing, and a quick swivel
gun that cuts grapnels. Two more powers in Tools: a bank of fog to hide in, a great wave to throw ships
back. The Big One breaks stone, which opens the Sealed Light. After this, each new one is a small folder.

## Done when
- **The weapons' slot**: `src/life/lights/fighting/guns/<name>/<name>.rules.ts` default-exports
  `defineGun({...})`, found by file name: price, the craft it fits, reach, where it bears, the seconds to
  lay it tight, reload, what a hit does. 02a's act names no gun: for the foe that wears the ring it fires
  the fitted gun that bears, the longest reach first, and its word is that gun's. `guns/README.md`, 15 lines.
  - `long-gun`: 02a's gun, moved in unchanged (250 gold, the sides, reach 12, 2.0 s, reload 3.6 s).
  - `bow-chaser`: 150 gold (1.9 minutes of the town's gold at the Flag). Bears within 35° of her bow.
    Reach 9, 2.0 s to lay, reload 5.0 s, one hit.
  - `swivel`: 120 gold (1.5 minutes). Bears all round. Reach 5, 1.0 s to lay, reload 2.0 s; two hits count
    as one on a hull; one hit cuts grapnels at once and holds a boarder off for 10 s.
  The first boat carries the long gun and one other; a cog the same; a galleon all three. Each is fitted
  once, at the pier, as the long gun is.
- **The powers' slot**: `src/life/lights/fighting/powers/<name>/<name>.rules.ts` default-exports
  `definePower({...})`: price, the circle or line she marks, what it does to a foe and what to her own.
  `buyPower` and `usePower` name no power. Each bought makes the next of its kind 15% dearer, as today.
  - `lightning` 60, `bomb` 200, `big-one` 1,000: today's three, moved in unchanged, with one thing added:
    the Big One breaks stone. One new rule, `claimStone(id, where)`, and `broken(id)`: Lighthouse 9's
    folder claims its cap and asks `broken` in its `ready()`. Write those two lines in the Result.
  - `fog`: 150 gold (1.9 minutes). A circle of 8 columns on water, 30 s. No gun laid at a ship inside it
    draws tighter than wide, hers or a foe's; a longship inside it at the bell beaches 20 s later. It
    wrecks nothing: the one power that is safe over her own town.
  - `wave`: 400 gold (5.1 minutes; under 2 with a route). She drags a line on water, 16 columns at most.
    Every vessel within 2 columns of it, hers too, takes one hit and is carried 8 columns along it; a
    longship not yet beached is 20 s later. Where the line ends on her shore, Docks and Stalls within 2
    columns are ruins.
- **Scenes**: `gun-chase` (bow chaser fitted, a struck-at sloop running 8 columns ahead), `gun-swivel` (a
  sloop 2.5 columns off, grapnels thrown), `power-fog` and `power-wave` (the first raid's longship 30 s
  out, the power held), `power-stone` (a Big One held beside a claimed stone on a bare rock).
- **Lines** in nine languages; **a test** beside every entry: the bow chaser fires where the long gun
  cannot and never to her side; two swivel hits make one; grapnels cut; fog holds every ring wide; the
  wave's push never puts a vessel on land; the Big One breaks claimed stone and nothing else does; prices
  and the 15%.
- Targeted tests pass (`src/life/lights/fighting`, `src/life/lights/sea/acts`, `src/empire/lights/fighting`),
  typecheck and eslint clean on your files, the Free build line unchanged.

## Yours to touch
New: `src/life/lights/fighting/guns/**`, `src/life/lights/fighting/powers/**` (no `.show.ts`).
`gun.act.ts`, `gun.rules.ts`; `src/empire/lights/fighting/` (`rules.ts`, `tuning.ts`, `foes.ts`, tests);
the line for `claimStone` in `shared/context.ts`.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/fighting.md` above the rule. Orders 02a's and 05a's
Results. `src/empire/lights/fighting/rules.ts` (the powers' part).

## Not in this order
Drawings, the Tools tray, pictures (08b). The Sealed Light itself (Lighthouses). Weapons for foes.

## Result   (the builder fills this in, then stops)
Done, rules only, in four commits on `studio/fighting/08a-guns-and-powers-rules` (4ba7d71b, b21d4138, df53af6e,
53a0cb39). Free build unchanged: `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.

- Weapons: `guns/<name>/<name>.rules.ts` default-exports `defineGun` (guns/define.ts). `gun.rules.ts` finds them
  by glob and exports the same names as before plus `GUNS`; the act names no gun and says the firing gun's word.
  Long gun moved in unchanged (long-gun.test.ts, and every 02a-06a test still green). Bow chaser and swivel with
  tests (bow-chaser.test.ts: fires ahead where the long gun cannot, never to her side, fitting and carrying;
  swivel.test.ts: two hits make one, a hit on a grappling foe strikes at once so the duel cuts and holds it off).
- Powers: `powers/<name>/<name>.rules.ts` default-exports `definePower` (powers/define.ts); powers/powers.ts prices,
  buys and spends by name, 15% dearer each (powers.test.ts). Today's three moved in, saved where they always were,
  the Empire's `powers()/buyPower/usePower` unchanged. `ctx.claimStone` and `broken(ctx, id)` (re-exported from
  fighting/rules.ts); only the Big One breaks stone (powers.test.ts). Fog (fog.test.ts: every ring wide, hers and
  a foe's; longships 20 s late) and wave (wave.test.ts: strikes and carries 8, never onto land; ruins at its end).
- Scenes: gun-chase, gun-swivel, power-fog, power-wave, power-stone (guns/scenes.test.ts). READMEs in guns/ and
  powers/. Old save: src/empire/lights/fighting/weapons-old-save.test.ts.

Not done: nothing draws fog, the wave or the stone (08b); the tray cannot yet put fog or the wave down (08b, via
`contentOf(empire, powers)`); the raid's Big One is spent with no place, so in play it breaks no stone yet.

Asks:
- Lighthouse 9: in its install `ctx.claimStone('sealed', { x: place.x, z: place.z });` and in its goal
  `ready: () => broken(ctx, 'sealed'),` (`import { broken } from '@/empire/lights/fighting/rules'`).
- Raid (src/life/lights/raid/): spend the Big One through `contentOf(empire, powers).usePower('big-one', { x, z })`
  where it falls, so it breaks stone; apply a wave's `own` (carry and hit her vessels) and `ruins`.
- 07a (raid-plan): beach a longship `late(id, at)` seconds later (fog at the bell, a wave that caught it).
- Platform: widen `Power` in lights-api.ts to 'fog' | 'wave' only if the Empire's own drawer should list them.

## Director's notes (2026-12-13, before the start)
- Merged since this was written, all reading the gun: 02b (`sea/acts/gun.show.ts`, `foes/hulk/hulk.show.ts`),
  02c (`src/empire/lights/fighting/pier.ts`: `fit(lies)` and `unfit(lies)`, a gun is fitted only when she
  lies at her own berth), 05a (the duel, `take.act.ts`), 06a (`fleet/fleet.rules.ts`, `fleet.sea.ts`: a
  fleet ship fires the gun). Every one of them must still work untouched: if `gun.rules.ts` moves into
  `guns/long-gun/`, leave `gun.rules.ts` exporting the same names. Every new gun is fitted by the same
  `fit(lies)` rule. The shows are not yours; run their tests (`src/life/lights/sea/acts`, `fighting/foes`,
  `fighting/fleet`, `fighting/duel`).
- **07a runs beside you** in `src/empire/lights/fighting/`: it owns `raid-plan.ts`, `defence.ts`, `war.ts`
  and the raid and `DEFENCE`/`ASSAULT` parts of `rules.ts` and `tuning.ts`. You own the powers' and the
  gun's parts of `rules.ts` and `tuning.ts` and `foes.ts`. In the two shared files add and change only
  your own blocks, move nothing else, reformat nothing.
- The tray (`src/ui/lights/tray.ts`) and `src/life/lights/raid/**` call `buyPower` and `usePower`: their
  calls keep working as they are (same names, same arguments for today's three powers).
- Old saves: a save holding today's powers and a fitted gun loads and means the same. A test.

## Director's notes (after the merge)
- Merged as it stands (`8e272cd5`): typecheck and eslint clean, the Free build line unchanged. Nothing of
  it is seen yet; 08b draws fog, the wave and the stone and lets the tray put fog and the wave down.
- Routed. Lighthouse 9 (a card, after 08b): `ctx.claimStone('sealed', { x, z })` and `broken(ctx,
  'sealed')`. The raid spending the Big One with a place, and a wave's `own` and `ruins` applied: 03b (the
  raid seen), which owns `src/life/lights/raid/**` then. `late(id, at)` on a longship in the fog: 03b too,
  through 07a's plan. `Power` in `lights-api.ts` is not widened: the Empire's own drawer lists fog and
  the wave by `contentOf(empire, powers)` (08b).
- `sea/acts/README.md`'s gun section is out of date: Sea 10 brings it up (it is in the helm's files).
