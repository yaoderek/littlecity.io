# Slice 01b One thing on screen: no wish bubbles, no clutter, the camera on wonders, wonders over the mist   (core)
Model: Opus   Branch: studio/slice/01b-one-thing   From: lights/main (Slice 01 merged)
Browser: yes, one, port 5377. World 03 runs beside on 5375 and owns `src/world/big/` and `src/life/lights/wonders/`.
About 130 turns, stop at 150.

## Why
Read `docs/studio/STUDIO.md` section 0, `docs/studio/FIRST-PRINCIPLES.md`, and Slice 01's order and Result
(`01-sail-to-a-wonder-and-light-it.md`: items 2 to 5 are yours). Its `lit.png` shows the problem: lighting a lamp, the
screen also holds a chapter card, a "Found!" card, a goal card, "Drawing your town" over a pencil sketch, "From its
store" and the keys' line over the build bar. Derek: "everything is confusing nothing makes sense".

## Build, in this order
1. **No wish bubbles** (Slice 01 item 3, as written there).
2. **One thing on screen.** At any moment at most one card or line asks for attention; the rest wait or go. The
   chapter cards go (the logbook keeps the goal). "Found!" and the goal card don't stack with anything. The keys'
   line never lies over the build bar. Nothing pencil-drawn appears unless she asked for it. Make `lit.png` again:
   the lit lamp and one line.
3. **The camera near a wonder** (Slice 01 item 4).
4. **Wonders over the mist** (Slice 01 item 5), and the seen-but-unlit place lost in mist (Slice 01's Asks: the
   lighthouse named by the tag must be visible).
5. **The wonders' lights start dark**, lit with E for gold, priced growing outward (Slice 01 item 2; its plan is in
   its Result).

## Done when
Pictures at 1440 × 900 in `.context/slice-01b/`, every one opened: `town.png` (the first town, no bubbles, no
stacked cards), `lit.png`, `light-e.png` (the lighthouse visible beside its tag), `tree-helm.png` (the whole tree),
`home-far.png` (wonders over the mist from home). Under Result: every icon or card still shown in the first ten
minutes and what a click on it does. Targeted tests, eslint on your files, every-scene by seed (7, 1, 12, 23) for the
scenes you touch, Free line unchanged, nine languages for anything said. A commit after each line.

## Asks

- **Her boat and number 2 are lost in mist at the helm in `ready=light-it`** (found, not fixed). The field's mask
  reads 1 (seen) at her boat and all round number 2, yet the picture is whole cloud: a dark ring and a pale disc
  where she lies, the lighthouse's ring drawn on bare cloud, and its tag up at the horizon (`light-e.png`, the
  same by day in `light-e-day.png`, the same as the old build's `before-light-e.png`). So what the view draws
  (the uploaded seen channel, or the "tall" tone in `shaders/composite.ts` LIGHT_MIST) does not follow the mask
  there. In `ready=chain` her hull does not show at the helm either, under a brown smear of bank
  (`chain-look.png`). Whoever takes item 4 should start from the mask against the uploaded field. It is the
  mist renderer's (`src/render/mist.ts`, `shaders/composite.ts`), and the Look owner should know.
