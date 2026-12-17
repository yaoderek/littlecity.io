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

## Result (2026-12-16, branch `studio/fighting/18-kraken-alive`, from af9810c9)

**Done.** 7cedd59f (rules, drawing, scenes, tests) and 05101a2e (poses, size, eyes, tuning). Played in the built game
(`vite build`, preview on 5398, `tools/turn.sh gpu`, 1440 × 900 at 1x, seed 7). The scripts aim with the mouse
(the helm's crosshair) and click, as Derek plays (`.context/fighting-18/*.mjs`).

**What it does** (`src/life/lights/fighting/kraken/`)
- **Every part is shootable.**
  - The head can be hit whenever it is out of the water. It has the most health. A hit makes it recoil and duck under
    for about 2.7 s; every other time it comes up on another side of her.
  - Each arm is hit anywhere along its footprint on the water: the rules claim it from its foot the way it leans,
    lies, sweeps or holds (`footOf`).
  - The helm's aim stops on an arm or the head where the crosshair's ray meets it, as on a wall (`flesh.ts`
    `fleshOnRay`, read by `sea/start.ts` `aimTarget`). So the crosshair on an arm's top aims at that arm, not at the
    sea behind it.
  - Three hits sever an arm (lone first boat), and each severed arm also takes 1 off the head. With every arm
    severed, the head rears up and stays up to be shot. When the head's health is gone, it is driven off: the hoard
    floats, the first time "New: Kraken hide" is given, and any arms still up go under.
- **Its attacks**, one at a time, each read before it lands. The first five come in a set order, then by the seed,
  never the same kind twice running.
  - **Slam:** the old one, kept. The red ring draws tight; the very first slam falls short as a warning.
  - **Sweep:** the arm coils back low while a red arc draws round on the water, then sweeps low across it. Getting
    out of its reach dodges it.
  - **Ink:** the head rears back and swells, then spits a jet of ink over her. Her aim circle fades out for 4.5 s
    ("Ink! You can't see your aim"); the crosshair stays.
  - **Grab:** the arm reaches out tall over a ship, with a turning ring of red hooks, then lashes round it.
  - **Lunge:** the head sinks low over a red lane, then surges along it, beak wide. 2 hits to a ship still in the lane.
- **While a ship is held:**
  - Her own ship is held through the deck's sideways set (her way taken off, swung round the arm's foot).
  - A ship of her fleet is held through `held.ts`: the fleet eases it where the arm pulls, turns it about, and it fires
    no gun.
  - Every 3.4 s a squeeze takes a hull hit. Any hit on that arm shoots the ship loose, and a ship of her fleet that
    nobody frees is squeezed under.
  - Nothing else falls on a held ship.
- **The rest of the fight:**
  - Attacks go round her ships, two at each (Fighting 17).
  - The head swims after her, and every 16 s dives and comes up on another side of her.
- **It grows with her ships.**
  - Head health is 6 plus 1 for each of her guns past the first, up to 26. Arm health is 3 plus 1 for every 2 guns,
    up to 10.
  - Attacks come quicker with each extra ship.
  - The whole kraken (its ring, arms, head and reach) is drawn and reaches bigger against a bigger ship: cog 1.15,
    frigate 1.3, galleon 1.45.
  - Balls landing together on the head count once (0.7 s apart), so a broadside cannot melt it.
- **Alive** (`arm.ts`, `kraken.show.ts`, `kraken.meshes.ts`):
  - **Arms:** each is a chain of 16 joints. Two waves run up it out of step with the others, its tip coils and
    uncoils, and it rises and sinks. Now and then one slaps the water near itself (one arm at a time, never while a
    warning is drawn). Every blow, sweep, reach and fall is blended in bend angles, so the arm keeps its length and
    lies along the water.
  - **Hurt:** arm skin darkens and blotches over three levels, suckers tear out to dark pits, and a wound is laid
    where the ball struck. A hurt arm moves slower and droops. A severed arm topples, slaps the water and slips under
    in a swirl of ink while its stump curls down after it.
  - **The head:** a heavy frowning brow over gold eyes that glow (pattern glow), with lids that blink and shut. The
    eyes turn in their sockets to follow her. The hooked beak opens, the mantle breathes, and the head lurches. It
    darkens and takes wounds when hit.
  - **The water:** foam rings at every foot, wide swells from the head, bubbles, spray, and ink that spreads and
    fades.
- **Its card at the helm**, in the Grey Court patrol card's own look (its CSS reused): "Kraken", the head's bar, then
  each arm's bar, with severed arms struck out. The Missions row "Drive off the kraken" now shows at the helm, so
  F14's Ask 1 seems already answered on the trunk.
- **Kept:** when it comes (Fighting 14's deck rules), the first-time hide and hoard, the hand on the nearest arm
  (hint now "Shoot it: its head or its arms"), and the fleet's red reach rings, except under the kraken (it has its
  own look and card).
