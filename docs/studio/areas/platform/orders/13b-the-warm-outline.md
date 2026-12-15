# 13b The warm outline: whatever can be acted on glows under the pointer, and under the helm's circle      (core)
Model: Opus   Branch: studio/platform/13b-the-warm-outline   From: lights/main with Platform 13 merged
Starts: now (13 merged as `5e366380`). Browser: yes, port 5360. Lighthouses 08b runs beside on 5363 and owns
`lighthouses/red-fort/`, `src/empire/jobs/helm.ts` and the squads' figure; 13c follows on 5361 when 08b is done (it
changes no `targets()`, no `TapTarget`, nothing under `src/render/`). About 130 turns: stop at 150.
Lines 1 and 2 come first.

The survey: `docs/studio/areas/platform/survey-every-word-in-the-world.md`, part C (everything that takes a click
today with no sign) and part D (how hover and pick work).

## Direction (Derek, 2026-12-14, his words)
"its pissing me off that its nonobvious what is actually interactable and whats not why even show text if i cant
click or interact it"

## The design (the director's, decided)
Everything in the world that can be acted on shows a warm outline and the hand cursor on hover; at the helm the
same when the centre circle is on it. Nothing that can't be acted on does. 13 gave the hand; this gives the glow.

1. **The render's hover pass.** In `src/render/index.ts`, beside the ghost preview (`setGhost` line 1517,
   `ghostScene` line 845, `ghostTarget()` line 690, `ghostComposite` line 673), add
   `setHover(h: { structures?: StructureId[]; handles?: InstanceHandle[]; meshes?: Object3D[] } | null): void` on
   the renderer's public face and on `LifeStage` (`src/life/api.ts:107`) as `stage.hover(h)`.
   - It draws those things' silhouettes into its own small target, made on the first non-null `setHover` and
     never before ("hover is a desktop thing; phones never pay"), and composites a 2 px outline in warm lamp
     gold (`#f2b45a` at 85 %, the lamp colour the lighthouse beams use if one is named in the palette: use that
     name) over the page, above the pencil, under the DOM.
   - The shader is made on first hover, never at load (the Windows two-target freeze: one target, one pass, no
     MRT). `null` releases nothing; it only stops drawing.
   - Free build never calls it, so the Free line does not move. Do not change `ghostComposite`'s output.
2. **Who has an outline.** `TapTarget` (`src/life/lights/taps.ts`) and the sea's act target type
   (`src/life/lights/sea/acts/` the `targets()` items) gain `outline?(): HoverSet`, where `HoverSet` is
   `setHover`'s argument. Each owner gives what it drew:
   - ripe bubbles and ground (`ripe.system.ts:490`, `shore/ground.system.ts:60`): the bubble's handle, the plot's structure;
   - the fire (`landfall.system.ts:1204`) and the fire square (`ui/lights/guide/index.ts:1116`): the fire's handles;
   - finds in town (`finds/finds.system.ts:1114`): the find's handles or structure;
   - her boat, the pier's casks and blocks (`sea/start.ts` `herTap`, `pierTap`): their handles;
   - her ships and yards (`ships/start.ts:249`): the ship's handles, the yard's structure;
   - the trader's cog and a met town (`ui/lights/index.ts:251`, `:640`): the cog's handles; a met town: none (its
     tag says it, row 30's replacement in 13d);
   - a Cannon in a raid (`raid/defence.system.ts:58`): the cannon's structure;
   - the storyteller (`storyteller.show.ts:287`), the tide's piece (`tide.show.ts:365`), hands (`ui/lights/spar-hand.ts`): their handles;
   - at the helm, every act target: the find, the foe's hull, the light, the pier, the town's pier, the prize.
   - `mistTap` (ground under mist) has **no** outline: it does nothing but say "Light it first".
3. **The town view.** `src/ui/lights/index.ts` `hover()` (13 made it set the hand) also calls
   `stage.hover(target?.outline?.() ?? null)`, only when it changed (compare by target). Off the canvas, a card
   open, a piece in hand, or the pointer leaving: `stage.hover(null)`.
4. **The helm.** With the pointer locked, every frame (in the helm's update in `sea/start.ts`, the place that
   computes `aimPoint()`), find what a click would take, in the order `helmClick` uses (`start.ts:570-616`): the
   ringed word, an offer's `ringBox` round the circle, an offer under the aim ray, `townTap` along the aim ray.
   That thing gets the outline, its tag the class `lc-act-hot` (13's style), and the centre circle a small hand
   mark at its lower right (a 12 px hand drawn in the circle's ink). Over open water (the gun would fire) nothing
   glows and no hand shows. With the pointer free (Esc), the town view's way holds: the OS hand over the thing.
   Refactor `helmClick` so the click and the glow use one function, `helmTaker(): HelmTaker | null`, so they can
   never disagree.

## Done when
1. In `storyteller`, `tide`, `ripe`, `fire-circle-town`, `hands` and `raid-red`: the pointer over the thing gives
   the hand and the warm outline; over bare ground, a house or a tree, nothing.
2. In `launch`, `harbour`, `gun`, `red-fort` and `relight`: at the helm, the circle on a find, a foe, the light or a
   pier glows it and shows the hand by the circle; the circle on water shows nothing; a click does exactly what
   glowed (try three).
3. A browser check with a fresh load: the hover target is not made before the first hover (count the renderer's
   render targets before and after), and nothing is made on a phone-sized touch load.
4. Pictures in `.context/platform-13b/`, at 1440×900: `town-glow.png` (the storyteller glowing under the hand),
   `ripe-glow.png`, `helm-glow.png` (the circle on a find, the find glowing, the small hand), `helm-water.png`
   (the circle on water: nothing).
5. A frame-time check on Derek's kind of screen (1440p at 1x): the hover pass costs under 0.5 ms a frame on the
   M-series GPU with one thing outlined; say the number.
6. Targeted tests: `src/render/` hover test (new), `src/life/lights/taps.test.ts`, `src/life/lights/sea/`, every-scene by
   seed for the ten scenes above, typecheck, eslint on your files, the Free line
   `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` unchanged.

## Yours to touch
`src/render/index.ts` (the hover pass, beside the ghost), `src/life/api.ts` (`hover` on `LifeStage`), its
implementation in the stage maker, `src/life/lights/taps.ts`, the act target type in `src/life/lights/sea/acts/`,
`src/life/lights/sea/start.ts` (`helmClick`, `helmTaker`, the helm's update), `src/ui/lights/index.ts` (`hover`), and
one `outline()` per owner listed in line 2. Not `lighthouses/red-fort/` or `src/empire/jobs/helm.ts` (Lighthouses 08b is
running; the fort's targets get their outline in 13d). `battle/` is deleted (06d).

What 13 built that you stand on (read its Result): `tapTargetAt(stage, ray)` in `taps.ts` is the one test the town
view's hand uses (`ui/lights/index.ts` near line 419); the hand follows the tap condition
`tray.state.idle || !isMischiefTool(item)`, not "nothing held" (the tray holds Auto by default): the glow follows
the same. Tags are `actTag` buttons (`src/life/lights/tag/tag.ts`), and `.lc-act-tag.lc-act-hot` already lifts a tag
(tag.css): set that class, do not restyle it. Tag lift is `top: -2px` because bubbles are placed by transform.

## Asks

## Result   (the builder fills this in, then stops)
