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
**Done**, all four parts. No source file touched; nothing built.

- **Played** (the built copy on 5304 at 1440 × 900, the real graphics card, runs of one to three minutes,
  every picture looked at): three fresh starts by the guide alone (seed 7; a random seed, 916267277; one
  more random seed that broke at once), then `ready=night`, `town` (four runs, to the Flag and three
  minutes past it), `flag`, `away`, `chains`, `works`. No console error in any run.
- **Not reached**: no fresh start got to the Flag by the guide alone. The guide stops at "Blocks by hand"
  and "fish", which are first-person games a script cannot win and a newcomer may not either, and they
  stand before the step about homes; the Flag was reached only from `ready=town`. Not tested: Esc closing
  a card (order 06 checks it), sound. Chapter 5 was watched for a minute a scene, not played in sequence.
- **Written**: the brief's top (60 lines, Direction untouched), its Log, and orders 02 to 08.
- **Pictures**: `.context/survey/` in this worktree, 278 of them, named by run. The five to look at first:
  `a1-01-006s-note.png` (a random seed: "tap the marked ground", nothing marked, the fire on a knoll),
  `f7-16-163s-still.png` (the first night: cold navy, nothing asked), `b2-05-054s-note.png` (the first
  morning: everything arrives at once under a grey-violet haze, two voices), `town2-11-046s-job.png`
  (first-person felling of the town's own apple tree, where the "ripe" arrow sent the tap),
  `town3-14-131s-still.png` (the town at work in daylight: the look to protect).
- **Where I left the order's letter.**
  1. Platform 03 and 04 merged while I worked. The orders are written against the merged layout
     (`lights/main` at `b9073cb8`, read with `git show`, no branch switched), so none says "after platform".
  2. Direction is 36 lines and stays as it is, so the rest of the top had 24. I merged the two opening
     lines and dropped "What exists" and "Share of the campaign" from the top; some lines run long.
  3. Seven is the cap and the honest count was eight or nine. The second settlement's rules are the tail
     of 03 behind a cut line, and nothing yet draws them or adds the boat's act (Ask 1). Orders 07 and 08
     hold two slots and four proofs each, built in a fixed sequence with a cut at turn 120: expect one or
     two card orders to fall out of each.
  4. Decided beyond what Derek named: the first-person harvest is deleted with felling and fishing; "The
     town asks" card is removed in favour of the almanac's left page; the first Stall costs 4 Blocks.
- **Traps for whoever scripts the town next.** The guide's ghost square is an SVG the size of the screen:
  click the arrow's tip plus 10 pixels, not the element's centre. `?empire=new` is never saved: to carry a
  town between runs use a saved browser profile and `?empire=1`. A background preview server is stopped
  at 30 minutes unless given a longer limit. The player is `.context/survey/play.mjs`.

**Asks**
1. **Sea, a boat act for settlers.** A file in `src/life/lights/sea/acts/`: at home's pier "Take settlers
   aboard", at any landing "Set them ashore", the people seen on deck, calling Home's `aboard(n)` and
   `ashore(n, at)` from order 03 (four on the first boat, twelve on a cog); a ship sent to a harbour does
   the same on each arrival, which makes a ferry. Then a ninth Home order draws it: the dark houses over
   the water, the people walking the bridge with their bundles.
2. **Sea order 04.** After the Flag the town still says "The boat needs 20 Blocks to mend"; the mend
   pill in `ready=works` is cut off by the top of the screen. Both go with the 150 gold mend.
3. **Director, gold.** Order 03 brings the town at the Flag from 6.5 gold a second to about 1, and ends
   the 20,000 on return. Every price set against the old rate (ships, the kit, the lighthouse's 900)
   should be read against 03's table when it lands.
4. **Director, the world.** One random seed landed with no square to build on; order 04 tests 500 seeds
   for new Empires. I did not record that seed: the profile `.context/survey/prof-a` still opens it.
5. **Director, a reason to settle.** Each new lit ground should hold one thing home cannot make (stone,
   clay, a south slope for vines), so a second settlement is wanted and goods cross the water.
6. **Derek, when he next plays.** The core in the brief is the draft paragraph Direction asks for. Three
   things in it are worth his yes or no on a preview: gold appearing only at the first sale, the
   harvest going with the other two mini-games, and "The town asks" card giving way to the almanac.
7. **Platform.** Orders 04 to 06 put new guide lines in `*.lines.ts` files beside the guide in
   `src/ui/lights/`. If lines are only found under `src/life/lights/`, say where they should live.
