# Little Empire: The Lights — Swarm Master Plan

> **For agentic workers:** this plan is executed by an orchestrator, one
> stage at a time. If you are a stage owner, a verifier, a director or an
> explorer, read sections 1–4, then only your own row in section 6. Steps
> use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build Little Empire as designed: an idle empire builder with a
story, on one big world under mist, chapter by chapter, with every chapter
verified, reviewed and played by Derek before the next begins.

**Architecture:** One world on the sandbox's own engine with size as data;
one game, one resolver (local to the landmass edited), one life and one
view. A per-column light mask is the territory. Empire's rules are pure and
simulated (`src/empire/`); what is seen lives in the town's life systems;
menus appear only where a thing is tapped. Nothing treats an island as a
separate world.

**Tech Stack:** TypeScript (strict), Vite, Three.js, Vitest, Playwright,
ESLint. No UI framework. No server.

**Spec:** `docs/superpowers/specs/2026-12-09-little-empire-lights-design.md`
(the design; section numbers below refer to it). Look reference:
`docs/swarm/ART.md` and the Free build game itself.

## Global Constraints

- Free build does not change: its towns, links, storage, pictures (pixel
  for pixel on three scenarios) and bench (within 3%) at every gate.
- One world. No regions, no focus, no second game or life. Code that
  assumes otherwise is deleted in Stage 0, not adapted.
- Town logic and Empire's rules are pure and deterministic: no
  `Math.random`, no clock inside logic; time is passed in; chance is
  `rand(seed, …)`.
- Two resources only: blocks and gold. No third currency, no tech tree.
- Nothing attacks an idle or closed game. Nothing rebuilds by itself.
  Nothing the player built is ever deleted by the game.
- With the camera still, nothing on screen flickers, pops or crawls.
  `tools/sea-flicker.mjs` passes at every gate.
- Every line the player reads is in all nine languages in the same change
  (`tools/translate/lines.test.ts`), in the glossary's words.
- Phones: every moving thing has a cap per device and a cheaper form at the
  rough quality levels; the quality governor is respected.
- Empire is reachable only with `?empire=1` until Derek signs off release.
  Nothing is pushed or deployed by any agent.
- Derek's Mac is shared: browsers only through `tools/turn.sh gpu` (two at
  a time), typecheck and tests through `tools/turn.sh heavy` (three at a
  time); agents never run the whole suite.
- Builders and verifiers run on Opus 5.5. The two directors run on Fable
  5.2 (short runs where judgement is the work).

## Review Focus

Conditions the design implies that no chapter's own tests cover. Each has
an owner whose tests must pin it.

1. **The player stops mid-event** (hides the tab or walks away during an
   assault, a voyage, a job, a ship on the slip) and returns in an hour.
   Expected: the event played out or waited as design 11.2 says; no frozen
   state, no double pay, no attack on an idle game. Owner: Rules, Stage 3
   (`an idle game is never attacked`, `an assault under way plays out`).
2. **A great light is lost** (a lighthouse burnt) while buildings, people,
   producers and ships depend on its light. Expected: that land goes under
   mist asleep and unharmed, its people and rate leave the counts, and all
   of it returns when the light is mended. Owner: Rules, Stage 2
   (`a lost light sleeps its land and wakes it whole`).
3. **The player has no blocks and no gold.** Expected: never stuck: a tree
   can always be felled for blocks, the first twelve settlers always come,
   discovery always pays. Owner: Rules, every stage (the simulator's
   `never stuck` check on 20 seeds).
4. **A save that is old, hand-edited, blocked, full, or open in two tabs.**
   Expected: a plain message, nothing lost, Free build untouched. Owner:
   Engine, Stage 0 (`a broken save opens repaired or is refused`, `two
   tabs`, `storage blocked`).
5. **A phone at the world's full size**: touch targets, the mist, a town of
   hundreds, the map. Expected: playable at the rough levels, no tap that
   places by accident. Owner: Engine and Interface, every gate (the phone
   pass of each check).

---

## 1. How the run works

