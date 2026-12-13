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

Seen in the built game at 1440 × 900, seeds 7 and 1, with no page error in any run. Pictures are in
`.context/home-05d/` of the worktree `wt-studio-morning` (a `-s1` at the end of a name is seed 1).

### Done

1. **The morning note.** Holds. While the promised boat lies at anchor the guide says "The boat is here. They
   will come ashore when there is a roof for them." (`promised.line('promised.waits')`); once a House is set
   down nothing is said of boats while she lands; "No empty homes, so no boat comes" never came up on either
   seed. After her people are ashore, for the rest of that morning, an empty-homes note says "They have a roof
   now. More House blocks bring more boats." (new line `promised.more`, nine languages). With no promise the
   guide is as it was. Seen: `d-morning.png`, `d-ashore.png`, `d-ashore-kept.png` (and `-s1`). Tests:
   `src/ui/lights/guide/steps.test.ts`, "the first morning told (Home 05d)".
2. **The right note in `ready=dusk`.** Holds. One roof up and the House not in hand, at dusk: "Dusk. Once it
   is dark, the fire will want feeding." (new line `first-steps.dusk`, nine languages), then "Night falls. Tap
   a spar to feed the fire." "Pick up the House again." is kept for when it is truly next. Seen:
   `d-dusk-note.png`, `d-dusk-night.png` (and `-s1`). `ready=almanac` was checked and left alone: its sky is
   the afternoon before the first night (day, phase 0.52, night not begun), so "The roof is up. Night is
   coming" is true there (`d-open-almanac.png`). Tests: `steps.test.ts`, "the first evening (Home 05d)".
3. **The grass stays green at the half.** Holds. One multiply cannot keep grass green and sand apricot, so at
   the half-way stops of the Empire's dusk and dawn green things take a share of the light of their own
   (`leaf` on the APRICOT stop in `src/render/grade.ts`, `uLeaf` inside `LIGHT_MIST` in the composite shader;
   `gradeColor` has the same arithmetic). First and last steps are as they were; Free build's keys have no
   `leaf`. Seen: `d-dusk-2.png`, `d-dawn-2.png` (and `-s1`): green grass under gold light, apricot sand, a
   rose edge to the sea. Test: `src/life/lights/shore/night.test.ts`, "Home 05d: at the half of dawn and of
   dusk…"; `warmlight.test.ts` and `grade.test.ts` pass.
4. **One look for firelight.** Holds on sand, a shade yellower than the fire where a door's pool lies on
   grass (seed 1). Which: the page's oval retinted and feathered, not a third warm light (slots 0 and 1 and
   the shader's loop are untouched). The two gradients in `src/ui/lights/firelight.ts` are now made from the
   fire's own curve (1 − smoothstep, to the power 1.2, level at the edge) and its turn of colour (amber by
   the door, rose where it gives out), fourteen stops. What a frame costs: nothing new; the same two blended
   layers per door as before, at most fourteen doors, and nothing added to the shader. Not measured with a
   clock. Seen: `d-door.png`, `d-door-close.png` (and `-s1`); the hot yellow patch with an edge that 05b's night pictures show by the house is gone
   (my own picture of it from before the change was overwritten by the retake). Test:
   `src/ui/lights/firelight.test.ts`.
5. **The promise is kept through a reload.** Holds, in a real saved Empire (`/?empire=1&seed=7`): the storm,
   a House by a real click, the night, three spars, the page reloaded: the lantern is out there and the note
   is the same (`d-reload-night-before.png`, `d-reload-night.png`); on to the morning, reloaded: the boat at
   anchor and "The boat is here…" (`d-reload-morning-before.png`, `d-reload-morning.png`). Kept in the content
   bag `promised` (`src/life/lights/shore/promised.rules.ts`), no new top-level field. Tests:
   `src/life/lights/shore/promised.test.ts` (reopened in the night and in the morning; an old save with no bag
   loads and means the same; an old night save with three spars burnt is promised on its first tick; broken
   bags never throw).
6. **The plot's chip says what it pays.** Holds. The chip reads "Park" and, with the Block's icon, "+3
   Blocks"; the sheet keeps "+2 Blocks". The number is the sheet's own (`paysOf`) through `plotPays`, which
   is `Math.ceil(n × PENCIL.bonus)` from the rules' tuning; the words are the sheet's existing line
   `almanac.pay` (already in nine languages), so no new line. Seen: `d-chip.png`, `d-chip-close.png`,
   `d-chip-sheet.png` (and `-s1`). Test: `src/ui/lights/almanac.test.ts`, "what the pencilled plot's chip says
   it pays".
