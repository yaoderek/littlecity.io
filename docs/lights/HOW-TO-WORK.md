> **Superseded 2026-12-13.** Agents now read `docs/studio/HOW-TO-WORK.md` and nothing in this folder unless a
> work order names it. The "Prepared scenes" section below still describes how scenes are made.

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

## Prepared scenes

Derek tries every mechanic by playing, and he will not play ten minutes to reach it. **Your work is not done
until a prepared scene shows it**: `?empire=new&ready=<scene>` opens a throwaway empire already set up, in
daylight unless the scene says otherwise, the camera on the thing to look at, and it plays on normally from
there. `?empire=scenes` lists them as links (dev only, never linked from the game). `&seed=N` (default 7),
`&at=day|dusk|night|dawn`, `&season=` and `&weather=` work with every scene.

To add one (`src/app/lights-ready.ts`, `docs/lights/requests/ready.md`):

1. Add an entry to `SCENES`: its id, name, and one line on what is seen in the first ten seconds.
2. Make it in `readyScene` from the nearest existing scene (`night`, `town`, `chapter3`), the honest way: real
   edits through the `Stage`'s builder (pieces of `TOWN`, or your own), the rules' real calls (`see` through
   `st.look()`, `st.tick()` with the sky, `buySpecial`, `feedFire`, `gather`, `jobPaid`, `found`…). Write a
   snapshot field directly only when no call can make it, and say so in a `WRITTEN` comment and in `ready.md`.
3. Add a test in `src/app/lights-ready.test.ts` that opens it as the shell does (`open()`: `runLights` over
   the boot) and asserts what its line promises. When rules change and a scene test fails, mend the scene.
4. One look in the browser (`.context/ready/look.mjs <scene>` through `tools/turn.sh gpu`): the thing to
   look at in the middle of the picture, no console errors.
