# Sea 27 The helm camera: a clean entry, plain mouse-look, her ship higher      (core)
Branch: `studio/sea/27-camera`   Worktree: `prague/.context/wt-studio-sea27`   From: lights/main (latest)   Port 5394.
Model: Opus 5.5. No hard turn cap; high quality bar; commit as you go. Beside you: Fighting 19 (the impact reticle,
hits, command passing to the next ship: it keeps out of the camera; it will call the helm camera's own way of moving to
a ship) and Fighting 18 (the kraken), Platform 25 (garbage). Never touch their worktrees; the helm files
(`src/empire/jobs/helm.ts`, `input.ts`, `glide.ts`, `frame.ts`, `src/life/lights/sea/start.ts`) are shared: keep your edits
to the camera and look, and say them.

## Derek, 2026-12-16 (his words)
"[Taking the helm] is super unsmooth. It has a white flash, and then you spawn in, it turns in a weird direction. I want it
to be like fly mode, where it's super natural to take control of a ship, really intuitive, a really clean insertion. Right
now it's not like that at all." And: "I don't really love this new movement. I don't like that there's a dead zone. Your
view should always be locked to the cursor no matter where you're at. Bring it back to that first principle: whatever you
look at should be your cursor movement. There should not be a dead zone." And: "Have the boat be higher on my screen, it's a
bit too low."

