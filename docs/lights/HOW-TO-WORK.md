# The Lights: how to work (every agent reads this first)

You are building **Little Empire: The lights went out**, a game mode of Little
City. Read, in order: the design
(`docs/superpowers/specs/2026-12-09-little-empire-lights-design.md`), the plan
(`docs/superpowers/plans/2026-12-09-little-empire-lights-swarm.md`, sections
1–4 and your row in 6), `docs/lights/CONTRACTS.md`, and
`docs/empire/HOW-TO-WORK.md` (the shared-Mac rules: your own worktree only,
commit every unit, never push, no sub-agents, typecheck and tests only through
`tools/turn.sh heavy`, browsers only through `tools/turn.sh gpu`, never the
whole suite, every player-facing line in all nine languages per
`docs/empire/glossary.md`).

What is different from the first Empire build:

- **One world.** No regions, no focus, no second game or life. If you find
  yourself adapting code under `src/empire/session/`, `src/render/sea/` region
  stitching or `src/fly/across.ts`, stop: that code is being retired.
- **Move quickly; Derek verifies by playing.** Prove logic with tests. Open a
  browser only for one look at something you drew (one short run at 1440×900).
  Do not play the game through, do not run long browser sweeps, do not wait in
  the browser queue for a check you can replace with a unit test.
- **Calm.** Nothing you add may flicker, pop, crawl or float about. If it
  moves, it moves smoothly for a reason.
- **It happens in the town or on the map**, never in a panel, except the small
  menus the design names (the shipyard's, the barracks', a town's card, the
  gold card).
- Keep a running note at the top of `docs/lights/requests/<you>.md` (done,
  next, numbers) so another owner can pick up in minutes.