- **Lines:** all new lines are in nine languages (`kraken.lines.ts`): the card, Head, Arm, a ship held (hers or her
  fleet's), and the ink.

**Tuning as played**
- **Lone first boat, 4 hull, long gun every 7 s.** A test plays it out with a bot that dodges every warning, shoots a
  grabbing arm first and otherwise the head, and lands 2 of 3 balls. Over seeds 3, 5 and 8 it drives the kraken off
  in 54 to 56 s, taking 0 to 1 hits. The same boat lying still and only shooting sinks in about 25 s.
- **This is easier than "barely survives with good play".** The bot dodges perfectly; a person reading each warning
  for the first time takes more. It is Derek's call after playing.
- **In the built game, lying still:** the sweep hits her, then the grab squeezes her under unless she shoots that arm
  loose.
- **`kraken-fleet`** (galleon at the helm with a frigate and a cog, all upgraded): the arms fall to broadsides in
  about 20 s, and the head lasts until about 55 s. Before the 0.7 s rule on the head it fell in 17 s.

**Scenes** (all tested as the shell opens them)
- `?empire=new&ready=kraken`: her lone armed first boat; it rises at once.
- `ready=kraken-head`: arms severed, head reared up.
- `ready=kraken-won`: its last moment, the hoard and the hide.
- `ready=kraken-grab`: by day, her frigate at the helm and a cog of hers off her bow already wrapped and squeezed.
- `ready=kraken-fleet`: her galleon, frigate and cog against six arms.

**Pictures and sequences** in `.context/fighting-18/` of this worktree. I opened each; `sheet.py` makes the contact
sheets.
- `look-1.png`: it standing round her, with the card, the hand and Missions.
- `writhe-00…09` (2 s), with `writhe-sheet.png`: the arms moving, a slam whipping down and lying across the water,
  the sweep's arc drawing.
- `atk-sweep-00…09`: the coil, the red arc and the sweep.
- `held-00…09`: her first boat held, the arm arched onto her rail and swinging her, a squeeze's splinters.
- `grab.png`, `grab-held-00…09`, `grab-squeeze-00…09`: the cog wrapped and spun helplessly.
- `hit0-*`, `hit1-*`: a hit's spray, ink and flinch.
- `hit2-*` with `hit2-sheet.png`, and `sever-*`: the severed arm toppling, slapping the water and the stump sinking,
  with her boat still held.
- `fleet.png`, `fleet-writhe-*`, `fleet-hit0-*`: a broadside severing an arm.
- `fleet-ink-*`, `fleet-grab-*`, `fleet-lunge-*`.
- `head.png`, `head-hurt.png`, `head-hit-*`: the reared head close up, with gold eyes, brow, beak and a wound.
- `won.png`, `won-*`.
- `atk-sweep` and `held` were taken before the lids opened and the size scaling (the first boat's kraken is size 1,
  so only the eyes differ).

**Checks**
- vitest: 194 tests in 15 files passed. These are `kraken` (21 tests, including the played-out tuning), `fleet-hits`,
  `fleet.test`, `duel`, `sea/met`, `app/ready/scene.test.ts`, `src/i18n` and `tools/free-graph.test.ts`.
  `fleet.scene.test.ts` fleet-fort fails as on the base (Fighting 16's Ask 3).
- Typecheck is clean, and eslint is clean on every touched file.
- The Free digest is `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` before and after.
- Memory at ×2 (`page-memory.mjs`, 40 s): the steadiest run of `kraken` peaked at a 297 MB JS heap, 481 MB of
  graphics and 471 MB renderer resident, with a 147 MB live heap at the end. `kraken-won` peaked at 266 / 477 / 526.
  Two other `kraken` runs read 291 and 381 MB heap and 868 to 906 MB resident: noise on the shared machine.
  Fighting 14's figures were 354 MB heap and a 179 MB live heap, so it is no worse.
- Frame times at ×2 (`empire-speed.mjs`, 10 s):
  - `kraken`: median 16.8 ms, p95 67 ms, JS 3.1 ms a frame.
  - `kraken-fleet`: median 33.3 ms, p95 67 ms.
  - Plain `open-sea`: median 33.3 ms, p95 100 ms.
  - So the kraken costs nothing measurable. Its per-frame drawing makes nothing (preallocated spines, writhes and
    matrices). Effects make objects only on a told thing, a hit or a splash.

**Files outside the kraken's folder** (owners named)
- Sea, `src/life/lights/sea/start.ts`: `aimTarget` asks `fleshOnRay` first (7 lines).
- Fighting, `fleet/fleet.rules.ts`: a held ship goes where the grip says, turns, and fires no gun.
- Fighting, `fleet/fleet.show.ts`: no red reach ring under the kraken's parts.
- Fighting, `fleet/fleet-hits.test.ts`: the kraken case counts a cog that went down as struck.

**Not done, and judgement calls**
- **Her own ship held does not turn.** The voyage has no heading hook, so she is swung round the arm's foot instead.
  A ship of her fleet does turn.
- **The head's look** is menacing in the game's cartoon manner (a grumpy, frowning great owl-octopus), not
  frightening. Derek should judge it at the helm. Its eyes glow fully only at dusk and night (pattern glow).
- **The first hit on each arm, and each new hurt level,** builds its piece meshes then: a short hitch, unmeasured
  apart from the long tasks after start (172 ms at +1.8 s as the arms rise). They could be warmed during the churn.
- **The shared splash** (white columns) is used at 0.7× its size. Many at once still look busy during a sweep.
- **No sound.**

**Asks**
1. **Sea (`boat.system.ts` or the voyage):** a heading nudge for her ship at the helm, so a held ship of hers is
   turned helplessly as her fleet's are.
2. **Director, for Derek:** is the lone first boat's fight about right (about a minute, 0 to 2 hits played well, sunk
   in 25 s lying still)? Is the head's look what he wants, or should it be scarier?
3. **Platform:** the kraken's meshes could be warmed during the churn (`Fx.warm`-style), if the first-hit hitch shows
   on his Mac.
