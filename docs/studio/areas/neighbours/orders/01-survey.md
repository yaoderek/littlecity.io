# 01 survey                                                                    (lead-survey)
Model: Opus   Branch: studio/neighbours/01-survey   From: lights/main at the trunk's head when started
Worktree: /Users/yaoderek/conductor/workspaces/littlecity/prague/.context/wt-studio-neighbours   Port: 5311

You are the Neighbours lead for this one run. You write; you do not build. Your output is the brief's top
section rewritten and the core's work orders, good enough that builders can start the minute you stop.

## What the studio gets
A Neighbours core that is decided: one survivor town worth knowing, from first sight to joining the
empire, what is there today seen with your own eyes, the slots, and the orders that build it.

## Do
1. **Meet everyone as built** in the built game, about 30 minutes of browser time in short scripted runs:
   `ready=trader`, `redsails`, `noticed`, `bridge`, and a sail from home to the nearest survivor town
   (`/?empire=scenes` lists the scenes; find one that starts afloat near a town). Keep pictures in
   `.context/survey/`. For each: how the player first knows someone is there, what there is to do on
   arriving, what is seen happening and what is only a number in a card, and how it ends.
2. **Rewrite `docs/studio/areas/neighbours.md` above the Log** (60 lines at most). Keep Direction exactly
   as it is. Replace "The core (a proposal…)" with **The core**: decided, in the player's terms. It must
   settle:
   - **the first friendly town** (Derek: "your first few are friendly: you can trade with them, and they
     can be willing to join your empire for X amount of money"): what is seen from the sea, what happens
     at its pier, what it wants and what it gives, and the moment it joins: the price, what is seen, what
     the player may then do there (its light is hers, she may build);
   - **what trade is**: Home's goods (order `docs/studio/areas/home/orders/03-what-goods-are-for.md`:
     apples, fish, bread, planks, with `stock(good)`) are what a town wants and a trader buys. Say what
     crosses the water, in which hull, and what is seen at each end. Keep the visiting trader's shape, the
     one thing Derek praised: someone arrives, is seen arriving, offers a small choice in the world itself,
     and leaves by themselves; no timer on the card, and the card does not sway with the mast;
   - **standing**: how it rises and falls, shown by what the town does (its banner, who comes to the
     pier), never only by a number;
   - **a hostile neighbour, before any fight**: how the player learns a nation has noticed her (a line,
     a sail on the horizon, a mark on the map), and what tribute or peace is, for lighthouse 10's choice;
   - **the lighthouses that are won by peace**: `docs/studio/areas/lighthouses.md` names what numbers 5
     (The Mole Light: a town holds it; carry it what it wants; the town joins) and 10 (The Gate: tribute
     or war) wait for from Neighbours. Say which order of yours delivers each.
   Then **Slots**: for "a town's want", "a trader's cargo", "a kind of town", "a visitor from a neighbour"
   (Home's brief defines a visitor slot in `src/life/lights/home/visits/<name>/`: use it, do not make a
   second) and "a nation", say what one entry is made of (its rules, its drawing, its lines, its test,
   its prepared scene) in one folder of new files found by file name (see how
   `src/life/lights/sea/met/driftwood/` does it). The nation slot must make the Iron Fleet and the Grey
   Court two more entries and not two new systems: a home (its fort's plan), what it sends, when it
   notices the player, how it falls or is paid. You write what the builder must make true, not the code.
   Then **Known faults**, re-checked by your own eyes; strike what no longer happens.
3. **Write the core's orders** as files `docs/studio/areas/neighbours/orders/02-….md` onward, in the shape
   in `docs/studio/STUDIO.md` section 7 ("Work orders": read that part only). Four to seven orders, each
   one deliverable of at most about 150 turns, rules before life before screen; say which may run side by
   side and which need a browser. Each names its prepared scene and what the picture must show. The last
   orders build **two real things through each slot**.
4. **Log**: ten lines at most under the brief's Log.

## Know before you write orders
- Rules live in `src/empire/lights/neighbours/` behind `src/empire/lights-api.ts`; content is found by
  file name, so an order that adds an entry edits no shared file. Read `src/empire/lights/README.md`.
- Ships tie up by Sea's berths rule (`src/empire/lights/sea/berths.ts`, being put to use by Sea's order
  06b): a trader's cog asks it for a berth and never shares one. Do not write a second rule.
