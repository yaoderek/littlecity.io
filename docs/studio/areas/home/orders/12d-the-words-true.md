# 12d the words true            (fix card, by eye)
Model: Opus   Branch: studio/home/12d-the-words-true   From: lights/main at 42c25b94 or later
Starts: now. Browser: yes, port 5344 (Platform 12 measures beside you on 5345). About 70 turns: stop at 90,
Result written.

## Why
Words on screen that are no longer true, and leftovers of the reach rule Home 12c retired.

## What the player gets
Every line says what the game does now.

## Done when
Seen in the built game at 1440 × 900, every picture opened, in `.context/home-12d/`. A commit after each line.
1. **No happiness in a goal.** Chapter 5's goal (`src/empire/lights/shared/chapters.ts:46`, "Grow to 80 people,
   make them happy, and launch a ship from a shipyard") names no happiness: an Empire's bar has none (Platform
   08). Check whether the chapter's check itself asks for happiness (grep the goal's test); if it does, drop that
   part of the check too and say so. Nine languages (`src/i18n/locales/*.json` and the English source). Seen in
   `ready=route` (its goal card). `goal-5.png`.
2. **The held Flag's tray tip** says it plants from chapter 5, while `ready=town` and the first town offer it
   earlier (Home 06b/06e). The tip says when it truly plants. Find the tip (the build tray's tooltip for a
   special piece). `flag-tip.png` in `ready=town`.
3. **The island scene's words.** `src/life/lights/home/scenes/over-the-water.scene.ts`: its text says people wait
   at the pier for a boat and `WAITING = 8` belongs to the old reach rule. Make the scene say what it now shows
   (homes over the water lived in at once) or remove the dead parts; it still opens with no error.
   `over-the-water.png`.
4. **The dead reach checks.** Tests and code outside `src/empire/lights/home` that still check `unreached`,
   `embark`, `land` or `carrying` (always empty or 0 since 12c): drop those checks. Keep the API calls themselves
   (a later card may remove them).
5. **The House preview over a ripe tree.** With House held (Auto on and off), the pale preview drawn over a tree
   with a ripe bubble hides the bubble or reads as a house on the tree: the preview never sits on a tree's
   square, or the bubble stays on top. Look first; `house-preview.png` before and after.
6. Targeted tests for what you touched, `src/app/ready/every-scene` once, typecheck, eslint on your files, the Free
   line `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` unchanged.

## Yours to touch
`src/empire/lights/shared/chapters.ts` and the goal's lines, the build tray's tip for special pieces
(`src/ui/lights/**`), `src/life/lights/home/scenes/over-the-water.*`, tests that check the reach calls, the House
preview's Empire side (`src/ui/lights/**` or `src/life/lights/**`; not Free build's files: name it under Asks if
the seam is only there).

## Read
`docs/studio/HOW-TO-WORK.md`. Home 12c's Result (`docs/studio/areas/home/orders/12c-every-home-lived-in.md`).

## Not in this order
Removing the boat calls from the API. Any rule beyond chapter 5's happiness.

## Result   (the builder fills this in, then stops)

**Done**
- Line 1: the chapter 5 goal now reads "Grow to 80 people and launch a ship from a shipyard". The happiness check is gone from `chapters.ts` (LINES[5], `of: 3`) and from `progress.ts`, and `stage4.test.ts` is updated. The key is in all nine languages. Seen in `goal-5.png`, under the "Chapter 5: The town works." tutor line. (e45d584c)
- Line 2: the Flag button's tip in `src/ui/lights/tray.ts` tells the truth.
  - Before the first Flag: "Flag: plant it in your town and the town is yours".
  - After: "Flag: plant it {n} or more squares from your towns to start a new town there", with n = `FLAG_TOWN.apart`, which is 40.
  - The key is appended as "(F)", both keys in nine languages. Seen in `flag-tip.png`. (e45d584c)
- Line 3: in `over-the-water.scene.ts`, every home is housed and nobody waits at the pier. Its test is updated. Seen in `over-the-water.png`: four lived-in cottages with smoke and wish bubbles, nobody at the pier, population 44. (bce8c68c)
- Line 4: the `unreached` checks are removed from `every-scene/check.ts`, `raiders/scene-testing.ts` and the five raid scene tests. (06a5b73f)
- Line 5: looked first, as the order says. In `ready=ripe`, with House held (Auto off and on), I hovered just under the ripe apple bubble at about (697,320). Neither hover picture shows a pale House preview on the tree, and the bubble stays clear and on top (`house-preview-before-house.png`, `-house2.png`, `-auto.png`, crops in `crop-*.png`). No change was made, because there was no bug to fix in what I could see.

**Not done**
- Line 5 has no "after" picture, because there was no change. I could not make the preview draw over a tree square at all, so whether the preview is blocked on tree squares or just was not hit is not proven. If Derek still sees it, a follow-up needs the exact spot.
- The second Flag tip (after the first is planted) is in code but has no picture.

**Pictures** (`.context/home-12d/`, 1440×900): `goal-5.png`, `flag-tip.png`, `flag-held.png`, `flag-hover.png`, `over-the-water.png`, `town-start.png`, `house-preview-before-{a,b,house,house2,auto,scene}.png`, `crop-{house,house2,auto}.png`.

**Tests run** (targeted, via `tools/turn.sh heavy`)
- `stage4`, `chapters`, `i18n` (content and i18n), `over-the-water` and the five raid scene tests: 10 files, 86 tests pass.
- `happiness` and `empire`: 26 tests pass.
- `ui/lights` `blocks-shown`, `tools` and `words`: 23 tests pass.
- `npx tsc --noEmit` is clean, and eslint on every changed `.ts` file is clean.
- `src/app/ready/every-scene` ran once: 20 of 25 files pass and 5 fail. The run took 538 s against a 230 s cap per test, and my output tail cut off the failing names. Rerun alone, the seed-1 part that holds `over-the-water` passes. My change to `check.ts` only removes a check, so I read the 5 as timeouts under load, but that is not proven. See Asks.
- Free line `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` is unchanged.

**Traps**
- Headless Chrome does not draw native `title` tooltips. `flag-tip.png` shows the button's real `title` text in an injected overlay.
- `CH5.happiness` in the home `tuning.ts` is now unused. I left it, because tuning is off-limits.
- `src/empire/lights/reach.test.ts` is kept on purpose. It covers the reach API and old-save loading, not a scene's `unreached`.

**Asks**
- The director's ruling in `lighthouses/orders/06-the-first-three.md` (about line 238), "a Flag held at chapter 4 does not found a town", is wrong. Any Flag planted 40 or more squares from every town founds a town; chapter 5 only gates buying it. Please correct the ruling.
- The Free build's Flag hint in `src/ui/pieces.ts` is unchanged. It is Free build's file.
- Rerun `src/app/ready/every-scene` on the gate (GitHub Actions) and look at the 5 failing files by name. I could not name them inside the 4-minute limit.
- Drop `CH5.happiness` from tuning when someone owns that file.

## After the merge (director, 2026-12-14)
Merged. The Free line unchanged, typecheck and eslint clean. Every-scene run seed by seed on the trunk: 25 of 25
files pass (the five failures in the builder's run were time-outs under a load of 26 to 53). The Asks: the
Lighthouses 06 ruling is corrected in that order; `CH5.happiness` and Free build's Flag hint left as they are.
