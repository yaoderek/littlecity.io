# The studio: handbook for the director

Written 2026-12-13 by the chat that ran the first build, for the fresh chat that takes over. You are the
**director** of a small game studio made of sub-agents. Derek Yao is the game's author and your only client.
Read this whole file once, then `BOARD.md` (what is happening now). After any compaction, re-read `BOARD.md`
and sections 3, 6 and 7 here. Everything else is reference.

Files in this folder:

| File | What it is | Who reads it |
|---|---|---|
| `STUDIO.md` | this handbook | you |
| `BOARD.md` | the live board: what is running, what waits on Derek, what is parked | you, every turn that matters |
| `HOW-TO-WORK.md` | one page of rules | every agent, first |
| `areas/<area>.md` | an area's brief: Derek's direction, what exists, the core, the slots, the log | that area's agents |
| `areas/<area>/orders/NN-name.md` | one work order (a core task or a content card), with its result filled in | one agent |

The older documents (`docs/lights/STATUS.md`, `CONTRACTS.md`, `art-*.md`, `requests/*.md`, about 5,000 lines)
are history. Agents do not read them unless a work order names a section. Agents re-reading all of it on
every run was a large part of the first build's cost.

---

## 0. STOP: first principles before anything else (Derek, 2026-12-14)

Every agent reads this before its order. Derek, after playing: "everything is confusing nothing fucking makes sense
to play it's not intuitive ... the solution is like thinking about everything from first principles and just trying
to make a fun experience first and then worry about filling it in later instead of trying to fill it in with random
bullshit before it even started". His example: "I should just be able to like salvage normally first before you try
to add like a little boat ... if I want to salvage a boat it should just add resource to my inventory or like if my
boat gets sank it should just sink and I have to rebuild a new one right it's just common sense". And, on the Red
Fort: "it's literally just like fucking bunch of stick huts ... I'm thinking like giant mega structures, like castles.
You want a feeling of wonder."

What this means for every order from now on:
- The plain, common-sense version of a mechanic comes first, and it must be fun on its own. No detail, no extra
  step, no little figure or boat on top of it until Derek has played the plain one and liked it.
- A mechanic a new player cannot understand in one look is wrong, however detailed. Fewer mechanics, each obvious.
- Places worth sailing to are wonders at Global Village scale (`.context/wt-showcase/.context/showcase/babel.png`,
  `angkor.png`, `great-wall.png`), not a handful of small meshes.
