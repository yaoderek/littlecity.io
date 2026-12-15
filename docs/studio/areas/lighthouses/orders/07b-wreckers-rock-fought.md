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

Built on `studio/lighthouses/07b-wreckers-rock-fought`. Commits: c01d8c5b (the card), 282468f4 (the station off the rock), baaffb55 (pills stand apart), and one more for a station on every seed. c18995b5 has the lure and the chests. This Result is the last commit. Pictures are in `.context/lighthouses-07b/`.

Line 1 is done. While their ship floats, the card says "Their ship guards it" in place of the Relight button (`guardedWords` in `src/ui/lights/finds.ts`; its words come from the tag's own line). Once she is beaten, "Relight: 1,200 gold" is back. Pictures: `card-guarded.png`, `card-ready.png`. Mole has no guard words, so its card is unchanged.

Line 2 is done. Their ship's station (`leeOf`) now lies off the rock on her side, toward home's fire. It sits 6 to 11 columns out with a clear 7 by 7 square of water round it, and at least 6 columns from the landing. Where no such spot lies toward her, it is looked for all round the rock, a little further out. Seed 23 is a rock in a sound and needs that. Before this fix, seed 23 put the ship on the landing, 4 columns from the tower. The ship's spot on each seed:
- seed 7: 10.1 columns from the tower
- seed 1: 11.1
- seed 12: 10.1
- seed 23: 14.6

Old saves keep their ship where it was, because `placeSloop` does nothing once she exists.

I fought it to the end by script twice, using mouse look (pointermove on the job layer, and real clicks):
- Seed 7: struck in 38.5 s. She fired 6 times and hit 6 times. They fired 2 and hit 0.
- Seed 23: struck in 44.3 s. She fired 6 times and hit 6. They fired 2 and hit 0.

Both fights were in open water off the rock and neither ship ran aground. In both runs no two pills lay over each other at any frame. How it felt: the fight is clear and readable now. You sail out, their ship comes off its station to meet you, and you circle it seaward. But it is too easy. Their ship fires about once every 20 s and never hits a circling boat, so there is no danger. Pictures: `fight-1.png`, `fight-2.png`, `struck.png`, `struck-2.png`. The struck pictures are at night, because the dusk runs out during a fight.

Line 3 is done. The two pills drawing over each other were "The wreckers' sloop" and "A burnt longship, adrift". Both are said pills, and before this the sea placed said pills every frame with no avoidance. `standApart` in `tag-spots.ts` now steps a later pill up (up to 64 px) or aside (up to 48 px). The first one said keeps its place, and a pill keeps its step while that step stays clear, so nothing jitters. A pill that is fading out takes no room. There are 3 tests in `tag-spots.test.ts`. `fight-1.png` shows the pair standing apart.

Line 4 is partly done:
- The lantern's own glow is now 4.4 times the glass (was 2.5). It is marked airborne, so its move every frame no longer redraws the grounding.
- In `false-light.png` (dusk, seed 7, 20 columns off) it is the brightest, reddest thing in view. It is beside its own dead tower and stronger than the lit town lighthouse further back (about 31 columns off).
- The red on the water is a road of glow flakes from under the lantern toward her. From 20 columns it does not read. The dusk mist band over the water there turns it pale tan, as it does everything at sea level. It shows red once she is near.

Line 5 is done. The chests are lighter wood (`#b47a40`, lid `#c88a4a`), 1.7 times their size (was 1.15), set 0.62 apart on her deck, and their gold is a twinkling glow. Pictures: `gift.png` and `gift-later.png`. The won scene's camera puts the tower in front of her deck, so one chest is half hidden.

Checks:
- Tests passed: the folder, `src/life/lights/lighthouses`, `src/life/lights/sea/tag-spots.test.ts`. That is 15 files and 77 tests.
- Every-scene passed for `wreckers-rock` and `wreckers-rock-won` on seeds 7, 1, 23 and 12. I ran it from a temporary copy of `src/app/ready/every-scene/check.ts` limited to these two scenes, then deleted it.
- Typecheck is clean. Eslint is clean on my files.
- The Free line is still 78d81893f0ac28b8e2fbbaa8dc179c134e945fb1.

Traps for the next builder:
- In headless, the find card cannot be opened by a click while at the helm. Escape leaves the voyage. My picture scripts open it with the `lc-map-mark` event and set `hidden` themselves.
- A glow at sea level is covered by the dusk mist band, while a glow higher up carries.

Asks:
- I edited `src/life/lights/sea/start.ts`, which is outside my files. That was needed to wire line 3: the per-frame loop over said pills now hands them to `standApart`. The Sea lead should look at it.
- The red on the water from 20 columns needs either the composite to let a sea-level glow through the mist band, or a different way to show it (Look or render).
- Their ship's gunnery is too weak to threaten a circling boat: 0 hits in 4 shots over two fights. Tuning it belongs to Fighting (`sloop.rules.ts`, which I was not to touch).
- From 07, a click on the tower mid-fight still opens the find card over the fight. My script dismissed it with Escape.
- Seed 23 shows two lighthouse towers side by side on that rock (`fight-2.png`). The other tower is not mine, so someone who owns the world should check it.

## After the merge (director, 2026-12-14)
Merged: the Free line held, typecheck and lint clean, 75 tests passed. Seen in `fight-1.png`: her boat in open water,
their sloop out from the rock, the tags apart. Left: the fight is too easy (their gun hit nothing in two fights:
Fighting, with 12), the lure's red on the water lost in the dusk mist (a renderer card), a click on the tower
mid-fight still opens the find card, two towers on seed 23's rock.
