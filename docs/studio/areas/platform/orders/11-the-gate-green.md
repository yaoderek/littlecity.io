# 11 the gate green            (fix, no browser)
Model: Opus   Branch: studio/platform/11-the-gate-green   From: lights/main at the head when started
Starts: now. Browser: no. About 80 turns: stop at 100 whatever is left, with the Result written.

## Why
The director's full unit run on lights/main at 4fe70472 (`.context/director/gate-unit.log` in wt-lights): 22 failed
of 4,975. Time-outs under load (the landing sweep, `no-throw/131-150`, every-scene seed 7 part 1) and first-roof
pass alone. These fail alone too and are this order's:
1. **The Free build's scenarios** `scenarios/scenarios.test.ts`: L27.displaced ("landings for the house on the
   mesa: expected 0, got 1") and L32.stranded ("a step and a few pots"). The Free build must not change. They
   passed at 20b5f6d8 (the last gate); bisect `20b5f6d8..HEAD` on that file (in a worktree of your own under
   `prague/.context/`), name the commit and fix the cause so Free plays as it did; the Free line must stay
   `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`. Empire may keep its change only where it does not reach Free.
2. **The languages** `tools/translate/lines.test.ts`: every language has extra lines that are gone from English
   (removed with the Hands-wanted, the first boat's old steps, Happiness and others): remove them. Any line missing
   in a language: add it, in that language. The debug panel (`src/ui/lights/debug.ts`) is English only by the
   studio's rule: exempt that file in the scan, with a comment saying so.
3. **The gold** `src/empire/lights/goods.test.ts`: "the core set with 14 people at the Flag makes 0.8 to 1.2 gold
   a second" reads 1.74. Name the commit and cause. If it is Home 12 (every place pays the moment it stands, Derek's
   wish), move the band to the measured rate plus or minus 15% with a comment naming Home 12. Otherwise fix it.
4. **The guide's pictures** `src/guide/guide.test.ts`: `first.webp` is left over (remove it) and `barracks.webp` is
   missing. If `npm run guide` needs a browser, do not run it: say so in Asks (the director runs it).

## Done when
Each of the four passes alone, or the Result says plainly why not. Typecheck, eslint on your files, the Free build
line unchanged. A commit after each.

## Yours to touch
What each cause needs. Not `src/empire/voyage/**`, `src/life/lights/ships/**`, `src/life/lights/sea/**`
(Sea 19f is there), not `src/life/lights/finds/**`, `src/life/lights/sea/acts/**` (Sea 17 is there).

## Read
`docs/studio/HOW-TO-WORK.md`. STUDIO.md §3.

## Result   (the builder fills this in, then stops)
