# 07b Wreckers' Rock fought: room to fight, no price while guarded, one readable tag      (fix, by eye)
Model: Opus   Branch: studio/lighthouses/07b-wreckers-rock-fought   From: lights/main at the 07 merge (10d merged)
Starts: now. Browser: yes, port 5354 (Lighthouses 08 the Red Fort runs beside on 5355). About 70 turns: stop at 90.

## Why
07 built number 4 (read its order's Result; its pictures are not in your worktree, take your own). Seen by the director in `the-fight.png`: the card says "Relight: 1,200 gold" while "Their ship guards it"
stands over the tower; two pills over each other mid-screen; the fight jammed against the rock, her ship aground
with theirs on the far side, the scripted fight never won. The false light reads as a small red lamp, not a lure.

## Done when
Seen in the built game at 1440 × 900, every picture opened, in `.context/lighthouses-07b/`. A commit after each line.
1. **No price while guarded.** While their ship floats the card says it is guarded (the tag's words) and shows no
   Relight button; after it is beaten the button is there. `card-guarded.png`, `card-ready.png`.
2. **Room to fight.** Their ship's lee spot and home circle lie on the islet's seaward side in open water, so the
   fight is fought clear of the rock: it comes out to her rather than being pinned behind the islet, and her helm
   never has to round the rock to reach it. No hull ever ends inside land or a hull. Fight it to the end by script
   with the helm's mouse look as merged in Fighting 10d (movement events to the game layer and clicks), twice: say
   the length, shots and hits each way, and honestly how it felt. `fight-1.png`, `fight-2.png`, `struck.png`.
3. **One readable tag.** Find which two sea pills drew over each other in a fight (the guard tag and a gun or
   pier pill?) and give them separate places through `src/life/lights/sea/tag-spots.ts` the way Sea 16i did.
4. **The lure reads.** The false light reads as a lure from 20 columns at dusk: a bigger warm-red glow round the
   lantern (`PATTERN.glow` carries in the dusk mist band, beams and halos do not) and its red on the water. Judge it
   beside a plain dead tower and a lit one at the same distance. `false-light.png`.
5. **The chests read** in `ready=wreckers-rock-won`'s relight: lighter wood, a gold glint, big enough to count.
   `gift.png`.
6. Targeted tests (the folder, `src/life/lights/lighthouses`, `src/life/lights/sea/tag-spots*`), every-scene for
   `wreckers-rock` and `wreckers-rock-won` by seed, typecheck, eslint on your files, the Free line
   `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` unchanged.

## Yours to touch
`src/life/lights/lighthouses/wreckers-rock/`, the lighthouse card's Relight button (only its guarded case),
`src/life/lights/sea/tag-spots.ts`. Not `src/life/lights/fighting/fleet`, `squads` or the Red Sails (08 runs beside).

## Result   (the builder fills this in, then stops)
