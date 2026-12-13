# 01 survey                                                                    (lead-survey)
Model: Fable   Branch: studio/home/01-survey   From: lights/main at f5f4480d
Worktree: /Users/yaoderek/conductor/workspaces/littlecity/prague/.context/wt-studio-home   Port: 5304

You are the Home lead for this one run. You write; you do not build. Your output is the brief's top section
rewritten and the core's work orders, good enough that builders can start the minute you stop.

## What the studio gets
A Home core that is decided: the first evening from the wreck to the flag with no "what now?" moment, a
town that is visibly at work after it, what is broken today, the slots, and the orders that build it.

## Do
1. **Play the town as built** in the built game, about 30 minutes of browser time in short scripted runs:
   a fresh start (`/?empire=new&seed=7`) following only what the guide says for as far as it takes you,
   then `ready=night`, `town`, `flag`, `away`, `chains`, `works`. Keep pictures in `.context/survey/`.
   Note every moment a newcomer would not know what to do, every dead minute, and what the town does by
   itself that is worth watching.
2. **Rewrite `docs/studio/areas/home.md` above the Log** (60 lines at most). Keep Direction exactly as it
   is. Replace "The core (a proposal…)" with **The core**: decided, in the player's terms. It must settle:
   - the opening Derek described: "Welcome to Empire mode", a boat in a storm with lightning, the wreck on
     the island. What is seen, how long it lasts (short), where it hands over to the player;
   - ideas taught one at a time: blocks alone first; gold introduced only when the town first earns it;
     then each new idea by itself. Say the order of ideas for the whole first evening;
   - combinations: the moment the player finds that blocks combine into a building, and the almanac as the
     place they go to think of the next thing to build;
   - productive buildings: Derek says there are not enough. Decide the set the core needs (each makes a
     good that is carried, traded or enjoyed: his example is an orchard and apples) and what a good is for;
   - first-person felling and fishing are deleted (his word: third person everything). Decide whether any
     job by hand exists in the core, played in the town's view, and what it is;
   - what there is always to want next, from the flag until the first voyage and beyond;
   - a second settlement: people start from the first town and must walk over a bridge or be carried by
     boat (his words). Say what Home needs from Sea for that.
   Then **Slots**: for "a productive building and its good" (the work chain), "a visitor or event in the
   town", "a job by hand" and "a quiet moment", say what one entry is made of (its rules, its drawing, its
   lines, its test, its prepared scene), in one folder of new files found by file name. You do not write
   the slot's code; you write what the builder must make true.
   Then **Known faults**, re-checked by your own eyes.
3. **Write the core's orders** as files `docs/studio/areas/home/orders/02-….md` onward, in the shape given
   in `docs/studio/STUDIO.md` section 7 ("Work orders": read that part only). Four to seven orders, each
   one deliverable of at most about 150 turns, in sequence, rules before life before screen; say which may
   run side by side. Each names its prepared scene and what the picture must show. The last orders build
   **two real things through each slot**.
4. **Log**: ten lines at most under the brief's Log.

## Know before you write orders
- The rules are being split into `src/empire/lights/{home,sea,fighting,neighbours}/` (platform order 03).
  Write orders against that layout and mark your first rules order "after platform 03 merges".
- The shell files (`src/app/main.ts`, `lights.ts`, `lights-ready.ts`) and the shared language files are
  untangled by platform order 04. Orders that add a slot's entries are marked "after platform 04".
- There is no robot player and no agent playtester. Derek plays. An order is done when its builder has seen
  it in the built game and saved the picture.
- Blocks are already bought with gold (`BLOCK_PRICE` in the tuning). Derek said blocks "should have a gold
  cost": keep it, and make sure the opening still teaches blocks before gold.

## Yours to touch
`docs/studio/areas/home.md`, `docs/studio/areas/home/orders/**`. Scripts and pictures under
`.context/survey/` (untracked). No source file.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/home.md`. `docs/studio/STUDIO.md` section 7 from "What a
slot must be" to the end of "Work orders", and section 9. `docs/lights/discovery-a.md` (the ranked ideas;
skim). Folder READMEs and header comments under `src/life/lights/` and `src/ui/lights/guide/` as needed.
The first director's `guide.mjs` and `open.mjs` in
`/Users/yaoderek/conductor/workspaces/littlecity/prague/.context/wt-lights/.context/join-a/`.

## Not in this order
Building or fixing anything. Content cards beyond the two proofs per slot. Raids, traders, the sea.

## Result   (fill this in, then stop)