- **From home (the builder's view) no wonder can be seen at any zoom before the flat map takes over:** the
  nearest, the Sky Village at (104, 336), is about 240 columns from the fire at (77, 97). So "wonders over the
  mist from home" can only mean an eye (fly mode or the helm by home). From the helm near home the World Tree's
  top already stands over the mist (`chain-look.png`). Item 4 needs a decision on what "from home" shows.

## Result   (the builder fills this in, then stops)

**Done: items 1, 2 and 3.** One commit per line, on `studio/slice/01b-one-thing`:
- `53969ef6` **No wish bubbles.** The good's picture over a home's door, its tap, the guide's wish and answer
  notes (`wish`, `wish-answer`, `wish-goods`), the "asked" bubble and its door ring, the logbook's wish row and
  their lines are gone (`src/ui/lights/wanted.ts`, `wanted.css`, `guide/answer.ts` deleted). The rules' side
  (`wishes()`, `wishAnswer`) and the `wish` scene stay, so old saves and links load. Nothing was gated on a
  wish any more; the goods row in the logbook has no steps.
- `ceca96a5` **No chapter cards.** No step names a chapter (2 to 7) or stands its story line on the screen. The
  chapter-3 Flag boat note is gone too. The logbook keeps the goal.
- `58981068` **One thing on screen.** `ONE_THING` in `src/ui/lights/index.ts` puts what asks for attention in
  order: a passing toast, a find or Discovery note ("Found!"), the line under the count, the guide's note, and
  the goal line. The first one showing wins; the rest wait (`.lc-waits`, `visibility: hidden`, their own time
  running on), so the goal card and "Found!" never stack with anything. **Nothing pencil-drawn by itself:** after
  a Discovery no next plot is pencilled (`pencil.system.ts`). Only the almanac or the logbook pencils one.
  **The keys line** wraps in the room left of the build bar (`fitKeys`) and never lies over it.
- `2e61d36a` **The camera near a wonder.** At the helm within `WONDER.reach` (90 columns of its edge) and looking
  toward it, the eye eases (0.7/s) back and down to 11 degrees behind her until the whole wonder and her ship
  share the picture. It looks at the wonder a little under half way up. As she sails off or looks away it eases
  back in. It holds the last wonder while it eases out, so it never snaps (`src/empire/jobs/helm.ts` `WONDER`,
  `HelmTarget.wonder` in `src/life/lights/sea/start.ts`).

**Not done (left for a fresh order):**
- Item 4, wonders over the mist, and the seen-but-unlit lighthouse visible: see Asks (the light-it mist does not
  follow the mask; from home no wonder is in view). `light-e.png` is retaken but still shows the tower in the
  mist, so its requirement is not met. `home-far.png` is not taken; `before-home-far.png` shows the builder's
  view from home at zoom 1.2: no wonder in frame.
- Item 5, the wonders' lights dark and lit with E for gold, priced outward: not started. Slice 01's plan stands:
  wonder beacon finds `wonder-<id>` at `plan.wonders[].light`, own reach, out of `lighthouseNext`, no beacon
  tower. It needs `src/world/big/no-throw/001-010` and `src/life/lights/opening/before.test.ts`.

**Pictures** (1440 x 900, built game, `vite build` and `vite preview` on 5377, `.context/slice-01b/shoot.mjs`), each
opened:
- `.context/slice-01b/town.png`: the first town with no wish bubbles. One card (the tutor's "Pick the Flag...") and
  the goal line waiting. Kept: the ripe bubbles, the "A barrel washed in" tag. Before: `before-town.png`.
- `.context/slice-01b/lit.png`: the lit lamp and one line ("From its store: 12 blocks"). No chapter card, no goal
  stacked; the keys wrap left of the bar. Before: `before-lit.png`.
- `.context/slice-01b/tree-helm.png`: from her helm off the World Tree, the whole tree and her boat.
- `.context/slice-01b/light-e.png`: the tag "Light it · 600 gold (E)". The tower is still in the mist (see Asks).

**Every icon or card still shown in the first ten minutes, and what a click on it does:**
- Ripe bubbles over trees and fields (logs, wheat, fruit): a click gathers them; they fly to the count.
- "A barrel washed in" (the tide's tag on the wet sand): one tap and what it held rises at once (a coin for its
  gold, a card for its blocks), and two people carry the piece up to where it is kept (`tide.show.ts`).
- E tags ("Take the helm", "Light it · N gold", "Need N gold"): E or a click does it; "Need" does nothing until
  the gold is there.
- The guide's note (bottom middle): read-only. It goes when she does what it says; it is the one thing on
  screen while it shows.
- The goal line (under the count, peeks when the goal moves): a click opens the logbook at the goal.
- "Found!" and Discovery notes: read-only, told once; they wait while a toast shows.
- Toasts ("From its store: 12 blocks"): read-only, gone in a few seconds.
- Top left: the menu, the almanac and the logbook, the map (compass) and home: each opens its panel or moves
  the view. Top right: undo and redo, the gold and gold-per-second pill, and people.
- The build bar: picks a piece to place. The keys line: read-only, the keys.

**Tests run** (via `tools/turn.sh heavy`):
- Targeted: `src/ui/lights/` (with guide/ and todo), `src/life/lights/shore/pencil`, `src/empire/jobs/helm.test.ts`
  (plus the new wonder-eye test: eases out, whole in view, no jump), `at-helm`, `app/ready/guide-kept`, `src/i18n`.
  All pass.
- every-scene shards 3 and 5 (which hold `wish`, `chapter-at-helm`, `light-it` and `world-tree`) for seeds 7, 1,
  12 and 23: all pass.
- Typecheck clean; eslint `--max-warnings 0` on every changed file.
- The Free line is unchanged before and after: `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.
- No new player text: every line removed was removed in all nine languages, and nothing was added.

**Traps:**
- The one-thing check reads opacity, so what waits is hidden with `visibility` only. Hiding it with opacity
  would make it flicker every frame.
- The helm's mouse look adds `TILT.lift` to the eye's height. Near a wonder that is eased out, or her ship falls
  out of the bottom of the frame.