The first build of Little City worked because it had a spine: a foundation
first, then small teams of whole-domain owners, a gate after every stage,
an art director with a rubric, and discovery rounds that proposed new
things. The first build of Empire failed because it had none of that: eight
owners built everything at once on a foundation nobody had played, their
word was taken as done, and Derek saw it only at the end. This run goes
back to the spine and adds what was missing: an independent verifier and a
play review at every stage, and Derek at every gate.

**Every stage runs the same six steps** (expedited at Derek's request,
2026-12-09: "I can review myself much faster than you can. You don't need
to spin up browsers as much ... ping me when it's something I need to
review"):

```
1 Contract   orchestrator   the stage's interfaces and file ownership, frozen
2 Build      2–4 owners     whole domains, in parallel, own worktrees
3 Join       orchestrator   merge; typecheck, lint, the stage's tests, one smoke run
4 Art        1 director     everything drawn, scored; one fix pass below the bar
5 Derek      ★              pinged; plays it on the preview; go, or what is wrong
6 Fix, gate  owners, orch.  his notes fixed; full unit suite; standing checks; log
```

Derek is the verifier and the play director: no agent plays the game
through before he does. Browsers are for the art director, the discovery
rounds, an owner's one look at what it drew, and the standing checks at a
gate. A verifier agent is used only on call: to reproduce and fix a bug
Derek reports, or to re-run the checks.

and, after the stages marked in section 6:

```
7 Discovery  2 explorers    play what exists; propose new mechanics, assets
             orchestrator   curates; Derek sees the shortlist
             2 builders     build what is accepted; back through 3–6
```

- **Nobody's word is "done".** An owner's report ends its step, nothing
  more. A stage is done when the art director scores 4 or more on every
  line, the gate's checks pass, and Derek has played it and said go.
- **One stage at a time.** The next stage's builders do not start until
  Derek has passed the gate before it. (The orchestrator may write the next
  stage's contract meanwhile.)
- **The game is playable at every gate**, and the preview shows the last
  gate passed.
- A step that fails goes back once with specifics. If it fails again the
  orchestrator cuts it down or moves it later, says so in the run log, and
  tells Derek.

## 2. How Derek watches

- **The preview**, always up: `http://127.0.0.1:5199/?empire=1` is the last
  gate passed; `:5198` is the stage being joined (may be broken).
- **The run log**, `docs/lights/STATUS.md`: for each stage, each agent's
  state (building, verifying, waiting, done), its last commit, what it is
  waiting for, the scores, the open bugs. Updated at every step.
- **A message at every step change** with what was seen, pictures or a
  short clip, and what is still wrong, in plain words.
- **His gates** (★): he plays, and the stage does not close until he says
  go. Anything he reports reopens the stage.
- **The shortlist** at each discovery round: the explorers' proposals,
  ranked, for him to strike out or add to before anything is built.

## 3. Rules every agent follows

1. **Read first:** sections 1–4, your row in section 6, the design, and
   `docs/lights/CONTRACTS.md` and `docs/lights/HOW-TO-WORK.md`.
2. **Your worktree and branch** (`lights/<stage>-<owner>`), nothing else.
   Commit after every unit. Never push. No sub-agents.
3. **Your files:** only the paths your row gives you, plus your tests. A
   frozen contract that blocks you: write `docs/lights/requests/<you>.md`,
   work behind a local cast, say so in your report.
4. **Task loop**, for every unit:
   - [ ] Write the tests your row names; run them; see them fail.
   - [ ] Implement until they pass.
   - [ ] If the unit draws something: one look at it in the real game
         (`tools/turn.sh gpu`, one short run at 1440×900), and fix what
         looks wrong. Logic is proven by its tests, not by a browser.
   - [ ] Typecheck and lint clean on your files; translations in.
   - [ ] Commit.
5. **Looking is part of done.** Anything that can be seen is judged from
   the whole-map view first ("could a stranger name it in two seconds?"),
   then close. Anything that moves is judged from a recorded strip of
   frames, with the clock running.
6. **Keep a running note** at the top of your requests file: what is done,
   what is next, the numbers. If your context runs low, stop at a clean
   commit and say exactly where you are.
7. **Report:** branch and head; what works, with the pictures you looked
   at; what does not; what you changed outside your files; what you did not
   try. Plainly.

## 4. The bars

**Verifier (on call only).** Real mouse, wheel, keys and touch only. Tries what a
curious, impatient player tries: every limit of the camera, every tool on
every target, every moment to leave, reload or go idle, every size and
three languages. Looks at every screenshot. Fixes at the cause, with a
test, or returns it to its owner with exact steps. Keeps
`docs/lights/bugs.md`: one line a bug, most serious first, and an honest
NOT TRIED list. The stage does not pass with an open bug or an untried
item the orchestrator judges matters.

**Art director (step 4), 1–5 a line; below 4 on any line is a redo:**
- *Reads at a glance* from the whole-map view, by day, dusk and night.
- *Calm*: nothing flickers, pops, crawls or z-fights; motion flows.
- *Line and colour*: ink where a pen would put it; palette only; no
  blank surface bigger than a cell and a half.
- *Family*: sits beside Free build's house, tree and lighthouse as the
  same hand; nothing looks like a different game.
- *Commits to its theme*: a nation, a ruin, the mist each fill what the
  eye sees of them, never one token piece.
- *Motion*: weight, anticipation, nothing that shrinks or fades away.

**Play (Derek's own; the lines he is judging, kept here so owners build
toward them):**
- *Always something to do next*, and the screen says what, without the
  almanac.
- *Every action is answered* within a second, visibly.
- *Never waiting*: no stretch over twenty seconds with nothing to do.
- *It matters*: the choice just made changed something that can be seen.
- *One more thing*: on stopping, there is something wanted next and
  something that will be ready on return.
- *The story holds*: this chapter's mechanics feel like part of the tale,
  not bolted on.

**Gate (step 6), the orchestrator's own:** the full unit suite; the
standing checks (`nav-check`, `fly-check`, `sea-flicker`, each stage's own
check); the pacing simulator on 20 seeds; Free build's pixel and bench
proof; every picture and clip looked at; the run log written.

## 5. Layout and contracts

```
src/core, src/resolve, src/render, src/life …   the engine, sized by data
src/world/big/           the big world: generator, bands, landmasses
src/empire/              pure rules, no DOM, no three.js, no clock
  api.ts                 the frozen types (written in Stage 0)
  light.ts               great and small lights; the clear and seen masks
  blocks.ts gold.ts      stock; producers, chains by walking distance, rate
  people.ts happiness.ts towns, arrival, the five wants
  discover.ts chapters.ts   prizes; goals and what each chapter brings
  finds.ts towns.ts      wrecks, ruins, beacons; survivor towns, standing
  nations.ts battle.ts   the three nations; sea and land fights
  ships.ts army.ts       the shipyard's and barracks' menus; fleets, squads
  sim.ts                 the model players and the pacing table
  store.ts               saving one world and the empire's state
src/life/empire/         what is seen in the town and at sea
src/empire/jobs/         the mini-games
src/ui/empire/           the count and rate, the tray, The town asks, cards
docs/lights/             CONTRACTS.md, HOW-TO-WORK.md, STATUS.md, bugs.md
```

Stage 0 writes `src/empire/api.ts` and `docs/lights/CONTRACTS.md`: the
world (`size`, landmasses, bands), the masks
(`clear(x, z): boolean`, `seen(x, z): boolean`), the empire's state, the
stage the town's systems read (`empireOf(stage)`), the job interface, and
which owner owns which path in each stage. Later stages add to them only
through the orchestrator.

## 6. Stages and owners

"Proves done by" lists the tests an owner's row must add; every row also
needs the real-game evidence of rule 4.

### Stage 0 — Foundation ★ (the world, with nothing in it)

| Owner | Owns | Delivers | Proves done by |
|---|---|---|---|
| **Engine** | `src/core/grid.ts` and what reads the size, `src/resolve/**`, `src/world/big/**`, `src/app/**`, `src/empire/store.ts` | Size as data (Free build's 48 untouched); a generated world with the design's bands (section 5); an edit that costs what it costs on the 48 island, wherever it is; life and detail following the camera; one-world save; the `?empire=1` shell with the old lattice code deleted | `keys on a 48 map are unchanged`, the scenario digest identical, `district resolve equals whole resolve` on random edits, `an edit in a full world is under 16 ms`, Review Focus 4 |
| **Look** | `src/render/**` | A calm sea with nothing floating in it; the mist as one still gradient over land and sea; the soft ring at the light's edge; seen shapes in pencil; the flat map at far zoom showing clear, seen and unknown; fly mode and the rebuilt controls on the big world | `tools/sea-flicker.mjs` (clock running, both pixel ratios) at zero; `nav-check` and `fly-check` passing on one world; 60 fps on this Mac at every zoom, 30 on the slowed phone page |
| **Light** | `src/empire/light.ts`, `src/empire/api.ts`, the gate on edits | Great and small lights (design 6), the clear and seen masks kept up to date as the player builds, the refusal over mist with its one line, a lost light sleeping its land | `a small light needs a great light within 45`, `fences and bridges are not lights`, Review Focus 2 |

Then: Join, Art (the mist, the sea, the map, the light's edge), Derek.

**Gate 0 ★:** Derek plays a world with nothing in it but the landing's
clearing, free blocks, the mist, the boat's view and the map. He says
whether the world itself feels right. Nothing is built on it before he
does.

### Stage 1 — Chapters 1 and 2: Landfall, Staying ★ (the loop)

| Owner | Owns | Delivers | Proves done by |
|---|---|---|---|
| **Rules** | `src/empire/{blocks,gold,people,happiness,discover,chapters,sim}.ts` | Blocks; producers and the rate; chains by walking distance; ripe bonuses; people arriving; the five wants and the multiplier; discovery prizes; the goals of chapters 1 and 2; away earnings; the simulator | A test per rule of design 7; `never stuck` on 20 seeds; the pacing table for three kinds of player |
| **Town** | `src/life/empire/**` | The wreck and its timbers, the first fire and night, settlers arriving by boat, gold rising from buildings, ripe bubbles and the people gathering, goods carried along chains, the flag going up, a happy and an unhappy town looking different | Life tests for each; strips of frames of each moment |
| **Interface** | `src/ui/empire/**` | Gold and its rate, people, the happiness face; the gold card; the Blocks count and special pieces on the tray; The town asks (the goal, three to discover, the lowest want); the opening | Browser tests: the opening to the flag with real input, both sizes |
| **Jobs** | `src/empire/jobs/**` | Fishing and felling, from the hand button, paying blocks or gold, with their taper | A test per job's rules; each played through, both sizes |

**Gate 1 ★:** from landfall to a flagged town of a few dozen people that
earns by itself, in about fifteen minutes, and something to come back to.

**Discovery round A** follows Gate 1 (the core loop is where new ideas pay
most).

### Stage 2 — Chapter 3: Into the mist ★

| Owner | Owns | Delivers |
|---|---|---|
| **Voyage** | `src/empire/finds.ts`, the helm job, `src/life/empire/sea/**` | The boat repaired; the helm as the exploring mini-game; seeing; the finds placed by the generator (wrecks, ruins, dead beacons, woods, shoals, chart fragments); diving; landing at a beacon and relighting it |
| **Light and pieces** | the Lighthouse as a great light, ruins | The Lighthouse piece and its rising price; ruins that can be mended once lit and count as discovered; the land waking as light reaches it |
| **Interface** | the map | Clear, seen and unknown on the map; a find's card; the bell and the name when something is found |

**Gate 2 ★:** sail out, find things, relight a beacon, build on a new
shore.

### Stage 3 — Chapter 4: Not alone ★

| Owner | Owns | Delivers |
|---|---|---|
| **Towns** | `src/empire/towns.ts`, survivor towns in the generator and in life | The first survivor town within a skiff's reach; its banner and standing; its boat coming to the player; trade routes set on the map; what it wants; gifts |
| **Defence** | raiders, `src/empire/nations.ts` (raiders only), Cannon, Mend, powers | Raiders out of the mist; cannons and their crews; no rebuilding by itself; Mend for blocks or gold; powers bought with gold and counted; the fire brigade; Review Focus 1 |

**Gate 3 ★:** a first friend, a first trade, a first raid that costs
something and can be answered.

### Stage 4 — Chapter 5: The town works ★

| Owner | Owns | Delivers |
|---|---|---|
| **Rules and Town** | every producer and good of design 7.2 | All chains seen end to end; barns that gather by themselves; the sawpit and quarry (new recognised buildings); festivals and the fun want; a second town by Flag |
| **Ships** | `src/empire/ships.ts`, the shipyard | The shipyard's menu; cog and galleon built on the slip and launched; traders on their routes, seen |
| **Jobs** | hunting; harvest, shearing, herbs, honey | Each from its hand button |

**Gate 4 ★:** a town that hums: goods flowing, the rate climbing, the
player's hands free.

**Discovery round B** follows Gate 4.

### Stage 5 — Chapter 6: Across the water ★★

| Owner | Owns | Delivers |
|---|---|---|
| **Nations** | `src/empire/nations.ts`, their forts, fleets and look | The three nations in the generator; noticing the player; assaults on the player's shore (bombardment, landings); their strongholds |
| **Fleet** | `src/empire/battle.ts` (sea), commanding from the map | The war galley; "Send the fleet"; the sea fight from the flagship's helm with broadsides; ships that follow or guard |
| **Army** | `src/empire/army.ts`, `battle.ts` (land), the barracks | The barracks' menu; squads that drill, defend and sail; the landing and the fort; leading from the banner; bridges of any length |

Built in two halves with a gate each: **Gate 5a ★** the Red Sails, from
their first assault to their fort falling and their mist clearing; **Gate
5b ★** the Iron Fleet and the Grey Court.

### Stage 6 — Chapter 7: The Great Light ★

One owner for rules and one for what is seen: the ruined capital, the five
stages of the rebuild, the lighting, the mist lifting off the world, and
the game going on after.

**Gate 6 ★**, then **Discovery round C**.

### Stage 7 — Final pass ★

- The art director scores the whole game once more; the play director
  plays it from landfall to the Great Light with the clock moved on for
  the days between; one fix pass.
- A translation read-through by a fresh agent in each language family.
- The verifier's whole log is re-run against the final build.
- The full gate on GitHub Actions (a push of `preview/lights`: Derek's
  yes needed first), then his release sign-off. Nothing goes live before
  it.

## 7. Discovery rounds

1. **Two explorers**, in parallel, each plays what exists for an hour of
   game time with different briefs (one as a builder who loves layout, one
   as a player who wants to fight and explore). Each returns proposals: the
   thing by name, the exact rule in the game's own terms, what the player
   sees, what it needs, a picture or sketch from the running game as
   evidence of the gap, how often it would matter, its cost. Plus a list
   of what felt dull or broken.
2. **The orchestrator curates**: removes what does not fit the story,
   scores the rest by delight × how often ÷ cost, and writes the shortlist.
3. **Derek sees the shortlist** and strikes out or adds.
4. **Two builders** build what is accepted, each proposal with its test
   and the explorer's evidence scene rendered again to show the gap is
   closed; then steps 4–7 of the stage loop.

## 8. Start state and what happens first

- Stopped now: every agent still working on the lattice (the merge of the
  steady tray, the fly-across fix, the fourth bug bash). Their branches are
  kept, not merged.
- Carrying on into Stage 0: the one-world engine (`empire/oneworld`) and
  the calm sea (`empire/calm`); the boats-and-docks fix, which is
  engine-independent.
- Carried over when its stage comes (design 15): the rules engine and
  simulator, the jobs, Cannon and Flag, the war buildings and squads, the
  towns' standing, the flat map's drawing, the controls, the translations.
- About 40 agent runs in all. A stage is a few hours of building and then
  waits on Derek, not on browsers.

## 9. Self-review against the design

- Design 5 → Stage 0 Engine. 6 → Stage 0 Light, Stage 2. 7 → Stage 1,
  Stage 4. 8 → Stage 2. 9 → Stages 1, 2, 4. 10 → Stage 3. 11 → Stages 3,
  5. 12 → Stages 4, 5. 13 → Interface in every stage. 4's chapters →
  Stages 1–6 in order. 14 and 15 → sections 1 and 6. 16 → Global
  Constraints, Stage 0.
- Review Focus 1–5 each have an owner and named tests.
- Thin spots: the nations' looks have no reference art (the art director
  sets the bar in Stage 5); the phone's performance at the world's full
  size is unproven until Gate 0.
