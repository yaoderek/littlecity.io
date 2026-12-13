# 01 survey                                                                    (lead-survey)
Model: Fable   Branch: studio/sea/01-survey   From: lights/main at 887a3496
Worktree: /Users/yaoderek/conductor/workspaces/littlecity/prague/.context/wt-studio-sea   Port: 5303

You are the Sea lead for this one run. You write; you do not build. Your output is the brief's top section
rewritten and the core's work orders, good enough that builders can start the minute you stop.

## What the studio gets
A Sea core that is decided: what makes sailing fun with nothing else in it, what is broken today, what the
slots are, and the orders that build it, in sequence.

## Do
1. **Play the sea as built** in the built game, about 30 minutes of browser time in short scripted runs:
   `ready=voyage`, `beacon`, `shipyard`, `launch`, `route`, and a sail from a fresh town out past the
   edge of sight and home again. Hold keys, drag the view, act on each kind of find. Keep pictures in
   `.context/survey/`. Note what feels good, what is dull, what is broken, and how long each stretch has
   nothing to steer for.
2. **Rewrite `docs/studio/areas/sea.md` above the Log** (60 lines at most). Keep Direction exactly as it is.
   Replace "The core (a proposal…)" with **The core**: decided, in the player's terms. It must settle:
   - what a voyage is: how far the first boat goes, what turns the player back, what a bigger ship changes;
   - the boat repaired with gold and fitted out before the first voyage (Derek, 2026-12-13);
   - that new ground found and lit can be built on, and how the player sees that it can;
   - the lighthouse as the thing always on the horizon to chase (the director owns the chain of ten or so;
     you say what the Sea must give it: how one is found, approached, and seen from far off);
   - danger at sea and shipwreck as a story: what happens, what the player does next, nothing lost for good;
   - one way to act from the helm on whatever is in reach, which a ship's gun will use next (Fighting builds
     the gun straight after your core: leave the place for it and say where);
   - the shipyard as Derek described it: four pieces, click it, buy a boat, kinds of boat, ships that dock;
   - what sailing must never be (his taste: warm, calm, third person, no timers on screen, nothing on a loop).
   Then **Slots**: for "a thing met at sea", "a kind of find" and "a kind of ship", say what one entry is
   made of (its rules, its drawing, its lines, its test, its prepared scene), in one folder of new files
   found by file name. You do not write the slot's code; you write what the builder must make true.
   Then **Known faults**, re-checked by your own eyes: struck out if gone, added if new.
3. **Write the core's orders** as files `docs/studio/areas/sea/orders/02-….md` onward, in the shape given in
   `docs/studio/STUDIO.md` section 7 ("Work orders": read that part only). Four to seven orders, each one
   deliverable of at most about 150 turns, in the sequence they must run, rules before life before screen.
   Say which may run side by side. Each names its prepared scene and what the picture must show. The last
   two orders build **two real things through each slot** (pick the two per slot that prove it best; Derek's
   own examples are a storm, a sea monster, bandits, a waterspout, a shipwreck). Things that need the gun
   wait for it: say which.
4. **Log**: ten lines at most under the brief's Log: what you played, what you decided and why.

## Know before you write orders
- Another agent is splitting `src/empire/lights/empire.ts` and `tuning.ts` into `src/empire/lights/{home,
  sea,fighting,neighbours}/` right now. Write orders against that layout (Sea's rules in
  `src/empire/lights/sea/`), and mark your first order "after platform 03 merges".
- The shell files (`src/app/main.ts`, `lights.ts`, `lights-ready.ts`) and the shared language files are
  untangled by platform order 04, not yet run. Orders that add a slot's entries are marked "after platform
  04"; orders that fix or deepen what exists need not wait.
- There is no robot player and no agent playtester. Derek plays. An order is done when its builder has seen
  it in the built game and saved the picture.

## Yours to touch
`docs/studio/areas/sea.md`, `docs/studio/areas/sea/orders/**`. Scripts and pictures under `.context/survey/`
(untracked). No source file.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/sea.md`. `docs/studio/STUDIO.md` section 7 from "What a slot
must be" to the end of "Work orders", and section 9. Folder READMEs and header comments under
`src/life/lights/sea/`, `finds/`, `ships/` as you need them. The first director's `helm.mjs` in
`/Users/yaoderek/conductor/workspaces/littlecity/prague/.context/wt-lights/.context/join-a/` shows how to
drive the helm from a script.

## Not in this order
Building or fixing anything. Content cards beyond the two proofs per slot. Fighting at sea.

## Result   (fill this in, then stop)