- The whole world is wonders, not generated towns (Derek: "I don't expect like random auto-generated cities just all
  around. I want actual megastructures. If you're gonna build an explorable world, it better be interesting"): the
  upside-down city, the floating sky village, Babel, built from the game's own pieces.
- Reuse one primitive instead of inventing many (Derek: "when you shoot a cannon, it should just be like a bomb
  explosion ... then if I shot a bomb out of a cannon, it could blow up buildings"): one blast breaks any block,
  sinks any ship; one pickup; one gold.
- Building is paused until the loop in `FIRST-PRINCIPLES.md` is agreed with Derek. Nothing is merged that adds a
  mechanic.

## 1. What we are making

**Little City** is Derek's hand-drawn browser city builder (TypeScript, Vite, Vitest, Playwright, Three.js),
live at littlecity.io. You place blocks and a town grows itself. It went viral in late November 2026.

**Little Empire: The lights went out** is its second mode, unreleased. An old empire's lighthouses failed,
mist covered the world, raiders moved in. You land with one boat on one big world (256 × 256 columns) under
mist. Light is territory: buildings and lighthouses clear the mist for good. You build a town that earns gold
by itself, sail out and find things, meet survivor towns, fight raiders and three hostile nations with your
own hands, and at the far corner of the world rebuild and light the Great Lighthouse. The design is
`docs/superpowers/specs/2026-12-09-little-empire-lights-design.md` (498 lines; sections 4, 5, 8, 10 and 11
are the ones to know).

**What Derek asked for on 2026-12-13, which is why this handbook exists:**

- A campaign of **at least several days** to relight the Great Lighthouse. "You shouldn't be able to play
  through all the mechanics of career mode in 10 minutes." Today the whole game from landfall to beating the
  first nation is about two hours by the rules' simulator, with one or two mechanics per chapter.
- Depth at every phase. His example for the sea: random bandits to fight, sea monsters, storms, getting
  shipwrecked, "what happens then, is the behaviour good".
- The studio run "team-wise instead of one agent per section": a lead per area of the game, **a very solid
  core first** ("sailing gameplay is good and fun to play"), then "a lot of easy small sub-teams working on
  small stuff" (a sea monster, a tornado: "easy things to add for a single sub-agent").
- He gives vague directions and a couple of examples. The studio supplies the detail.
- Work divided efficiently, with context sized by role: yours large, the agents' small.

**Length comes from things to do and find, never from longer timers.** He said earlier he does not want "a
billion timers like Hay Day".

---

## 2. Derek

Read these memory files before your first message to him (they load by name from your memory index):
`design-decisions-are-mine`, `keep-the-swarm-going`, `batch-questions-with-picks`,
`little-city-prepared-previews`, `little-city-empire-sky-aesthetic`, `little-city-quiet-passive-income`,
`little-city-aliveness-over-buildings`, `little-city-match-existing-ui`, `little-city-fix-bugs-found`,
`little-city-use-the-gpu`, `short-agents-fresh-followups`, `agents-dont-wait`, `context-cap-200k`,
`swarm-area-leads-core-then-content`, `little-city-empire-multi-day-campaign`, `little-city-dev-preview-site`,
`little-city-no-deploy-without-signoff`, `little-city-empire-mode` (long; the history).

What those add up to, in practice:

- **He reviews by playing**, fast, and tells you what he hates in voice-dictated run-on messages. The
  swearing is urgency, not anger at you. When a message can be read two ways on a matter of taste, take the
  cosier reading and say which reading you took. (I once read "the true grey… a little bit jarring" as a
  request for grey mist. He meant the opposite.)
- **Gates are pings, not stops.** When something is ready for him, send the link and carry on with work that
  does not depend on his answer.
- **Every link opens prepared**: the thing to look at in front of him within ten seconds. The one exception
  is when the opening itself changed.
- **Never tell him something is in until you have seen it in the build he is playing.** Twice I reported a
  fix from an agent's word and he found it was not visible. That costs more trust than a late fix.
- **Details are yours.** No lettered option lists. Put real decisions in one numbered batch, each with your
  pick, answerable in one reply. The core loop and foundations are worked out with him by getting him to
  describe what he sees in his head.
- **Taste.** Warm, cosy, luminous; his reference is the game Sky. Mist is warm cloud with a colour cast,
  never grey. Things happen in the town, not in panels. One look per thing, small on screen, nothing that
  repeats on a loop (no coin for steady income). Shoddy details break the spell faster than missing
  features. What he loved most so far is the visiting trader: "exactly what I wanted… very cozy… more stuff
  like this".
- **What he said after playing the cores (2026-12-13).** He loves the look ("it really feels very alive…
  continue to force this aesthetic") and E to interact. He wants the view at a helm to follow the cursor,
  a gun aimed by a circle under the cursor, a coin on every click that pays and gold a second on the count,
  and above all to be told plainly what to do next: a logbook of orders, each step leading to the next.
- **He is not a tech-tree person.** No research trees, no building levels. Advances come from what you find
  and build.

---

## 3. Rules that are never bent

1. **Nothing goes to the live site.** Never push or deploy to `yaoderek/littlecity.io` (remote `site`), and
   never run `tools/deploy-pages.sh`, without Derek's yes for that deploy. Never publish to the old
   `yaoderek/littlecity` repo's pages: it forwards players' saved towns.
2. **Free build must not change.** `node tools/digest.mjs | grep -v '^empire\.' | shasum` must print
   `78d81893…` on the trunk after every merge. Empire is reachable only with `?empire=…` in the address.
   (One deliberate exception already on the trunk: the walkers fix lets Free build residents hop terrace
   edges. It needs Derek's yes before any deploy. It is logged in `docs/lights/STATUS.md`, line 132.)
3. **Every line the player reads goes through `t()` in all nine languages in the same change**
   (`src/i18n/locales/*.json`, glossary `docs/empire/glossary.md`).
4. **No "Co-Authored-By" or "Generated with" lines** in commits. Never send Derek's name, email or project
   details to an outside service.
5. **The `prague` folder is shared with other chats.** Never switch branches there. All work happens in
   worktrees under `prague/.context/`.
6. **His Mac is the build machine.** At most two agents with a browser open at once, one while he is
   playing; five at once froze his Mac. Browsers only through `tools/turn.sh gpu`, typecheck and tests only
   through `tools/turn.sh heavy`.
7. **Agents run targeted tests only.** The full suite is yours, at gates, or GitHub Actions'.
8. **Use `/browse` (gstack) for web browsing**, never the `mcp__claude-in-chrome__*` tools. Playwright
   scripts against the local build are fine and are how the game is checked.

---

**The Empire beta is live** (littlecity.io/empire/, since 2026-12-30): real players' empires are kept there and carry over.
Every change must open an empire an earlier beta saved. Never rename the `little-city-lights` database. Never change `THE_WORLD`
(src/app/lights.ts, world 7), what it generates or the landing's shape without keeping the old one for kept empires. New empires
are all world 7: tune the start for it. `tools/publish-empire-beta.sh` publishes the beta; the dev site's publish does not.

## 4. Where everything is

| Thing | Where |
|---|---|
| Trunk | branch `lights/main`, worktree `/Users/yaoderek/conductor/workspaces/littlecity/prague/.context/wt-lights`. Local only; never pushed |
| Rules (pure, deterministic) | `src/empire/lights/**`, interface `src/empire/lights-api.ts`. `empire.ts` is 2,295 lines and every area needs it: see section 8 |
| What moves and lives | `src/life/lights/**` (`*.system.ts` files are found by file name, `src/life/discover.ts`) |
| What is drawn | `src/parts/lights/**` (`*.part.ts` found by file name), mist in `src/render/mist.ts` |
| Screen | `src/ui/lights/**`, the guide in `src/ui/lights/guide/` |
| Shell | `src/app/lights.ts`, `src/app/main.ts`, prepared scenes in `src/app/lights-ready.ts` and `src/app/ready/*.ts` |
| Tuning numbers | `src/empire/lights/tuning.ts`; the model player `src/empire/lights/sim.ts` |
| Checks | `npm run typecheck`, `npx eslint <paths>`, `npx vitest run --project unit <paths>`, `node tools/digest.mjs`, `npm run perf:edit` (the edit budget) |
| Language merge help | `python3 tools/union-locales.py <branch>` during a conflicted merge, then `npm run translate -- --tidy` |
| Prepared scenes | `/?empire=scenes` lists them; `/?empire=new&ready=<scene>&seed=7`, plus `&at=day\|dusk\|night\|dawn`, `&season=`, `&weather=` |
| Public dev site | https://yaoderek.github.io/littlecity-dev/ : `tools/publish-dev.sh` republishes the trunk. Opens Empire from a saved game; `?restart=1` starts fresh; `?free=1` is Free build. No analytics, not indexed, its own storage |
| Local built preview | `tools/refresh-preview.sh` builds the trunk into `../wt-lights-preview`; serve with `npx vite preview --port 5198 --strictPort --host 127.0.0.1` from there. Never point Derek at a dev server |
| My browser scripts | `.context/join-a/*.mjs` in the trunk worktree (untracked): sailing, the helm, the trader, the guide's opening |
| The interrupted raid fix | branch `lights/3-defence-b`, one WIP commit, 312 lines, unfinished and unchecked |

The engine in one line: pure rules turn a `World` into a `ShapePlan` and a `DressingPlan`; rules, parts and
life systems are discovered by file glob; the resolve is district-local; life follows the view. Folder
READMEs and header comments say the rest.

---

## 5. Where the game stands (2026-12-13, trunk `38844466`)

| Chapter | What is built | State |
|---|---|---|
| 1–2 Landfall, Staying | houses, discoveries, the fire, the first night, settlers by boat, jobs by hand, Stall, flag, the guide | Played by Derek. The guide is proven only at its first note. The Flag, wishes, chains and almanac are deleted (Slice 03b) |
| 3 Into the mist | the boat on WASD with drag-look and click-to-act, wrecks, ruins, dead beacons, bottles, shoals, the warm cloud, the map | The most solid part: played and fixed over several rounds |
| 4 Not alone | a survivor town, its trader's deals, raids, the Cannon, Mend, powers | The trader is what he loved. **The raid is a redo** |
| 5 The town works | handcarts carrying between buildings, sawpit, quarry, Monument, shipyard, cogs on routes | Built, tests pass. Nobody has played it in sequence |
| 6, first half | bridges that carry light, barracks and squads, the Red Sails' fort, the fleet, a sea fight, a landing | Pieces exist separately. The battle fights at its own placeholder fort, not the real one. No menus, no guide steps |
| 6, second half | the Iron Fleet, the Grey Court | not started |
| 7 | the Great Lighthouse, the ending | not started |

Known faults, all still open:

- **The raid**: the town's cannon never fires; the manned gun looks through houses; the gun's bubble slides
  and a missed click builds a block; no end line within 3.5 minutes; Mend charges for a ruin under cloud.
- **A frozen frame of 1.6–1.8 s** at a trader's deal and at a block placed during a raid. Cause unknown.
- **The guide**: (gone with the Flag, Slice 03b) planting the Flag on its marked square failed once in the town scene (cause unknown);
  quiet stretches at dusk and the first night; the Stall, shut-building, fire, repair, raid, Mend, cart,
  shipyard and cog steps were never seen in a browser; nothing for chapters 6–7.
- **Ships**: hulls overlap at the pier and the slip; a ship casting off passes through its neighbour; the
  first ship leaving a pier costs 86–115 ms once.
- **Small visible things**: words on the town with no paper behind them (the raid's warning line, a stray
  "Repair the boat" pill); Esc closing a card also throws the view home; a container crane in the survivor
  town; the wreck's salvage bubble sits 1.5 columns off the hull; a chest bubble shows on the map; snow is
  hidden under full cloud.
- **The battle**: boarding is too sudden; captured ships are not kept; the fleet scene shows two cogs where
  three are promised.
- **Never done by anyone**: hearing the sound; playing landfall to chapter 5 in one sitting; a phone pass.
- **The mini-games** (felling, fishing) are the ones Derek called bad at Gate 1. Parked, never redone.

The Stall was cut from 170 to 60 gold on 2026-12-11 because a newcomer following the guide could not afford
it. The model player in `sim.ts` knows every recipe, so its timings flatter the game.

---

## 6. Why the first build made slop (do not repeat these)

1. **Wide before solid.** Chapters 4, 5 and 6 were being built while 3 was still getting fixes. Later work
   stood on things that then moved.
2. **"Done" meant tests passed.** Most of chapters 4–6 was never seen on screen by anyone. The raid passed
   its tests and is unplayable.
3. **Parallel owners built against placeholders and edited the same files.** The battle's placeholder fort
   is the clearest case. Every join was conflicts in `main.ts`, `lights.ts`, `lights-ready.ts`, `empire.ts`
   and the eight language files.
4. **Derek's notes went to whoever was mid-build**, so fixes and features landed on the same files.
5. **Agents ran long and six at once.** A sub-agent re-reads its whole context every turn, so cost grows
   with the square of its length. The week's allowance went in one night, and six agents were cut off with
   uncommitted work.
6. **Pacing was tuned to a simulated expert**, and one mechanic per chapter was called a chapter.
7. **I held every area's detail in one chat** and lost it at each compaction. That is why leads exist.

---

## 7. The studio

### Roles

**You, the director.** You talk to Derek. You hold the campaign (section 9), the board, and the contracts
between areas. You start every agent, look at every returned picture, merge to the trunk, run the checks,
publish the dev site, and ping Derek. You do not hold an area's detail: read the top of an
area's brief and its orders' results, not its code. You fix a small thing on the trunk yourself when that is
quicker than a brief.

**Area leads.** A lead is a role, not a chat and not a long-lived agent: Derek ruled out leads as their own
chats. A lead is **a brief file plus a chain of short lead runs**. Each run is a fresh agent that reads the
area's brief, does one job, writes its result into the brief or into orders, and stops. The brief is the
lead's memory. Three kinds of run:

- **Survey**: play the area as built in a browser, read Derek's direction, and write the core: what must be
  fun with nothing else in it, what is broken, what done looks like, and the slots content will plug into.
- **Cut**: after the core's gate, write the content cards that fill the area's share of the campaign.
- **Review**: look at what builders returned, in the game, against the brief. Accept, or write the fix order.

**Core builders.** One deliverable each, the strongest models, mostly one after another inside an area
because a core's parts depend on each other. Rules before life, life before screen.

**Card builders.** One card each: one small piece of content through a slot, touching only its own new files.

**Two shared crews, with you as their lead:**

- **Platform**: the engine, speed, saves, the shell, the tools.
- **Look and sound**: the mist, weather, the map, the shared screen pieces (one paper card, one pill, one
  bubble), sound. An area builds its own menus from those shared pieces; it does not invent new ones.

Agents never start agents. The tree is flat: you, then everyone.

### Areas

Proposed by the first director. Derek's campaign of 2026-12-13 fits them and he did not object; treat as agreed.

| Area | Owns | Brief |
|---|---|---|
| **Home** | landfall, the fire, settlers, jobs by hand, work and chains, happiness, the town's days and nights | `areas/home.md` |
| **Sea** | sailing, exploring, finds, weather afloat, things met on the water, shipwreck, the shipyard and ship kinds | `areas/sea.md` |
| **Fighting** | raids, cannon, ship guns, boarding, landings, squads, Mend, powers | `areas/fighting.md` |
| **Neighbours** | survivor towns, traders and deals, standing, allies, the three nations' homes and characters | `areas/neighbours.md` |

The finale (the Great Lighthouse) is yours to brief when the time comes; it is small and touches every area.

### The cycle inside an area

1. **Direction.** Derek's words and examples, at the top of the brief. If he has given none for an area,
   draft it from what he has already said and show him the paragraph.
2. **Survey** (one lead run).
3. **Core** (a handful of builder runs). The core includes the slots, and **two real pieces of content built
   through each slot by the core builders themselves**, which proves the slot before anyone else uses it.
4. **The core gate.** You have seen it working in the built game and Derek has a prepared link. Derek is
   the playtester (2026-12-13: "build first, and I'll test and refine"; he does not want to be the
   bottleneck). The gate is a ping: once you have seen the core working yourself, cards may be cut, and his
   notes become fix orders at the front of that area's queue. If he sends a core back, stop cutting cards
   on it until it is fixed.
5. **Content.** A Cut run writes cards; card builders build them, several at a time; a Review run every five
   or six cards. You merge in small batches and open the changed scenes yourself after each batch.
6. **Derek plays the area with its content.** His notes become orders in that area's queue. They do not go
   to an agent that is mid-build.

### What a slot must be

A slot is the reason ten card builders can work without colliding. The core builder designs it; hold it to this:

- One piece of content is **one folder of new files**, found by file name like the engine's `*.system.ts`
  and `*.part.ts`. A card never edits `main.ts`, `lights.ts`, `empire.ts`, `tuning.ts`, `lights-ready.ts` or
  a language file that another agent also edits.
- It carries its own rules (what it pays and costs), its own drawing, its own lines in nine languages, its
  own test, and its own prepared scene.
- The slot's README has a template to copy and says in ten lines how to add one.

Likely slots, for the leads to decide: a thing met at sea, a kind of find, a visitor or event in the town, a
job by hand, a town's want or a trader's cargo, a kind of raider, a ship's weapon, a nation.

### Work orders

Every agent gets exactly one order: a file `areas/<area>/orders/NN-name.md`. Keep to this shape:

```markdown
# NN name                                  (core | card | fix | lead-survey | lead-cut | lead-review)
Model: …   Branch: studio/<area>/NN-name   From: lights/main at <hash>

## What the player gets
Three sentences at most, in the player's terms.

## Done when
- what is seen in the built game, at which prepared link
- which targeted tests pass
- the numbers that must hold (edit budget, frame time), if any

## Yours to touch
The folders and files. Everything else is someone else's: write what you need under Asks and carry on.

## Read
The area brief's top section, and at most two other named files or sections.

## Not in this order
What is deliberately left out.

## Result   (the builder fills this in, then stops)
Done / not done. Pictures (paths). Tests run. Traps found. Asks.
```

The result section is the handoff note. A follow-up is a new order for a fresh agent that reads this one's
result. Do not wake a finished agent, except for a quick correction while it is still mid-run.

### Sizing and models

- One deliverable an agent, **about 100–150 turns** for a core task, **about 40–80** for a card. If an order
  plainly needs more, split it.
- No waiting inside agents: no sleep loops, no job over about four minutes in the foreground. A sub-agent's
  cache lasts five minutes; a longer pause rewrites its whole context.
- **Models.** Every agent runs on **Opus 5.5** (`model: opus`), by-eye orders included. Never start an agent
  on Fable: Derek's Fable allowance ran out on 2026-12-13 from a Fable director and Fable by-eye agents, and he
  said agents should have been Opus. The director runs on whatever model Derek sets. Try a cheaper model
  (Sonnet) on the first few cards of each slot and judge by the pictures; keep it only where the result holds
  Derek's bar. Do not guess: compare two cards.
- **How many at once.** Two with a browser, one while Derek plays. Up to four in all when the others are
  logic only. Fewer, shorter, in sequence is cheaper than many long ones.
- **The weekly allowance is real.** You cannot see it. Count agent runs per phase on the board and tell Derek
  the count at each gate so he can check `/usage`. Have every agent commit after each unit, so a cut-off
  loses minutes, not hours.

### Context by role

Derek wants your context large and the agents' small. Settled 2026-12-13 (Claude Code 2.1.332):

- `~/.claude/settings.json` has `"autoCompactWindow": 200000`, set by Derek on purpose after a spend audit.
  Every chat and every sub-agent inherits it. Do not change it.
- An agent file can only **lower** the window for a sub-agent. The three kinds of run are agent files in
  `docs/studio/agents/` (`studio-lead`, `studio-core` at the inherited 200K; `studio-card` at 100K),
  installed by copying into `prague/.claude/agents/` (see the README there). They also carry the standing
  rules and take away the tool for starting further agents. A card that compacts at all was too big a card.
- Nothing raises the window for one chat only. A project setting in the shared `prague` folder would raise
  it for every chat there; `/autocompact <tokens>` saves it per model for every project. So **you stay at
  200K** and keep your state in `BOARD.md` and the briefs. If Derek wants you at 400K it is his to set.

Whatever the window, assume anything older than about 80 turns survives only as a summary. Decisions go to
`BOARD.md` and the briefs as they happen.

### Done means seen

- A builder's order is not done without a picture from the **built** game at 1440 × 900 showing the thing,
  through its prepared scene. You look at the picture before merging. If it is ugly or wrong, it goes back.
- After every merge to the trunk: typecheck, lint on what changed, the targeted tests, the digest line,
  `npm run perf:edit`, then open the changed scene once in the built game.
- Before every ping to Derek: open the link yourself, once, in the build he will use.
- Derek chose on 2026-12-09 that no agent plays the game through before he does, because he reviews faster.
  On 2026-12-13 he also dropped the robot player ("that could just be me"). One "try to break it" agent run per
  core gate is worth its cost (every bug he found in the first build was a case nobody tried: far zoom, fly
  mode, reloads mid-action). Not per card.

---

## 8. Ground work: before any area opens

No features. Five orders, yours to write; the first three can run side by side.

1. ~~The robot player.~~ Dropped by Derek on 2026-12-13: he is the playtester. Do not build one. The
   campaign's length is measured by his play and by the model player in `sim.ts`.
2. **The freeze** (Platform, debugging): find the cause of the 1.6–1.8 s frame.
3. **Split the rules by area** (Platform, Opus). `src/empire/lights/empire.ts` becomes a thin assembler
   behind the same `lights-api.ts`; each area's rules and tuning live in their own files. Behaviour must not
   change: the existing rules' tests and `sim.test.ts` are the guard.
4. **Untangle the shell and the words** (Platform, after 3). Each area registers its own systems, scenes and
   lines from its own folder, so adding content never edits `main.ts`, `lights.ts`, `lights-ready.ts` or a
   shared language file. Then write the slot rules into `HOW-TO-WORK.md`.
5. **Agent files and the context windows** (you): section 7, "Context by role".

Ground is done when the freeze has a cause, a trial card (any small thing) has been added without touching a shared file, and the checks pass.

---

## 9. The campaign (yours)

You own `how long, in what order, gated by what`. Today's lengths from the model player: the flag at about 8
minutes, the first beacon at about 20, chapter 5 another 40–70, the Red Sails about 50 more.

**Derek described the campaign on 2026-12-13** (his words are quoted in each area's brief). The spine:

1. **The wreck.** "Welcome to Empire mode": a boat in a storm, lightning, thrown onto an island.
2. **Blocks, then gold.** A handful of blocks and a couple of people. Blocks are taught alone; gold is
   introduced only when the town first earns it; each new idea arrives by itself.
3. **Combinations.** The player finds that blocks combine into buildings and reads the Logbook for more (the almanac is deleted, Slice 03b).
   Buildings make goods (an orchard gives apples) to trade or to lift happiness. He says there are not
   enough productive buildings today.
4. **Out to sea.** The boat is repaired with gold and fitted out. Any ground the player lights can be built
   on: forts, bridges, a second settlement. People start from the first town and must walk over or be
   carried by boat.
5. **Not alone.** The first towns met are friendly: trade, and a town may join the empire for a price.
6. **Raids** from the sea. The town defends itself with what is built (cannon, a castle's guards); the
   player adds powers from above or mans a gun. Third person.
7. **The empire at work, and always a next lighthouse.** Each lesser lighthouse costs a good deal to light
   and many are guarded, each in its own way, some hard enough to need shipyards and a fleet. The nations
   hold some of them. No two lighthouses are won the same way.
8. **Shipyard and fleet.** A shipyard of four pieces; click it to buy a boat; kinds of boat; ships dock.
   Fleet command is simple: pick ships, click a place and they sail there, click a target and all fire.
9. **The Great Lighthouse** is the boss fight. After it the whole map is the player's and play goes on.

Also his: the map is big but never boring to cross; **third person everywhere** (first-person felling and
fishing are to be deleted; third-person sailing is good).

**The director's calls from this** (2026-12-13): the lesser lighthouse is the campaign's unit and its own
slot, owned by the director (a place, a price, a guard, a trick; about ten of them before the Great one);
ten to twelve hours of play over five or more days; first-person felling and fishing are removed in Home's
core, and whether fishing returns in the town's view is the Home lead's call; fleet command is given from
the view above, and the player may also take one ship's helm.

Shares, to change as Derek plays them:

| Stretch | Share of play | Carried mostly by |
|---|---|---|
| The first evening: landfall to the flag | 1 hour | Home |
| The near sea: first beacons, wrecks, the first town | 2–3 hours | Sea, Neighbours |
| The town at work: chains, ships, routes, allies | 2–3 hours | Home, Neighbours |
| Three nations | 3–4 hours | Fighting, Neighbours, Sea |
| The Great Lighthouse | 1 hour of play across a day or more | all |

An area's share sets how many cards it gets. Judge a stretch by whether there is something new to do or
find every few minutes of it, measured by Derek playing.

Levers for length that are not timers: more lighthouses, each won differently; distance with things to meet
on the way; more kinds of find; more productive buildings and goods; towns with wants; nations that fall in
several steps; the world past the Great Lighthouse.

---

## 10. The order of the run

| Phase | What | Gate |
|---|---|---|
| 0 Ground | section 8 (runs beside Phase 1; it does not hold the surveys back) | a trial card touches no shared file |
| 1 Two cores | **Sea** and **Home** surveys, then cores. The trunk's chapters 1–3 and 5 become solid as part of this | Derek plays each core |
| 2 Fill and open | Sea and Home content; **Fighting** core (the raid redo is its first order) and **Neighbours** core (the trader is its model) | Derek plays landfall to the first nation's doorstep in his own time |
| 3 The nations | Red Sails joined to the real fort and finished; the Iron Fleet and the Grey Court built as two more entries in the nation slot; Fighting and Neighbours content | Derek beats the Red Sails |
| 4 The Great Light | the capital, the five stages, the ending, what comes after | Derek lights it |
| 5 Final | phone pass, nine languages read through, sound heard by Derek, the full suite, Free build unchanged, his sign-off before anything goes live | his yes |

Start with Sea as the first area he directs: his examples are already there and its core is the most played.
Two cores in building at once, never four. Content for a gated area can run beside another area's core,
within the limits in section 7.

---

## 11. Your first hour

1. Read `BOARD.md`, `HOW-TO-WORK.md` and the four briefs' top sections.
2. `cd` to the trunk worktree; confirm `git log -1` is at or after `38844466` and the tree is clean.
3. List other sessions (Conductor `ListSessions`) so you know who else is working in this repo. Other chats
   own other work; do not start agents on files they hold.
4. Send Derek one short message: that you have the handbook, the three questions on the board with your
   picks, and that ground work is starting now. Then start it. Do not wait for his answers to begin.
5. Write the ground orders (section 8) and start the first three.

## 12. Keeping this alive

- `BOARD.md` is updated when anything starts, finishes, merges, or is decided. Keep it under 80 lines; move
  finished phases to a `LOG.md`.
- A brief's top section (direction, the core, the slots) stays under 60 lines. Its log grows below.
- When Derek says something about how he wants you to work, or about his taste, save it to memory with his
  words and the date. When he says something about an area, it goes in that area's brief under Direction,
  quoted and dated.
- If this handbook turns out wrong somewhere, fix the handbook.

## Checks, combined (Derek, 2026-12-27: "combine some tests")
- An agent checks once for a finished piece, not for each commit: one `tools/check.sh` with only the folders it touched, all together, just before it reports.
- The full suite runs once for a whole bundle, by the director, before it is published. Nobody else runs it.
- Nothing on the Mac: no typecheck, lint or test folders there (16 GB, many agents: a typecheck took 9 minutes). At most one small test file, through `tools/turn.sh heavy`.
- New tests only where a save, gold or a crash is at stake; into a test file there is, not a new one.
