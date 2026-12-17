# Look 03 Every creature and effect to the bar: reuse the game's own, redo the rest      (core, Fable)
Branch: `studio/look/03-creatures`   Worktree: `prague/.context/wt-studio-look03`   From: lights/main (latest)   Port 5395.
Model: **Fable 5.2** (Derek's call for quality-critical art). No turn cap. Commit as you go, no attribution lines.

## Derek, 2026-12-16 (his words)
"All the models you made look like dog shit and move like dog shit. Even the seagull models: we have a seagull model. I
don't know why you made these trash-looking ones with a garbage animation. The fish look like garbage. Everything is just
genuinely so bad. It looks amateurish. This is not the bar of quality that the rest of Little City is. It's unacceptable."

## The bar
The Free game's own creatures and effects: its gulls (`src/life/birds/gull.behaviour.ts` and their drawing), pigeons,
swifts, its sheep and critters (`src/life/mischief/critters`), its people, its boats bobbing, its water, fire, smoke and
splashes. Anything new must sit beside those at full size (1440 × 900, 1x) and look like it came from the same hand and
move with the same care; otherwise it is not done.

## The work
1. **Reuse first.** Every Empire creature that has a Free game counterpart uses the Free one's model and animation (gulls,
   terns as the gull, pigeons, sheep, goats if the critters have them, people): delete the Empire duplicates
   (`src/life/lights/sea/life/sealife.meshes.ts` and its rules/show where they duplicate), wire the Free ones in.
2. **Redo to the bar what the Free game lacks**, judged in full-size frames and real-speed sequences side by side with
   the Free creatures: dolphins (body shape, a proper arc of a leap, the splash), whales (back, spout, flukes, breach),
   turtles, reef fish and flying fish, seals, puffins, crabs, fishing-spot fish; then the newer Empire effects the director
   flags as below the bar: the kraken's head (Fighting 18: "a grumpy owl"), the whirlpool's foam (Sea 30), rough-sea
   whitecaps ("like stickers", Sea 30's own words), the storm's sky shape (a blocky brown funnel), the dark comma marks on
   rainy water. If one cannot be brought to the bar, remove it rather than ship it, and say so.
3. Motion: every creature moves with weight and easing like the Free gulls and people (no linear slides, no pops, no
   frozen poses); verify with real-speed frame sequences.
4. Performance: instanced, near her only; frames and memory at ×2 no worse.

## Hard requirements
Free build unchanged (`78d81893…`; the Free creatures' own code untouched except a small, Free-neutral hook to reuse
them, said in the Result), `tools/free-graph.test.ts` passes. Side-by-side full-size pictures (Empire creature next to the
Free game's) and real-speed sequences in `.context/look-03/`, opened. The life scenes (`ready=dolphins`, `deep-whale`,
`whale-breach`, `cold-north`, `fishing-spot`, `kraken`, `whirlpool`, `rough-sea`, `storm`) still open. Targeted tests;
typecheck via `tools/turn.sh heavy npm run -s typecheck`. Read `docs/studio/HOW-TO-WORK.md` and `STUDIO.md` §3 first; the
Results of Life 01, Fighting 18, Sea 30. Write the Result, with a before/after list of every creature and effect.