- Gold: Home's order 03 brings a town at the Flag to about one gold a second and writes a table of
  income against prices. A town's joining price and a trader's prices are set against that table.
- Fighting owns every fight. You own who the neighbours are, where they live, what they want and when
  they turn; a nation's fort as a place with a character, seen before it is fought.
- There is no robot player. Derek plays. An order is done when its builder has seen it in the built game
  and saved the picture.

## Yours to touch
`docs/studio/areas/neighbours.md`, `docs/studio/areas/neighbours/orders/**`. Scripts and pictures under
`.context/survey/` (untracked). No source file.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/neighbours.md`. `docs/studio/STUDIO.md` section 7 from
"What a slot must be" to the end of "Work orders", and section 9. `docs/studio/areas/lighthouses.md` (the
ten). `docs/studio/areas/home.md` above the Log (goods, visits). The Home survey's scripted player and its
traps: `/Users/yaoderek/conductor/workspaces/littlecity/prague/.context/wt-studio-home/.context/survey/play.mjs`
and the Result of `docs/studio/areas/home/orders/01-survey.md`.

## Not in this order
Building or fixing anything. Any fight. The Great Lighthouse. Content cards beyond the two proofs per slot.

## Result   (fill this in, then stop)

Done, 2026-12-13. Brief rewritten above the Log (60 lines with Direction kept); orders 02 to 08 written.
Seen in the built game (`vite build`, preview on 5321) by `.context/survey/see.mjs` (Playwright, 1440 x 900,
plans trader, sail, meet, map, watch); 87 pictures in `.context/survey/` (untracked), the telling ones:
- `trader-03-015s-moored.png`: her cog moored over the first boat; her bubble on the wheel's; kit pills.
- `trader-05-020s-deal1.png`, `trader-07-031s-after.png`: the card over the pier, no crates seen; standing
  35 to 39 to 43 shown only in it; she left by herself after 120 s.
- `sail-03-023s-arrived.png`, `sail-04-025s-pressedE.png`: Haverstock 13 columns off, rich from the sea
  (lit lamp, mills, three cogs, white banner), a container crane by her mill; met with no name or line;
  the only E "Cast the net", "Fished out for today".
- `mapclick-02-011s-click.png`: her card is the only thing to do; Penmarsh and Shingle show no smoke.
- `redsails-01-016s-watch.png`: her fort, longships, the knoll at the gate; no line for chapter 6 beyond
  the chapter note. `crop-noticed-03-016s-watch.png`: noticed flips at about 15 s; only her sails shake out;
  `nations.marks()` is `{forts:[], sails:[]}`.
- `bridge-01-016s-watch.png`: the bridge scene is a bridge scene, not a neighbour.
Joining has no way in: `askToJoin` is in the rules only. Not checked: her buildings blocking walkers (06).
Free digest unchanged: 78d81893f0ac28b8e2fbbaa8dc179c134e945fb1.

Traps: the trader's bubble can only be clicked once she is `moored`, plus two seconds. M at the helm did not
open the map in the script; open it from the town view.

Asks:
- Port 5311 is held by an old preview from `wt-lights-x-perf` (pid 44795, since Dec 10); I used 5321.
- Sea 06b (the trader's berth) has no Result; order 04 waits on it or on Sea's word that 04 takes it.
- Home 08 (the visits slot) is not built; 07 and 08 wait on it.
- The lighthouses' brief should take lines for 5 (order 05) and 10 (order 08); those orders write them.

## Director's notes (2026-12-13, before the start)

Derek has now sailed to a town and did not know what to do there ("not immediately clear how to interact
with the other towns you encounter"), and he is "a big fan" of E to interact. The core you write must make
arriving at a town one act on the Sea's own slot (`src/life/lights/sea/acts/`): the town wears its word,
E hails it, and what it wants and offers is said there in the world. Start from that when you play it.

## Director's notes (before the start, 2026-12-14)
From lights/main at its head. Since this was written: Home 12 removed workers (a building pays the moment it
stands, coin on every paying click, gold per second on the bar); Sea 16 to 17 made the first boat a chain of
steps, her pier, and the salvage boat (E by a wreck, she heaves to, a boat rows out and back). Read the acts
slot as it is now (`src/life/lights/sea/acts/`, `salvage.act.ts` is the newest act) before writing the town's.
The logbook (Home 09) lists to-dos: say which line a town met adds there. Browser: you are the only browser
agent; short scripted runs through `tools/turn.sh gpu`, never several at once. About 100 turns.
