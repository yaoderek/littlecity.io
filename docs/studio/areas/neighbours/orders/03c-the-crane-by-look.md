# 03c the container crane left out of the look            (card; by eye)
Model: Opus   Branch: studio/neighbours/03c-the-crane-by-look   From: lights/main at the commit that says "Survivor towns grown as before"
Starts: when the browser is free. Browser: yes, one short look. About 60 turns: stop at 80 whatever is left, with the
Result written.

## Why
Derek saw a container crane in a survivor town; it does not belong after the lights went out. Neighbours 03 removed
it by growing survivor towns with `planTown(..., { noPorts: true })`. That changed the world itself: every landing's
fingerprint moved and, on seed 5, Home's beacon, so an old save would load into a different world. The director
reverted it (`src/life/lights/towns/grow.ts` calls plain `planTown` again). The crane must now go from the look
only. The world, its blocks and its plan stay exactly as they are.

## Done when
- In the Empire, no container crane is drawn in any survivor town, and nothing of the container port that reads as
  modern is either: its container stacks, and no cargo ship (L38-F's freighter) calls there. Its quay, piers and
  sheds stay as built; a bare quay is fine.
- Done in what is drawn and run (the dressing the Empire is handed, or the port system's spawning), only in the
  Empire. Find where the shell hands the town's dressing to the renderer and the life systems (start from
  `src/app/lights.ts` `dressed`, and `src/life/port/port.system.ts`, which spawns each `port-crane` actor's moving
  pieces and its yard). Filtering the Empire's dressing of `port-crane` actors and `port-stack` props is the
  likely shape; choose what is smallest.
- These pass unchanged, with no fixture re-taken: `src/world/big/no-throw/001-010.test.ts`,
  `src/life/lights/opening/before.test.ts`, `src/world/big/lighthouses.test.ts`. The Free digest line is unchanged.
- `src/life/lights/towns/no-crane.test.ts` (which tests `noPorts` on the town maker) is replaced by a test that the
  Empire's drawn dressing for seeds 7 and 12 has no `port-crane` actor. Remove the `noPorts` option from
  `src/townmaker/index.ts` if nothing else uses it.
- A picture, `.context/neighbours-03c/haverstock.png`: seed 7's first survivor town from the sea (`ready=hail`),
  with no crane where 03's pictures showed one.

## Yours to touch
The Empire's dressing hand-over or the port system's Empire switch, `src/life/lights/towns/no-crane.test.ts`,
`src/townmaker/index.ts` (only to remove `noPorts`).

## Not in this order
Anything that changes what `generateEmpireWorld` makes. Piers, berths, the hail.

## Result (the builder fills this in, then stops)
