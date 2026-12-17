# Sea 30 A hostile sea: whirlpools, rough water, storms that strike      (core)
Branch: `studio/sea/30-hostile`   Worktree: `prague/.context/wt-studio-sea30`   From: lights/main (latest)   Port 5402.
Model: Opus 5.5. No hard turn cap; the highest quality bar; commit after each unit, no attribution lines.

## Derek (2026-12-16, his words)
"The world isn't hostile enough. It's honestly pretty sunshine rainbows. I want it to be kind of scary. The sea monster
should be a big problem. We could add some stuff from the Odyssey: whirlpools that might eat your boat. Sometimes there'll
be rough seas: the seas shouldn't always be smooth sailing. Sometimes you go into rough seas, then 'watch out, a storm's
coming', and lightning might strike some of your boats, and you've got to get out of this storm pretty quickly … make the
world feel more alive, more hostile, more explorable."

## What the player gets
1. **Whirlpools**: a few fixed, named whirlpools in narrow straits and open deep water (World 10's chart: place them where
   a sailor would fear them, never on the only way to a place), a great spiralling vortex drawn in the sea's own manner
   (foam arms turning, the water sinking to a dark eye), seen from far by its spray. Near it, the current pulls her ship
   round and in (steering against it with full sail escapes; a weak or damaged ship struggles); at the eye a ship is
   dragged under and lost (sunk for good, Fighting 12). Her fleet followers can be caught too. A Mission/hint the first
   time she sees one ("A whirlpool: keep well clear").
2. **Rough seas**: patches of heavy weather (in the outer, deep waters, wandering slowly): big swells that pitch and roll
   her ships (the Hope's billow and the ships' heel exaggerate), spray over the bows, steering heavier, speed down, aim
   wobbling with the deck; the sky greys to a warm dusk, never grey-grey (Sky's warmth).
3. **Storms**: now and then a storm builds over a rough patch with a warning ("Watch out: a storm is coming"), the light
   darkens, rain (the storm opening's rain and Home 13's forked lightning: reuse them), and **lightning strikes her ships**:
   each strike has a visible tell (the air crackles, a glow at a masthead for a second), then the bolt: a hit (sails torn,
   fire, hull damage: Fighting 19's hit pieces), a mast may come down. She must sail out of the storm's area to be safe;
   a small storm card at the helm shows its edge's direction (or the mini-map shows the storm). Storms move; they do not
   come near home.
4. **Monsters a big problem**: the kraken (Fighting 18) comes more often in the deep and in storms, and tougher there; a
   second, rarer horror of the deep (your design, the game's manner: e.g. a sea serpent that coils round a ship) only if time
   allows after 1–3.
5. All far away sleeps and streams; the effects are cheap (frames and memory at ×2 no worse in a storm).

## Read first
`docs/studio/HOW-TO-WORK.md`, `STUDIO.md` §3, `FIRST-PRINCIPLES.md`; World 10's Result (the chart), Home 13's (lightning,
`src/life/lights/opening/`), Fighting 18's (the kraken), Fighting 19's (`blast/hit.ts`), Sea 25/26 (helm, mini-map).

## Hard requirements
Free build unchanged (`78d81893…`), `tools/free-graph.test.ts` passes. Lines in nine languages. The early game's
progression carries through. Scenes `ready=whirlpool`, `ready=rough-sea`, `ready=storm`; frame sequences of a ship pulled
into a whirlpool, a storm's strike, rough seas. Targeted tests; typecheck via `tools/turn.sh heavy npm run -s typecheck`.
Other agents beside you: never touch their worktrees; small edits to shared files said in the Result. Write the Result.
