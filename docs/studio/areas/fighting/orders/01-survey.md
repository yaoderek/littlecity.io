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

**Done**, 2026-12-13, at 12073e0f (the built game, 1440 × 900, 1x, one scripted run at a time). All four
parts. The brief's top is 60 lines, the Direction kept to the letter; orders 02a to 09b are written; the
Log has its lines. No source file changed. No tests run (none needed). No console error in any run.

**Played** (243 pictures in `.context/survey/`, the player `fight.mjs` with `plans.mjs`; each picture named
here was looked at):
- **Raid, hands off** (`raidA-*`, 215 s; three raiders, one longship, one Cannon, 300 gold). The warning,
  "Haverstock warns: raiders are coming.", is small bare ink under the goal line for about 7 s (15 to 22 s).
  A note card says "Tap the bubble over a cannon to man the gun yourself." Dusk by 69 s, night by 95 s: the
  landing (beached 78 s) and the burning (112 to 148 s) are in the dark. The Cannon stands by the stream on
  the far side of town from the landing and never fired. Four buildings black, people 28 → 24, the town's
  gold 1.8 → 0.4 a second. No gold taken. The trader came back at 166 s with the longship still on the
  beach. No end line by 215 s.
- **Raid, at the gun** (`raidB-*`, 200 s). The bubble slid about 50 px in half a second; my first tap missed
  it and built a block (blocks 12 → 11); the second took the gun at 22 s (`raidB-07-021s-after-tap.png`).
  The view is low behind the breech along the barrel, opened on a pink house, and never showed the sea or
  the longship (`raidB-09…`, `raidB-15…`, `raidB-21…`). A stray "Mend" pin floats in it. Twelve shots in 55 s,
  no hit; the raid went exactly as with hands off.
- **Raid to its end, with Mend** (`raidC-*`, 236 s). Warning 15 s, beached 75 s, pushed off 189 s, gone
  219 s, end line at 221 s: "They burnt 3 buildings. Mend them: Tools, Mend.", small bare ink, top right,
  gone in 5 s (`raidC-18-221s-text.png`). That is 206 s after the warning. Mend (Tools; a pill "2 blocks"
  over the ruin, `raidC-13-159s-mend-hover.png`) was sold at 161 s and 164 s while the longship lay on the
  beach and a new fire took the mill (`raidC-15-164s-mend-second.png`); both mended within about a minute.
  At dawn the town is whole but for one ruin, people back to 28 (`raidC-20-237s-end.png`). The longship on
  the beach at night is handsome; keep her.
- **Barracks** (`barr-*`, 40 s): a barracks, a fenced yard, five soldiers; the one control is a small pale
  pin with no word and no price. Not pressed.
- **Fleet** (`fleetA-*`, 40 s): two cogs lying hull in hull at the pier, kit pills over them, a "Send the
  fleet" pill. Not pressed.
- **Assault** (`assaultA-*`, 100 s): opens at the Red Sails' fort (handsome: red and white sails, a
  palisade, a dark tower). At 13 s the same warning line as a raid's; nothing on screen tells the two
  apart. Its landing not seen.
- **Sea fight** (`seaA-*`, 200 s). The view behind and above the flagship is right and is kept
  (`seaA-05-020s-text.png`). "Click the water to fire the guns that bear. Lead a moving ship." with no mark
  of reach, of where a ball will fall, or on any enemy. 44 clicks sank one longship of five. A longship
  boarded us at 85 s with grapnel lines and no word (`seaA-18-085s-fired.png`). Beaten at 136 s, 117 s after
  first sight: "The fleet is beaten: the survivors sail home." (`seaA-27-136s-text.png`). A raid burnt 12
  squares at home meanwhile, unseen.
- **Landing** (`land-*`, 120 s): 16 soldiers land, stand 45 s at the gate, storm, win at 114 s, with no
  hand of mine, no word, and no count of either side (`land-09-034s-still.png`, `land-19-084s-still.png`).
  The fort is a placeholder keep a few ship-lengths from the town. A raid ran at home during it.
- **Relight** (`relit-*`, 45 s): a "Relight" bubble over the taken keep; the Red Sails' real fort stands
  beside the placeholder (`relit-03-023s-still.png`). Not pressed.

**Not seen**: "Send the fleet" and "Train a squad" pressed; an assault's landing; a power used in a raid;
Mend under cloud; the frozen frame; gold taken in a raid. Those two faults stay in the brief as not re-checked.

**Decided** (the brief's core says it in the player's terms): one ring that draws tight for every gun; the
raid as a plan of times made by the rules before anything is drawn; built defence saves about half; a
beaten ship of hers is crippled, never sunk; fleet command is pick, then click water, foe or shore; five
slots under `src/life/lights/fighting/`.

**Orders written** (`a`: rules, Opus, no browser; `b`: seen, Fable, browser):
02 the ship's gun · 03 the raid · 04 the town's defence · 05 the duel · 06 fleet command · 07 raiders and
defences · 08 ships' weapons and powers · 09 squads. **02a and 03a start now, side by side.** Then 04a
(after 02a, 03a) and 05a (after 02a) side by side; 06a after 05a; 07a after 04a, 08a after 05a, 09a after
06a, all side by side. Each `b` follows its `a` and the `b` before it that it draws on (04b: 02b, 03b; 05b:
02b; 06b: 05b; 07b: 04b; 08b: 05b; 09b: 06b); 02b and 03b may hold the studio's two browsers together.

**Traps for whoever scripts these scenes next**
- Every prepared scene starts a raid at home about 15 s after it opens, also `fleet`, `seafight`, `landing`.
- The gun's bubble (`data-ui="gun-bubble"`) moves while the view settles: read its place and tap in one step.
- Mend is under the Tools tab, not on the ruin. The end line of a raid needs a run of about 230 s.
- `window.__lc` gives `lights` (the empire), `raids.current`, `battle.state()`, `world().blocks`.
- `lights/main` moved to 3bd95322 while I played; the orders say "3bd95322 or later".

**Asks**
- **Sea**: (1) the ring at the helm must show a size that changes each tick (the act's `r`); (2) a place
  beside the kit pills for "Gun · 250 gold" and the pills clear of the ships; (3) sailing to read one rule,
  `craftPace(craft)`, so a crippled ship goes home at a third of her speed; (4) a taken sloop joins as a
  `cog` through the shipyard's own rule for a launched hull, and wants a berth; (5) the bandit sloop and
  the serpent declare themselves foes with 02a's rule (armed ones with 05a's), and need no code of ours.
- **Lighthouses**: Wreckers' Rock asks `beaten('wreckers')` (05a); the Red Fort and the Anchorage place
  longships (06a) and the Red Fort and the Iron Wall claim a garrison (09a); the Sealed Light claims its
  cap as stone and asks `broken` (08a). The exact lines will be in those orders' Results. The Iron Wall's
  wall is "iron": no gun, power or ladder passes it, only the bridge.
- **Home**: a raid waits for morning, so 03a reads the day from the context; say if that is not readable
  there. The people of a burnt home are counted asleep by a fire, not gone.
- **Platform**: the frozen frame at a raid's start was not measured here. `holdRaids` is a new `Empire`
  member; four new rules go on the context (`claimFoes`, `craftPace`, `claimStone`, `claimGarrison`).
- **The director**: a raid no longer comes while she is at a helm, in a fight, or looking elsewhere; and
  `RAID`'s leads change (25 → 60, 60 → 90 with a warning). Both follow from "nothing runs unseen"; say
  if the author would rather be raided while away. The old `battle/` folder is deleted across 06b and 09b.
