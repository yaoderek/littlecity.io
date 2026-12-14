# 12 no workers            (core, rules; no browser: the director looks after the merge)
Model: Opus   Branch: studio/home/12-no-workers   From: lights/main at 031e37ef or later
Starts: now. Browser: no. About 80 turns: stop at 95 whatever is left, with the Result written.
Replaces 11 (hands wanted, told), which is cancelled.

## Why (Derek, 2026-12-13, playing)
"Fuck this worker mechanic. If I build a mill, I should just start getting money. I shouldn't get a worker
doing all this." He could not tell how "Hands wanted" works (every 3 people make a worker, workers take the
oldest places first within 40 steps: `src/empire/lights/home/staff.ts`), and he does not want it at all.

## What the player gets
She builds a Mill, a Stall, a Bakery, a field: it works at once and pays at once. No place is ever shut for
want of people, and "Hands wanted" is never seen. People still live in homes, wish, count towards the Flag
and fill the streets; they are no longer a resource a building waits on.

## Done when
1. **Every place works.** In the rules every producer the town has is worked from the moment it stands
   (`restaff`/`staff`: every found producer staffed, whatever the people). What a place makes, its links,
   carts and what it pays are as today when it was staffed. The taught trades (woodcutter, fisher, gatherer)
   are unchanged. Each of her towns as before. Tests: a Mill built with one House pays; ten places with
   three people all pay; a new town's places pay.
2. **Nothing is ever shut.** `isShut` is never true for an Empire's producer; no "Hands wanted" board stands
   (`src/life/lights/work/shut.system.ts` draws none: leave its code if Free build or a test needs it, say
   which). Every place's drawn worker still stands at work where one is drawn today (the sawyer, the miller's
   sails turning, a stall's keeper): say where they come from now. Tests.
3. **Words and scenes follow.** Every line, guide step, scene description and test that speaks of hands
   wanted, shut places or workers is changed or removed (list each). `ready=works` and `ready=town` say
   what they show now. The lines in nine languages where a line changes.
4. **The pacing follows.** The pacing sim (`sim.ts`, `sim.test.ts`) runs; every number that moves is listed
   with its before and after, and the first Windmill, the Flag and the first boat's gold stay within 25% of
   today's times (if one moves more, say which and why; do not retune prices in this order).
5. Old saves load: a town saved with shut places opens with all of them working, nothing lost. Targeted
   tests (`src/empire/lights/home`, `src/empire/lights/chains*`, `src/life/lights/work`, the sim, scenes you
   touch), typecheck and eslint on your files, the Free build line unchanged:
   `node tools/digest.mjs | grep -v '^empire\.' | shasum` prints `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.

Lines 1 to 3 are the order.

## Yours to touch
`src/empire/lights/home/**` (staffing and what reads it), `src/empire/lights-api.ts` (the smallest change),
`src/life/lights/work/**`, the scenes under `src/life/lights/home/scenes/`, the pacing sim, their tests and
lines. Not `src/ui/lights/**` (Home 09 is in it): if `wanted.ts` or the guide must change, say exactly how
in Asks and the director does it after Home 09 merges.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/home.md` (top). `staff.ts`, `rules.ts` (`restaff`),
`src/life/lights/work/shut.ts` and `shut.system.ts`.

## Not in this order
Prices. How people arrive. Anything seen.

## Result   (the builder fills this in, then stops)