7. **The opening's browser test tells the truth.** Holds: `tools/turn.sh gpu npx vitest run --project e2e
   src/ui/lights/lights.e2e.test.ts`, wide screen and phone, 2 of 2. It now waits out the storm (the film
   hides the interface by `visibility`), then expects: no goal yet, no goal line and no count, the guide's
   note, a House in hand, 6 Blocks, the sky running at dawn or day; after a real click or tap, one house
   more, the block spent, and only then the goal said.
8. **The two slow morning frames.** Found, not mended: both are one step of the `harbour` system
   (`src/life/ships/harbour.system.ts`, the ships under way), 97 ms at sky 455 s and 41 ms at sky 469 s in a
   watch of the dawn on seed 7 (`ready=night`, three spars), every other frame's life 1 to 3 ms. Found with a
   probe in `src/life/runtime.ts` that named each system step over 8 ms; the probe is taken out again. Not in
   my files, and shared with Free build. See Asks.

### Not done, or weaker than asked

- Item 4: the door's pool on grass is a little yellower than the fire's light on the same grass (the page's
  oval lifts whatever is under it; the fire's light in the shader draws greens toward gold). A third warm
  light would be exact; it needs `WARM_LIGHTS` raised and one more turn of the shader's loop for every door.
- Item 4's frame cost was reasoned, not measured.
- Item 8 is traced to the system, not to the line inside the harbour's step.
- On seed 7 "They have a roof now…" did not come up in 35 s after the people landed (the House stayed in
  hand, so another note had the say); on seed 1 it came 29 s after.

### Changes outside my list

- `src/ui/lights/guide/index.ts`: two facts for the steps (`promised`, `dusk`) and the small `promisedNow`
  that reads the rules' phase beside the drawn boat.
- `src/render/index.ts`: two lines (the `uLeaf` uniform and its set from the grade).
- `src/ui/lights/index.ts`: one line and an import (the chip is handed `plotPaysOf`).
- `src/render/warmlight.test.ts`: the walk over the `LIGHT_MIST` lines also allows `uLeaf`.

### Tests run

Targeted unit tests (`src/life/lights/shore`, `src/ui/lights`, `src/render/grade.test.ts`,
`src/render/warmlight.test.ts`, `src/life/lights/settlers.test.ts`): 25 files, 238 tests, all pass. The
browser test `src/ui/lights/lights.e2e.test.ts`: 2 of 2. Typecheck clean. eslint clean on every changed
`.ts` file. Free build's line prints `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.

### Traps

- The second spar's survivor is counted in with no boat of the rules' own (`s.sail` stays empty), so the
  promise is marked sent on `night.survivorOwed` turning off as well as on a sail; the guide reads 'landing'
  from the drawn boat (`promisedOn`), not from the rules alone.
- A prepared scene (`?empire=new&ready=…`) is a throwaway: a reload starts it again. Only `?empire=1` saves.
- A fresh Empire now opens at the start of dawn after the storm film; a browser test that samples the first
  frames sees the interface before the film hides it (later on a phone).
- `gradeColor` and the composite shader's grade lines must change together (the `leaf` share included).

### Asks

1. Sea, or whoever owns `src/life/ships/**`: the `harbour` system's step takes 97 ms and 41 ms once each in
   the first dawn (sky 455 s and 469 s on seed 7), most likely a ship's visit beginning (its body built or
   its way worked out in one step). Spread it or build it ahead.
2. Home, a later order: if the doors' light must match on grass exactly, make it a warm light in the shader.

## Director's notes (after the merge)
- Merged as it stands (`969eeea8`). Seen by me on the trunk's preview: `ready=dusk` says "Dusk. Once it is
  dark, the fire will want feeding." over green grass (`.context/director/trunk-dusk2.png`); the agent's
  morning, dusk and dawn pictures opened and right. The opening's browser test passes against 04b's storm.
- Routed: the `harbour` step's two slow frames at the first dawn go into Platform's stalls order with the
  ship setting out, the scene opening and the hulk sinking. The door's light on grass a shade yellower
  than the fire is left as it is: not worth a third warm light until Derek remarks on it.
- Not seen by anyone yet: "They have a roof now…" within 35 s of the landing on seed 7. Home 06 checks it
  as its first step, since its guide steps follow that note.
