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
