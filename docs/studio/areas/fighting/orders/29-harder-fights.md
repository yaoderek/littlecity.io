# Fighting 29 Harder fights      (core)
It takes the place of Fighting 22 (never begun). Read that order, then Fighting 23, 24, 26 and 27's Results.

## Derek
His answers on the board, 2026-12-17: the fights are **too easy** (three upgraded ships beat a Grey Court patrol and lose one; far towers
fall in about 45 s). 2026-12-23: "Harder fights". Earlier: enemies must be fair, and scale with her fleet.

## What the player gets
Every enemy but the kraken (Fighting 28 has it): Red Sails and raiders, Harpooners, the Grey Court, the Iron Fleet, towers and forts, sea
beasts, the wonder fights already made. **Harder because they fight better, before they are given more hits**: they close, flank, turn
their side to her, fall back hurt, cover each other, lead their shots. Then sturdier, and more of them. No bullet sponges.
- A careless captain loses; a good one with the right ships and fittings wins. Each foe has one clear way to be beaten.
- Every tier wants a better fleet than the last. The first raider and the first tower near home stay fair for a first boat with its gun.
- Every blow is seen coming and can be sailed out of with W, S, A and D from the new view.
- Losing sets her back but never ends the game or takes the town.
Play each fight many times, in rules-only simulations and at the helm, with a weak, a fit and a strong fleet: give a table of wins,
losses and seconds, before and after.

Also from the same answers, small: the orchard in the Empire is 4 trees (the Free game keeps 6), and the reticle is bigger and bolder than
the gun's true spread. Check first whether either is done already.

## Yours
`src/life/lights/fighting/**` but `kraken/`, the foes' numbers, the towers. Name every number you changed. Scene `hard-fight`: her fit fleet
against the fight you are proudest of.

## Rules
Follow `docs/studio/WAVE-2026-12-22.md` (model Opus 5.6; the queue; pictures at full size; nine languages; the Free digest stays
`a3a8703fb59950ff03cc9336e7dadfab8110c48a`; `tools/free-graph.test.ts` passes; old saves load). Before you report, start the
Free game and the Empire through the dev server (`node tools/starts.mjs <a free port>`): no page errors. Five agents work side by side now:
stay in your own files as far as you can, and name in your Result every shared file you changed.
The helm's view is new since 2026-12-23 (`src/empire/jobs/helm.ts`): the eye about 52 degrees up, down to the horizon as the mouse goes up.
Judge everything at sea from that view. W sails, S backs, A/D steer; the mouse only looks and aims. Do not change that.
Speed was hard won: 60 frames a second at 2560x1440. No allocation every frame, far things sleep; measure your scene before and after.