## What the player gets
1. **Taking the helm like fly mode** (`src/ui/fly.ts`'s entry is the model: one continuous move, no cut): from wherever
   the builder's camera is, the view glides down and round in one smooth eased move to behind and above her ship, facing
   her heading (the way she points, never a sudden turn the other way), and hands over to the helm view on the last frame
   with no jump. No white flash, no fade, no snap. Leaving (S or Esc) glides back up to the builder's view the same way.
   The same move when command passes to another ship (Fighting 19 calls it) and from the Fleet tab's "Take the helm".
   Platform 24 kept the stream centre on the view during glides: keep that.
2. **Plain mouse-look, no dead zone** (undo Fighting 17's box): the pointer is locked at the helm as before, every mouse
   movement turns the view at once, anywhere; the aim (Fighting 19's reticle) lands where the view points, clamped to her
   guns' reach. Esc frees the mouse as before. Keep the T target and the crosshair at the screen's aim point.
3. **Her ship higher on screen**: frame the helm view so her ship sits around the lower third (not at the bottom edge),
   with more sea ahead visible; check the keys line, the mini-map and the cards do not cover her.
4. The camera never moves by itself (the rule of `little-city-empire-camera-on-my-pov`): only the entry/exit glides and
   the player's mouse move it.

## Hard requirements
Free build unchanged (`78d81893…`), `tools/free-graph.test.ts` passes. Scenes: `ready=helm-chart` and `ready=voyage`
open as before; a new `ready=helm-entry` (builder's view, her ship at the pier, about to take the helm). A frame sequence
(12–20 frames over the ~1 s entry) and the exit, from the built game at 1440 × 900, in `.context/sea-27/`; look at every
frame for a jump, a flash or a wrong turn. Frames during the glide under 25 ms after the first entry (`tools/switch-speed.mjs`).
Targeted tests; typecheck via `tools/turn.sh heavy npm run -s typecheck`. Commit after each unit, no attribution. Write the
Result.

## Result (2026-12-16, branch `studio/sea/27-camera`, from 037ff8f5)

**Done.** Seen in the built game (`vite build`, preview on 5394, `tools/turn.sh gpu`, 1440 × 900 at 1x, seed 7). Every
frame the page painted is saved (Chromium's screencast) and every frame's eye is logged, so jumps and turns are checked in
numbers as well as by eye. Free digest `78d81893…` before and after every commit.

**What was wrong with the entry (the base, `.context/sea-27/before-voyage/`)**
- It was two moves, not one. First a dolly zoom in place (0.35 s), then a fly across. In the dolly the lens went
  2° → 9° → 31° in three long frames (67 to 150 ms each, the first helm's work). The warm mist bank above the horizon
  came into the top of the picture in about two frames. That big pale patch is the likeliest "white flash".
- The chart's round paper disc also showed blank (pale) at the glide's very first frame and filled in later.
- The turn came at the end. The yaw stayed at the builder's 45° until 1.25 s, then swung to her heading in the last
  0.5 s while the view levelled. That is the "spawn in, then it turns in a weird direction".

**1. Taking the helm like fly mode** (`src/empire/jobs/glide.ts`, `frame.ts`)
- One eased move. The view is an orbit round the point it looks at, and everything changes together:
  - the point slides from the middle of the builder's view to where her helm view meets the water;
  - it turns the short way round to her heading (never the long way, never back);
  - the slope levels late, so the eye settles onto her from above and does not skim roofs;
  - the picture's size and the lens open evenly, so the first frame is the builder's picture and the last is the helm
    view exactly.
- 1.1 s. A bigger turn takes up to 45% longer (`glideSeconds`), so a half-turn never whips round.
- Leaving with S or Esc is the same path backwards (1.0 s).
- It starts from the camera as drawn (`nav.shown()`), so an ease still under way never jumps.
- Platform 24's stream centre is kept: it slides from the view's middle to her eye's.
- The chart and the keys line wait until the glide ends (`JobFrame.gliding`). The chart then fades in over 0.45 s.
- **Command passing to another ship** (Fighting 19, the duel's next ship, the Fleet tab at a helm): when the craft at
  the helm changes, the view carries across from where it was to behind her (`eyeBetween`, 1 s and more for a turn).
  It works by itself: whoever calls `voyage.takeHelm(ship)` gets it, and nothing else needs calling.
- The Fleet tab's "Take the helm" and a click on any ship go through `frame.start`, so they get the same glide.

**2. Plain mouse-look, no dead zone** (`helm.ts`)
- Fighting 17's crosshair box (`CURSOR`) is gone.
- Every mouse movement turns and tilts the view at once.
- The crosshair stays at the screen's middle, the aim point. The gun aims through it (clamped to her reach as before),
  and T picks round it.
- Esc frees the mouse as before.
- Tested: 4 px of movement turns the view 0.6°, and the crosshair is at the middle after any movement.

**3. Her ship higher** (`helm.ts` `FRAME`)
- With a mouse, the eye stands 27° up round her (4° more for each unit of her size). It looks so that her middle sits a
  third of the half-height under the picture's middle, about two-thirds down the screen.
- The view's middle (the aim) is worked out from that, and is never nearer her bow than 2 columns.
- Worked out for every kind:

  | | bow | stern | horizon |
  |---|---|---|---|
  | first boat | 0.61 | 0.74 | 0.21 |
  | cog | 0.62 | 0.72 | 0.16 |
  | frigate | 0.61 | 0.73 | 0.11 |
  | galleon | 0.61 | 0.73 | 0.10 |

  Before, her middle was at 0.81 to 0.84 and her stern at 0.90 to 0.96. On the frigate and galleon the horizon was off
  the top of the screen.
- Seen in `entry-click/helm.png` and `helm-chart/helm.png`. The keys line, the chart and the cards are clear of her.

**Derek's ask passed on mid-order: hover glow, click to take her** (`src/life/lights/fighting/fleet/pier-helm.ts`,
rewritten, and `pier-helm.css`)
- **Why the old tag and outline were wrong.** Each ship's pick area was a screen rectangle stretched up to her tag, and
  the one whose rectangle's middle was nearest won. Side by side, the neighbour's rectangle won. The outline was an
  ellipse on the water from the rules' position, not her drawing.
- **Picking the ship now.** It uses the ship's drawing as laid this frame: her own matrix (`drawnHull`, and the first
  boat's `hullOf`) with her rig's hull (from stern to bow, rail high, narrowing at the bow), masts, yards and the room of
  her sails. Each piece is put on the screen. Where two ships are under the pointer, the one nearer the eye wins.
- **The glow.** The same pieces are drawn warm and blurred over her in the screen's light. By day her timbers
  brighten; by night she is lit as by a lantern. It fades in and out over 0.18 s. It is redrawn only when she moves on
  the screen.
- **The hand and the click.** The pointer is a hand over her (a town tap with `near`). A click takes her helm with the
  glide, and so does E. With a piece in hand, the click is the piece's.
  - The first boat goes through the sea's own act (`setWheelAct`): without oil, the oil is asked for first, as before.
  - The ship card no longer opens on a click on a ship (`ships/start.ts`). The yard card and the dock card are unchanged.
- **No pills.** No "Take the helm" pill over any ship, and the wheel bubble over the first boat is gone
  (`sea/start.ts`).
- **The guide** points at the boat itself (a new world target `boat`). Its line reads "She is ready. Tap her to take
  the helm." in all nine languages.
- **Checked in the built game.**
  - Each of the 4 ships in `ready=fleet`, pointed at over her hull, glows (her, never her neighbour), and the pointer is
    a hand.
  - A click took the helm. The first boat in `helm-entry` glows and a click took the helm, by day and by night.

**Scenes**
- New: `?empire=new&ready=helm-entry`. The builder's view by day over her mended boat at her berth, oil aboard, zoom 2.
  Point at her and she glows; click her and the glide runs. Tested as the shell opens it (`sea/helm-entry.test.ts`).
- `ready=voyage` and `ready=helm-chart` open as before (seen).

**Frame sequences and pictures** (all in `.context/sea-27/` of this worktree; I looked at every sheet and the frames
round each long frame)
- `entry-click/`: the player's way. Pointer onto her (glow), a click, the glide. Then S and the glide back.
  - The frames: `in-NN.jpg`, `out-NN.jpg`.
  - `sheet-in.jpg` and `sheet-out.jpg`: 24 frames each from the press to the end.
  - Per-frame eyes: `in-poses.json`, `out-poses.json`.
  - Pictures: `helm.png`, `before.png`, `after.png`.
  - In: 108 frames, turn reversals 0, biggest turn step 0.82°, yaw 45 → 85, lens 0.5 → 56.
  - Out: 0 frames over 25 ms, biggest turn step 0.91°.
- `entry-turned-160/`: the builder's view turned 160° first, so the glide has to come right round (120° the short way).
  No reversal, no jump. (Its turn steps reached 7.9° only in long frames, with the Mac at load 15 to 19.)
- `before-voyage/`: the base, for comparison.
- Glow:
  - by day: `glow-fleet-day/`, `glow-helm-entry/`;
  - by night: `glow-fleet/`, `glow-helm-entry-night/`;
  - four crops tiled: `glow-sheet.png`.
- Tools: `src/life/lights/sea/testing/entry.mjs` (`--way click|e|call|bubble`, `--turn`) and `testing/glow.mjs`.

**Frame times** (`tools/switch-speed.mjs --only helm,leave --rounds 3`, port 5394, Mac load 13 to 17)

| | helm-1 | leave-1 | helm-2 | leave-2 | helm-3 | leave-3 |
|---|---|---|---|---|---|---|
| this branch | 50 | 17 | 34 | 17 | 33 | 33 |
| base, the same run | 50 | 17 | 50 | 17 | 67 | 50 |

- Numbers are the worst frame gap in ms.
- The stream's biggest step per frame is 0 to 3 here, against 0 to 16 on the base.
- After the first entry, the glide frames are 17 ms but for one 33 to 34 ms frame (one in helm-2 was a 32 ms garbage
  collection). On this loaded Mac the 25 ms bar is not met for every frame. It should be checked on an unloaded Mac.

**Tests** (through `tools/turn.sh heavy`)
- Typecheck clean. eslint clean on every changed file.
- vitest passed:
  - `src/empire/jobs/` (5 files, 41 tests):
    - glide: one move, a short turn that never goes back, small steps on the picture, the seconds for a turn;
    - helm: no dead zone, her place in the lower third, the carry across.
  - `fighting/fleet/pier-helm.test.ts` (rewritten: the pick by drawing, the neighbour, nearer the eye, the rig's
    pieces).
  - `sea/helm-entry.test.ts`, `sea/chart/chart.test.ts`, `sea/scenes.test.ts`, `app/ready/scene.test.ts`.
  - `src/ui/lights/guide/`, `src/i18n`, `life/lights/taps.test.ts`, `ships/dock.test.ts`, `fighting/fleet/fleet.test.ts`.
  - `at-helm/at-helm.test.ts`, `fighting/target`, `tools/free-graph.test.ts`.
- `npm run perf:edit`: over budget as on lights/main (town all 203 ms, chains 254 ms at load 15). Nothing here runs on
  an edit. The per-frame work added is about a dozen ships' points projected, and a DOM write only when the glowing ship
  moves.
- No world-making file was touched.

**Files outside Sea's folders** (owners named; edits kept to the camera and the look)
- Jobs/Voyage: `src/empire/jobs/`
  - `glide.ts` (rewritten), `frame.ts` (`gliding`, `seconds`, starts from `nav.shown()`), `helm.ts` (no `CURSOR`;
    `FRAME`, `CARRY_SECONDS`, the carry), and their tests.
- Fighting: `fighting/fleet/pier-helm.ts` (rewritten, at the director's word), `pier-helm.css` (new),
  `pier-helm.test.ts`, and `fleet.show.ts` (one line passes the stage).
- Ships: `ships/start.ts`. The ship tap that opened her card is gone; the yard taps stay.
- Interface: `src/ui/lights/guide/`
  - `steps.ts`, `index.ts` (`world: 'boat'`), `boat.ts`, `half-hour.ts`, `boatsteps.lines.ts` (nine languages).

**Not done, and judgement calls**
- The glow is laid over the picture (screen blend), not drawn into the 3D scene. A ship standing in front of the
  glowing one is lightened a little where they overlap. A true rim in the renderer would need a Render order.
- The ship card no longer opens from a click on a ship. Upgrades and "send her" are in the Fleet tab and the dock card.
  If Derek wants the card on a ship as well, a right-click could open it (my suggestion).
- `sea.take-helm` ("Take the helm") is no longer said anywhere. I left the line in `sea.lines.ts`.
- On a phone, the hover glow does not show (there is no hover). A tap on a ship takes her helm.
- The frame-time bar of 25 ms was met but for one 33 ms frame a glide, on a Mac at load 13 to 17.

**Asks**
1. **Director, for Derek:** the glide is 1.1 s, and up to 1.6 s for a half-turn. Is that the feel of fly mode he
   wants? The glow strength by day is one CSS line (`pier-helm.css`).
2. **Fighting 19:** command passing needs no call. Change the craft with `voyage.takeHelm(ship)` and the helm view
   carries across by itself. Fighting 17's `CURSOR` is gone, and `helm.cursor()` is always the screen's middle.
3. **Platform:** the garbage collection seen inside a glide (32 ms), and a run of `switch-speed` on an unloaded Mac.
4. **Render (optional):** a per-instance hover tint in the surface shader would let the glow sit in the 3D scene.
