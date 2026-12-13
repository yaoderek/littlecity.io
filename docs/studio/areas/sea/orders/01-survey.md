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
**Done**, all four parts. No source file touched; nothing built.

- **Played** (the built copy on 5303, seed 7, ten scripted runs of 80 to 120 seconds, each looked at):
  `ready=voyage` (helm, drag, wheel, the bow's eyes), the seaway and its finds to Haverstock, `ready=beacon`
  relit and the map, two sails past the edge of sight and home, `ready=shipyard`, `ready=launch`,
  `ready=route`, on past the first beacon to the rough edge at Shingle, houses built on the beacon's lit
  ground by real clicks, the shoal. No console error in any run. At the helm a frame's life costs 0.9 ms
  (p95 1.3) and its drawing 0.5 ms (p95 0.7).
- **Written**: the brief's top (60 lines to the rule; Direction untouched) and its Log; orders 02 to 08.
- **Pictures**: `.context/survey/` in this worktree, 79 of them, named by run (a voyage, b seaway, c beacon,
  d far sail, e shipyard, g onward, h building and route, i shoal). The five to look at first:
  `b05-t23s.png` (the sea at its best), `d03-t30s.png` (the "rough" sea, which looks calm, and nothing
  ahead), `g03-t30s.png` (turned back beside Shingle's pier), `i1-shoal.png` (pinned among moored hulls at
  Haverstock under two panels), `c7-lit-settled.png` (the beacon relit: how small the moment is).
- **Where I left the order's letter.** (1) Three slots and six proofs do not fit two runs of 150 turns, and
  seven orders is the cap: 07 holds the met-at-sea slot and its two proofs; 08 holds both other slots and
  four proofs, built in a fixed sequence with a cut line at turn 120 (what is not begun becomes a card
  order in its Result). Expect one or two card orders to fall out of 08. (2) To fit 60 lines I merged the
  brief's two opening lines into one and dropped "What exists", "Card ideas" and "Share of the campaign"
  from the top: each order names its files, and the waiting cards are named in the Slots lines and in 07
  and 08.
- **Not played**: night at sea, a yard-built skiff's helm, "Sail there" from a map card, sound. The first
  ship leaving a pier (86 to 115 ms once) was not measured again; order 06 measures it.
- **Traps for whoever scripts the helm next**: heading 0 looks toward −z and 90 toward −x; D lowers the
  heading, A raises it. `__lc.sea.takeHelm()` takes the helm without the bubble. A script that holds W
  sticks at Haverstock's pier and in the notch west of the berth: back off with S. `generateEmpireWorld`
  in a scratch test needs `import '@/life/lights/towns/grow'` first. The helper is `.context/survey/lib.mjs`.

**Asks**
1. **Director, the world's measure.** At 2.6 columns a second the 256-column world is 100 seconds across;
   home to the first beacon is 40 to 75 seconds; today the boat's whole reach is 45 to 48 columns round
   home. I kept her speed (Derek asked for faster). With lit water 30 and a lamp of 45, a lighthouse must
   stand within 70 columns of the last one lit for the first boat, within 105 for a ketch or cog; farther
   needs a lightship or a lit buoy between. Place the chain by that, and judge the world's size in sailing
   seconds: the Sea's three hours come from what is met and found between lights, not from distance.
2. **Director, the lighthouse slot.** The Sea gives it: `nextLighthouse()` in the rules (one function, to
   be replaced by the chain), the tower above the mist from 90 columns, the answering beam, the landing
   and the Relight act, the wave of colour and the pennant. The price (900 gold, growing by half) stays yours.
3. **Platform 04.** A slot's folder holds a pure rules file beside its drawing: the layer rule must go by
   file name (`*.rules.ts` imports only what `src/empire` may). Scenes and lines found by name
   (`*.scene.ts`, `*.lines.ts`), so 07 and 08 never open `lights-ready.ts` or a shared language file.
4. **Home.** The mend moves from 20 blocks to 150 gold and the oil is 60 more: the town must earn about 210
   gold before the first voyage. Order 06 puts one berth call in the settlers' sail and the trader's
   arrival; order 07's castaways join the town through the settlers' arrival.
5. **Fighting.** The gun's place is `src/life/lights/sea/acts/gun.act.ts` (order 04 makes the folder), the
   `foe` mark on a target, and `guns` in a ship's entry. Waiting for it: the bandit sloop, the sea serpent,
   any gunboat.
6. **The Cut.** Two fix cards left out of the core: the wake (thin needle strokes today) and the sea stacks
   (grey slabs) drawn as rock.
