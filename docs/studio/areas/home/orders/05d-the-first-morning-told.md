# 05d the first morning told, and the night's loose ends            (fix)
Model: Fable   Branch: studio/home/05d-the-first-morning-told   From: lights/main with Home 05b and 05c merged
Starts: now. May run beside 04b (it has `src/life/lights/opening/**`). Browser: yes. About 100 turns.

## What the player gets
The morning after her first night says what she is looking at: a boat at anchor, waiting for a roof. Dusk
and dawn keep the grass green under their gold. And the night survives a reload.

## What the director saw (the built preview at `ada7480b`, and `.context/home-05b/` in `wt-studio-night`)
- `b-morning.png`, `b-ashore.png`: the promised boat lies at anchor off the wreck and the note under it
  reads "No empty homes, so no boat comes. Add House blocks."
- `sheet-dusk.png` (second frame), `sheet-dawn-7.png` (second frame): the grass is khaki-brown at the half.
- `b-pool.png`: the door's light is a yellow oval laid on the page beside the fire's real amber light.
- `ready=dusk` says "Pick up the House again." all evening and all night.

## Done when
Seen in the built game at 1440 × 900, seeds 7 and 1, pictures in `.context/home-05d/`, in this order:
1. **The morning note.** While the promised boat lies at anchor the guide says the line 05b wrote
   (`promised.line('promised.waits')`, `src/life/lights/shore/promised.lines.ts`); while she is coming in
   to land it says nothing of boats; "No empty homes, so no boat comes" is never on screen on a morning a
   boat was promised. With no promise the guide is as it was. `d-morning.png`, `d-ashore.png`, and a test
   in `guide/steps.test.ts`.
2. **The right note in `ready=dusk`** (and on any evening with one roof up and the House not in hand): what
   the first evening wants of her, never "Pick up the House again." unless that is truly the next thing.
   Check `ready=almanac` too: the goal line of the first night must not stand over an afternoon after it.
3. **The grass stays green at the half.** At the middle step of dusk and of dawn the grass is green under
   gold light, the sand apricot, the sea's edge rose; no khaki, no brown. The first and last steps as they
   are now. `d-dusk-2.png`, `d-dawn-2.png` on both seeds, beside 05b's for comparison.
4. **One look for firelight.** The door's and windows' light on the ground at night is the fire's amber,
   soft-edged, falling off like the fire's light (a third warm light, or the page's oval retinted and
   feathered: say which and what a frame costs). `d-door.png`.
5. **The promise is kept through a reload.** A page reloaded on the promised morning has the boat at
   anchor and the same note; reloaded in the night after the third spar, the lantern is out there. Kept in
   the Empire's saved content bag (a `*.rules.ts` of its own, read so that a missing or broken bag never
   throws), never a new top-level field. A test that an old save with no bag loads and means the same.
6. **The plot's chip says what it pays.** The chip on a pencilled plot reads the name and "+3 Blocks"
   (what building it there pays, the pencil's bonus included, from the rules, not a number written
   twice); the sheet keeps "+2 Blocks". Nine languages if a new line is needed. `d-chip.png`.
7. **The opening's browser test tells the truth.** `src/ui/lights/lights.e2e.test.ts` fails on the trunk
   (`start.goal` null: it is older than the storm and the first roof's new rule). Bring it up to what the
   opening is now, wide screen and phone both passing: `tools/turn.sh gpu npx vitest run --project e2e
   src/ui/lights/lights.e2e.test.ts`.
8. **The two slow morning frames** (51 ms of life as chapter 2 opens at dawn; 103 ms near the middle of
   dawn): find what each is. Mend it if it lies in your files; if not, say whose it is and what it does.
- Targeted tests (`src/life/lights/shore`, `src/ui/lights`, `src/render/grade.test.ts`,
  `src/render/warmlight.test.ts`, `src/life/lights/settlers.test.ts`), typecheck and eslint on your files,
  the Free build line unchanged.

## Yours to touch
`src/ui/lights/guide/steps.ts` and its test and lines. `src/life/lights/shore/**`. The Empire's part of
`src/render/grade.ts`. `src/render/warmlight.ts` and the light's lines in the composite shader (slots 0
and 1 stay as they are: 04b's storm borrows slot 1 for her lantern). `src/ui/lights/firelight.ts`. The
chip in `src/life/lights/shore/pencil*` and `src/ui/lights/almanac*`. `src/ui/lights/lights.e2e.test.ts`.
Not `src/life/lights/opening/**` nor the film hooks in `landfall.system.ts` (04b's).

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/home.md` above its Log. Order 05b's Result and my notes
under it (`05b-the-night-and-the-morning-seen.md`), all of it. Order 05c's Result, the parts on the chip
and the notes. Platform 07's Result (the guide's rules).

## Not in this order
The storm (04b). New recipes; which recipes are offered (Home 06). A second night. Sound.
A script that taps a spar waits 16 s: a person carries it to the fire.
If at turn 80 items 1 to 3 are not in pictures, stop the rest and finish those.

## Result   (the builder fills this in, then stops)
