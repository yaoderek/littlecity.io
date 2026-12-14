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
