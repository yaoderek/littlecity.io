# 01 survey                                                                    (lead-survey)
Model: Fable   Branch: studio/fighting/01-survey   From: lights/main at the trunk's head when started
Worktree: /Users/yaoderek/conductor/workspaces/littlecity/prague/.context/wt-studio-fighting   Port: 5310

You are the Fighting lead for this one run. You write; you do not build. Your output is the brief's top
section rewritten and the core's work orders, good enough that builders can start the minute you stop.

## What the studio gets
A Fighting core that is decided: one raid on the town and one fight at sea that are good with nothing else
in them, what is broken today seen with your own eyes, the slots, and the orders that build it.

## Do
1. **Play every fight as built** in the built game, about 30 minutes of browser time in short scripted
   runs: `ready=raid` (twice: once doing nothing, once manning the gun), `barracks`, `assault`, `fleet`,
   `seafight`, `landing`, `relight`. Keep pictures in `.context/survey/`. For each, note: when the player
   first knows a fight is coming, what the town or the fleet does by itself, what the player's hands add,
   when and how it ends, what it cost, and every moment it is unclear what to do. Time each fight.
2. **Rewrite `docs/studio/areas/fighting.md` above the Log** (60 lines at most). Keep Direction exactly as
   it is. Replace "The core (a proposal…)" with **The core**: decided, in the player's terms. It must settle:
   - **the raid**: seen coming (how long before, by what sign), the town defending itself with what is
     built (Derek: cannon fire by themselves; a castle's guards help), what the player adds (a mischief
     power from above, or manning a gun), its length (about two minutes), its end line, its bill;
   - **the gun, in third person**: aiming and firing seen from behind and above the gun or the ship, never
     through a barrel or a first-person sight (Derek: third person everything). One way of aiming that
     feels the same on a town's cannon and on a ship;
   - **losing**: what burns, what Mend costs in blocks or gold, how the town looks after; it must not read
     as a fine, and nothing is gone for good;
   - **one ship against one ship**: the duel that Wreckers' Rock (lighthouse 4) is won by;
   - **fleet command, very simple** (Derek's words in Direction): from the view above, pick ships or take
     all, click a place and they sail there, click a target and all fire. Say what is on screen and what
     one click does in each state. One helm may still be taken by the player;
   - **the lighthouses' guards**: `docs/studio/areas/lighthouses.md` names what each of numbers 4, 6, 7, 8
     and 9 waits for from Fighting (the ship's gun, the fleet and squads, squads over a bridge, fleet
     command against a great many, a bought power that breaks stone). Say which order of yours delivers
     each, so every lighthouse is a different fight built from the same few parts.
   Then **Slots**: for "a kind of raider", "a ship's weapon", "a defence piece for the town", "a power
   bought with gold" and "a kind of soldier or squad", say what one entry is made of (its rules, its
   drawing, its lines, its test, its prepared scene) in one folder of new files found by file name
   (`*.rules.ts`, `*.show.ts` or `*.system.ts`, `*.lines.ts`, `*.scene.ts`: see how
   `src/life/lights/sea/met/driftwood/` does it). You write what the builder must make true, not the code.
   Then **Known faults**, re-checked by your own eyes; strike what no longer happens.
3. **Write the core's orders** as files `docs/studio/areas/fighting/orders/02-….md` onward, in the shape
   in `docs/studio/STUDIO.md` section 7 ("Work orders": read that part only). Five to eight orders, each
   one deliverable of at most about 150 turns, rules before life before screen; say which may run side by
   side and which need a browser. Each names its prepared scene and what the picture must show.
   - **Order 02 is the ship's gun**: `src/life/lights/sea/acts/gun.act.ts` (an act at the helm, in Sea's
     slot for acts), the `foe` mark on a thing met at sea, `guns` on a ship. Sea's bandit sloop and sea
     serpent wait on it. Read Sea's order `docs/studio/areas/sea/orders/04-fit-out-act-landfall.md` for
     what an act is; mark 02 "after Sea 04 merges".
   - Then the raid redone (the interrupted fix on branch `lights/3-defence-b` is input: read its diff with
     `git diff lights/main...lights/3-defence-b --stat`, switch no branch), the town's own defence, the
     duel, fleet command.
   - The last orders build **two real things through each slot**.
4. **Log**: ten lines at most under the brief's Log.

## Know before you write orders
- Rules live in `src/empire/lights/fighting/` behind `src/empire/lights-api.ts`; content is found by file
  name, so an order that adds an entry edits no shared file. Read `src/empire/lights/README.md`.
- Home has deleted its first-person jobs (order 02b, merged): a tap that misses builds nothing within 20
  pixels of something tappable. The same fault is in the raid's gun bubble; use the same rule.
- Powers (lightning, bomb, nuke) exist in Free build as mischief tools. In Empire they are bought with
  gold as one-time things. Free build must not change: an order may call them, never alter them.
- There is no robot player. Derek plays. An order is done when its builder has seen it in the built game
  and saved the picture.
- Enemies attack only while the player is playing; an assault is sized so the town's own defences save
  about half and the player's hands the rest.

## Yours to touch
`docs/studio/areas/fighting.md`, `docs/studio/areas/fighting/orders/**`. Scripts and pictures under
`.context/survey/` (untracked). No source file.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/fighting.md`. `docs/studio/STUDIO.md` section 7 from "What
a slot must be" to the end of "Work orders", and section 9. `docs/studio/areas/lighthouses.md` (the ten).
`docs/lights/art-3.md` (the review that failed the raid; skim). The Home survey's scripted player and its
traps: `/Users/yaoderek/conductor/workspaces/littlecity/prague/.context/wt-studio-home/.context/survey/play.mjs`
and the Result of `docs/studio/areas/home/orders/01-survey.md`.

## Not in this order
Building or fixing anything. The nations' forts and characters (Neighbours). The Great Lighthouse's boss
fight (its own order, after fleet command). Content cards beyond the two proofs per slot.

## Director's notes (2026-12-13)
- Sea 04 has merged: acts are files in `src/life/lights/sea/acts/` with a README that names `gun.act.ts`.
  Order 02 can start the minute you stop.
- Every price was re-set today against slower gold (Platform 05 and 05b, their Results in
  `docs/studio/areas/platform/orders/`): a squad 2,000, a cannon 250, bomb 200, the Big One 1,000, a raid
  takes at most 50. A town at the Flag makes about 1.3 gold a second; with a route, 3 to 5. Price what
  you propose in minutes of that.
- Two orders with a browser may run at once across the whole studio, and many without. Split each core
  order so its rules half needs no browser (as `areas/lighthouses/orders/06a-…` did): rules halves start at once.

## Result   (fill this in, then stop)
