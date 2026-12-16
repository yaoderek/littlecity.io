# Fighting 18 The kraken, alive and dangerous      (core)
Branch: `studio/fighting/18-kraken-alive`   Worktree: `prague/.context/wt-studio-fighting18`   From: lights/main (latest)   Port 5398.
Model: Opus 5.5. No hard turn cap; the highest quality bar: this is a showpiece monster. Commit as you go. Beside you:
Platform 25 (garbage and uploads; it may touch per-frame code in fights: keep your per-frame work allocation-free).
Never touch its worktree.

## Derek, 2026-12-16 (his words)
"The Kraken is low-key super poor quality. I like how the head follows you around, but it's not threatening at all, and
it looks really obviously static. I like the idea; this is a good first iteration, but: the head should be shootable,
every part should be shootable, it should take visible damage, and it shouldn't just be four static tentacles standing
up. It should be writhing, roiling. It should be an actual thing you struggle to fight. Right now it's a silly static
thing. It's kind of a joke."

## What the player gets
1. **Alive.** Each arm is a long, tapering, segmented limb (a chain of many joints, or a skinned/vertex-animated tube in
   the game's ink-and-flat-colour manner) that never stands still: it writhes, coils and uncoils, sways with phase offsets
   along its length, curls its tip, slaps the water, rises and sinks; suckers along its underside. The water round the
   kraken roils: churning foam rings, swells pushed outward, spray, ink clouds that spread and fade. The head is big and
   menacing (heavier brow, glowing eyes that track her, a beak or maw that opens), breathing, lurching, sometimes diving
   and resurfacing on another side.
2. **Threatening.** Its attacks are varied and read clearly a moment before they land:
   - **Sweep:** an arm swings low across the water through a ship's path (dodge by turning or speeding).
   - **Grab:** an arm wraps a ship (hers or a follower), holding it (it slows and turns helplessly) and squeezing hits
     until that arm is shot loose; a held follower can be dragged under if nobody helps.
   - **Slam:** the rearing blow of today, kept, with the red ring.
   - **Ink:** the head sprays an ink cloud that hides her aim circle briefly.
   - **Lunge:** the head surges at the nearest ship, beak open.
   Tune so a lone armed first boat barely survives with good play, an upgraded fleet wins with real effort and some damage.
3. **Every part shootable, damage visible.** The head can be hit at any time (it has the most health; hitting it makes it
   recoil and sink briefly); each arm can be hit along its length. Each hit shows: a splash of ink, a flinch; damage builds
   up visibly (wounds, torn suckers, the colour darkening and blotching, the arm moving slower and drooping); a severed arm
   sinks in a swirl. A health bar card for the kraken at the helm (as the patrol card), the parts listed.
4. **Progression kept**: the mission at the helm ("Drive off the kraken"), the first-time reward, the hoard; the hand on
   the first target. The kraken stays a rare event (Fighting 14's rules for when it comes).
5. **Cheap**: no new full-screen pass; animation in the vertex shader or a few cheap per-frame transforms, no per-frame
   allocation; memory and frames at ×2 no worse with it up (`tools/page-memory.mjs`, `tools/empire-speed.mjs`).

## Read first
`docs/studio/HOW-TO-WORK.md`, `STUDIO.md` §3, Fighting 14's order and Result (what exists:
`src/life/lights/fighting/kraken/`), Fighting 17's Result (the crosshair, T target, follower damage), Look 01 (the game's
manner, the ship kit), the water effects (`src/life/boats/afloat.ts`, the blast and splashes).

## Hard requirements
Free build unchanged (`78d81893…`), `tools/free-graph.test.ts` passes. Lines in nine languages. Scenes: `ready=kraken`,
`kraken-head`, `kraken-won` kept and updated; new `ready=kraken-grab` (a follower held) and `ready=kraken-fleet` (her
upgraded fleet against it). Pictures and **a short frame sequence** (8–12 frames over 2 s) from the built game at
1440 × 900 in `.context/fighting-18/` showing the arms moving, a grab, a hit's damage, a severed arm; open each and judge
the motion by the sequence. Targeted tests; typecheck via `tools/turn.sh heavy npm run -s typecheck`. Commit after each
unit, no attribution. Write the Result with the tuning as played.
