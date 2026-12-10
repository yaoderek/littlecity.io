# Discovery round A: the first half hour

Explorer's report on chapters 1 and 2 of "The lights went out" as they stood on
`lights/main` on 2026-12-09 (after Gate 1, chapter 3 not yet in). Played at
`/?empire=new&seed=7`, 1440×900, as two players in turn: a builder who wants
the town to work well, and a restless player who wants things to do.

**How it was played.** Six scripted runs through `tools/turn.sh gpu`, about
nine minutes of browser time in all. Scripts and pictures are in the worktree
at `.context/discovery-a/` (not committed; every `r<n>-…png` below is there).

| Run | Script | What was real | What was skipped |
|---|---|---|---|
| 1 | `run1-newcomer.mjs` | The opening, the whole first night and the first morning in real time, real clicks | nothing |
| 2 | `run2-restless.mjs` | Felling by hand, on the beat, real clicks | the night |
| 3 | `run3-builder.mjs` | A town for twenty laid out through the gated hand; 45 s watched; the flag; the map | the night; blocks and gold granted by calling `jobPaid` (the cost by hand is in the log) ; ten minutes and two hours by `tick` |
| 4 | `run4-honest.mjs` | No grants: the Blocks tag, The town asks, the free discoveries, the stall's first coins | the night |
| 5 | `run5-after-flag.mjs` | Fishing played (two catches); 46 s hands off after the flag; a green; gold into blocks; the lighthouse | the night; grants as run 3; fishing started through `__lc.jobs.frame` because no hand offered it |
| 6 | `run6-moments.mjs` | The settlers' boat, a ripe bubble tapped and gathered, the flag going up, each watched | the night; grants as run 3 |

Not tested: a phone, sound, a second session on a real saved game, a pier
(three docks placed made no pier producer in run 5; I did not find out why).

---

## 1. How it plays now

### Minute by minute

| Time | What happens | How it feels |
|---|---|---|
| 0:00 | Dusk, a wreck on the sand, three figures, a ring of clear land in the mist, one line: "Get a roof up and a fire lit before dark". A House in hand, 6 Blocks. (`r1-00-opening.png`) | **Good.** The best first screen the game has had. A click in the mist gives one clear red line (`r1-01`). |
| 0:05 | Six blocks are placed in six seconds. On the grass by the fire the first house was a discovery (Lookout cottage: stars, +2 blocks, +8 gold); on the sand by the wreck it was nothing at all. Night falls, the fire is lit, the windows glow. | Good for ten seconds. Whether the first house pays is luck. |
| 0:10–1:45 | **The first night: 97 seconds.** Blocks at 0 six seconds in. The goal now reads "Keep the fire in till morning" and asks nothing: there is no hand, no bubble, nothing to tap. Three settlers stand by the fire. The first boat lands in the dark at +15 s; the count is not on screen yet. Trees and gardens are free but nothing says so. (`r1-04`, `r1-07-night-52s.png`: the same picture 46 s apart) | **The dullest stretch, at the worst moment.** A player would look away here, and some will not look back. |
| 1:45 | Dawn. The count appears (0 gold, +0.0/s, 3 people, 50). The tray gains Stall 50, Fountain 60, Windmill 90 and the home Flag. Goal: "Settle twelve people, get a stall earning and raise the flag". The sky stays dark another ten seconds. (`r1-10`, `r2-00`) | A good beat, then a wall: 0 to 4 blocks, 0 to 8 gold, and the cheapest thing costs 50. |
| 1:45–5:00 | **Where does gold come from?** One small hand bubble sits over one tree. In three mornings no fishing hand ever showed (28 s watched in run 4). Felling on the beat: 19 s, "1 block of timber" (`r2-04`). The town asks shows three unlabelled thumbnails (`r3-24`); clicked, they say orchard, park, plinth. An orchard of six free trees: stars, +2 blocks, +8 gold. | **A slog or a jackpot, by accident.** The honest path is chopping: one block per 19 s, six trees for a small house, no gold at all. The lucky path: paint four free squares of playing field and get +12 blocks and +48 gold (see section 4). |
| ~5:00 | The stall. First coin of 2 after 7 s, then one every 6.6 s. "+0.3/s". (`r4-10`) | Satisfying for twenty seconds. |
| 5:00–8:00 | Homes for twelve (24 house blocks). A house facing the plaza turns into a shop by itself: "Discovered! Shop". Windmill, four garden squares: a wheat field; the miller carries a sack; a boat every 50 s. Discoveries every half minute. (`r3-01`, `r3-12-watch-29s.png`) | **The best stretch.** This is the game: blocks become a town and the town starts doing things. |
| ~8:00 | The flag. People gather, the banner runs up over about twenty seconds, hats. At the usual zoom it is half hidden behind roofs and I missed it (`r3-22`); close in it is lovely (`r6-217-flag+17s.png`). Chapter 3's line appears: "Repair the boat and relight a dead beacon". | A small climax, easy to miss. |
| 8:00–15:00 | **The sag.** 3.4 to 4.4 gold a second, 1,000 gold by minute ten. To buy: a lighthouse (600, then 1,080) and blocks (55, 10% dearer each, for ever: 1,029 gold bought 11). The lowest want is "somewhere to play": one free 2×2 green took happiness from 67 to 100 and the rate from 3.4 to 4.36, and then nothing asks for anything. One bubble a minute from the orchard, worth 5 gold. Hands off for 46 s: coins every second, mowers, the miller, apple pickers, five picnics (`r5-12`): pretty, and the same each minute. | **Where a player stops: minute ten to twelve**, rich, with nothing they want to buy and nothing asking. |
| Back after two hours | "While you were away: 26,009 gold came in", small, under the count (`r3-27`). The tray is the same. Ten idle minutes of play changed only the number (979 to 3,164). | No reason to have come back. |

### What is already good

- The opening picture and the single line of goal.
- Discovery: the stars, the name written beside the building (`r3-01`, `r4-08`).
- Shops, a bakery, a wheat field appearing by themselves from blocks.
- People at work when you look closely: pickers with baskets of apples on
  their heads, the miller's sack, mowers with scythes (`r6-217`, `r6-226`).
- The big gold coins rising, and the apple in the ripe bubble (`r5-10`).
- A town of free playing fields looks wonderful (`r4-10`).
- The parchment map with the one green dot in it (`r3-26-map.png`).

### What the numbers said

- **Layout does not matter yet.** Every chain link in my town ran at full share
  (the longest walk was 7 steps; the bonus is full to 12). Carrying the stall
  to the far end of the lit land (19 columns) **raised** the rate from 3.33 to
  3.62, because the re-placed stall became the newest building, lost its worker
  ("oldest building first"), and that worker went to a shop (`r3-21`: nothing
  in the town shows the far stall is doing nothing).
- **Workers are the real limit** (one per three people: 7 workers for 12
  producers at 21 people), and the only place it shows is the gold card
  ("Shop: no one to work it", `r3-20`). The town drew farmhands mowing a wheat
  field the rules counted as unstaffed.
- **A free shop out-earns the bought stall** (0.36 against 0.3). Four houses on
  the plaza: "Shop ×4, +2.0/s".
- **By hand**: felling pays 1 block a go for ever; fishing pays 6, 6, 6, 6, 6,
  then 3, 2, 1, 1… a town day of fishing is about 36 gold.
- **Bubbles**: one tap was worth less than two seconds of the town's income
  (692 − 667 gold over 11 s at 2.97/s).

---

## 2. Proposals

Each: the rule in the game's terms, what is seen, the hook, what it needs
(S small, M medium, L large), how often it matters, the evidence.
Two resources stay two; nothing here is a panel; nothing must be done by hand
for the town to work.

### 1. Build up the fire  (idle loop)

- **Rule.** Tap the landing's fire: a price, like a special piece's. Bonfire,
  80 gold, reach 13 (now 10). Brazier on a cairn, 220 gold, reach 16. Beacon
  basket on a post, 500 gold, reach 19. A lighthouse (22) stays the next step
  at 600. Later the same verb on a relit beacon (16 → 19 → 22).
- **Seen.** The fire itself grows; the ring of clear land eases outward over
  three seconds and the mist draws back off new trees, a new stretch of shore.
- **Hook.** An upgrade whose pay-off is territory, and a choice with a cost
  against the stall (50) and the first blocks (55). Gold → light → land →
  buildings → gold: the loop the design describes, reachable at minute four
  instead of minute twelve.
- **Needs.** S to M. Light: the fire's reach as data per level. Art: three
  fires. Rules: three prices, saved. Interface: the price pill on a tapped
  thing.
- **How often.** Three times in the first twenty minutes; then every beacon.
- **Evidence.** After the flag: 808 to 979 gold and only a 600-gold lighthouse
  and blocks to buy (`r3-23`, `r5-21`); the lit land is 266 columns.

### 2. Sacks at the door  (idle loop: bottlenecks you can see)

- **Rule.** A link's share comes from carrying, not from distance alone. A
  source makes one load every 40 s. A carrier's round trip is 2 × steps ÷ 0.8
  + 6 s. Share = loads carried ÷ loads made, at most 1: full at 12 steps (as
  now), 0.6 at 24, 0.38 at 40. **A walk that is path or plaza all the way is
  carried by handcart, three loads a trip: full out to about 45 steps.** A
  seller sells one load per 30 s; more than that waits. The rate is still
  worked out from the plan, so it holds while away.
- **Seen.** Loads waiting are stacked where they wait: up to six sacks by the
  mill's door when the baker is too far, crates beside a stall that cannot
  sell them fast enough, a bare counter where nothing arrives. A paved link
  shows a carter with a handcart instead of a walker with a sack.
- **Hook.** Factorio's own: see the jam, clear the jam, watch it flow. A reason
  to rearrange: move the bakery, pave the lane, add a second stall, and the
  pile goes down in front of you.
- **Needs.** L in full (chains by trip time, the stacks, tests). **The handcart
  rule alone is S to M and can go first.**
- **How often.** Every producer placed, from minute five for good.
- **Evidence.** Every link at share 1; "rate tight 3.33 vs far 3.62" (run 3).

### 3. Hands wanted  (idle loop: the workers)

- **Rule.** Still one worker per three people. But each worker lives in a
  house, and takes the unstaffed producer with the shortest walk from their
  own door (dearest first on a tie; never past 40 steps). "Oldest building
  first" goes. A producer without a worker is shut.
- **Seen.** Shut means shut: shutters closed, awning rolled, the mill's sails
  still, the field unmown, a small "Hands wanted" board by the door, and
  nobody drawn working there. A new settler walks up from the boat to her
  house, then to the nearest shut building, and its shutters open.
- **Hook.** A bottleneck cleared with the main verb: put a house beside the
  idle mill and the mill starts. Every boat becomes a small story with a
  result.
- **Needs.** M. Rules: staffing by walk. Town: a shut look for about ten
  producer kinds, the board, life not showing work at unstaffed places.
- **How often.** Every boat (50 s apart while homes stand empty) and every
  producer placed.
- **Evidence.** `r3-20-gold-card.png`; run 5's errands show `harvest:cut` while
  the rules say `wheat-field:0(idle)`.

### 4. Big days pay  (idle loop, and eventful)

- **Rule.** The happenings the town already stages become the pulse of the
  economy, each on the play clock so rules and town agree:
  - **Market day** (a plaza 3×3 with two stalls): every third town day, for
    its first 200 s, every stall, shop and inn on or beside that plaza
    earns ×2.
  - **A wedding** (a chapel with its path to a plaza): once a town day; at its
    end one empty home is filled at once by the couple, and happiness is +5
    until the next dawn.
  - **A show** (bandstand or theatre): once a town day for 60 s; fun counts as
    met for the rest of that day.
  - **A harvest supper**: the evening after a wheat field's bubble is
    gathered; food counts double the next town day.
- **Seen.** What is already drawn (traders setting up, the bride and the
  doves, the band, the long table), plus double-size coins from the stalls
  while the market is on. The traders' handcarts arriving are the countdown.
- **Hook.** A boost on a clock and something to aim for ("a second stall
  gives me market days"), made of the things Derek most likes to watch.
- **Needs.** M. Rules: four multipliers on the clock. Town: those four
  schedulers take the rules' clock. Tests.
- **How often.** Something every three to five minutes once there is a plaza.
- **Evidence.** Five picnics in 46 s hands off and the count ticking exactly
  as before (run 5 log, `r5-12`).

### 5. Keep the fire in  (first fifteen minutes: the first night)

- **Rule.** Through the 90 s night the fire burns down in three steps of 30 s
  (bright, low, embers; never out, nothing is lost). Five spars from the wreck
  lie on the sand. Tap a spar: the nearest settler carries it to the fire and
  throws it on; the fire is bright again. Each spar brings one thing to the
  edge of the light, in order: a barrel on the tide line (+10 gold); a fourth
  survivor walking in out of the mist (+1 person when there is a bed); a sea
  chest (+2 blocks); **a far light that answers on the horizon for five
  seconds and goes out** (the dead beacon of chapter 3); the ship's cat. Or
  throw one of your own Blocks on (tap the fire): it burns bright all night.
  If the fire never fell to embers: "The fire held", +2 blocks at dawn.
- **Seen.** The flame and its glow shrinking and leaping; people carrying
  wood; things arriving at the edge of the dark.
- **Hook.** Surprise, a choice with a cost, and the story's first promise
  (that light out there). The goal line stops asking for nothing.
- **Needs.** M. Town: three fire sizes, the spars as tap targets, five small
  scenes. Rules: five grants.
- **How often.** Once a game, but for every player, in the first two minutes.
- **Evidence.** Run 1: blocks 0 at six seconds, `hands at night []`, 97 s;
  `r1-05` to `r1-08` are the same picture.

### 6. The tide gives back  (first fifteen minutes)

- **Rule.** From the first morning, every 240 s of play one piece of the
  wreck's cargo lies on the wet sand of the cove for 60 s. Tap it: two
  settlers wade out and carry it up. Missed, the same piece is there next
  tide. Eight pieces, then the wreck is picked clean: a barrel (30 gold); a
  crate of nails (3 blocks); the ship's bell (hung by the fire, it rings for
  every boat after); a sea chest (60 gold, 2 blocks); the captain's chart (the
  map shows its first pencil shape in the mist); a cask (the next Stall or
  Fountain is free); the figurehead (a free piece to stand somewhere, and a
  discovery); the keel timbers (6 blocks; the wreck is left as ribs, where
  chapter 3's repair begins).
- **Seen.** A glint and gulls on the sand; two people wading and carrying.
- **Hook.** Something on a clock, a surprise each time, a collection with an
  end. The wreck is the story's first object and today is scenery after
  second one.
- **Needs.** M. Eight small props, a wet-sand glint (not a moving sea), the
  carry, a clock and grants.
- **How often.** Every four minutes through the first half hour.
- **Evidence.** The wreck untouched in every picture from `r1-00` to `r3-27`.

### 7. Who's aboard  (first fifteen minutes, and a return)

- **Rule.**
  (a) The skiff's sail shows at the edge of the light 12 s before it lands,
  and it lands on the beach nearest the newest empty home. The count goes up
  as each settler steps onto the sand, not before.
  (b) One settler of each boat carries a trade's tool and keeps that trade:
  a peel (the bakery they work +25%), a net (pier +25%), **an axe (fells one
  tree in the light every 120 s by themselves: +1 block)**, a crook (paddock
  +25%), a hoe (bubbles within 12 columns ripen in 40 s, not 60), a fiddle
  (a quarter of the fun want), a trowel (every sixth structural block placed
  is free). Which one: the trade the town can use and has fewest of. (With
  proposal 11 built, the axe is a woodcutter who arrives already taught.)
  (c) The first boat of each real day also brings a **stranger**, one of
  twelve (a pedlar who sells one special piece at half price for five minutes;
  a piper: happiness 100 for ten minutes; a chart-seller: a shape on the map;
  and so on), kept on an almanac page, "Who came". Three days running and the
  third day's stranger stays.
- **Seen.** A sail coming, people stepping off with a peel or an axe on the
  shoulder, walking up to their door and then to work with it.
- **Hook.** Surprise, a collection, automation as a gift, a streak, and the
  arrival Derek likes to watch actually on screen.
- **Needs.** (a) S. (b) M: seven small rules, the tools (most loads exist).
  (c) M more.
- **How often.** Every boat; daily for the stranger.
- **Evidence.** Three arrivals and the skiff on screen in none: in the dark at
  +15 s (run 1); `r6-02-boat-due-2s.png` no sail in frame; `r6-03` the count
  went 6 → 10 with one walker on a far beach.

### 8. Pencil on the ground  (first fifteen minutes)

- **Rule.** After each discovery, the town marks **one** next building on the
  ground beside what was just built: a still pencil outline of its footprint
  with its little picture over it. Chosen: the cheapest undiscovered recipe
  that uses the piece just placed and that the Blocks held can pay for (after
  a windmill: four squares of wheat; a house beside a tower: a chapel; a 3×3
  plaza: the second stall). Built inside the outline within five minutes, its
  prize is ×1.5. One outline at a time; it fades by itself.
- **Seen.** The suggestion is in the town, where the block will go.
- **Hook.** A chain: each discovery opens the next. The hundred recipes are
  learnt by doing, and the screen stays as plain as the block game.
- **Needs.** S to M. `suggestions()` exists; a place-finder for a footprint
  near a cell; a pencil ghost.
- **How often.** Every discovery: six to eight in the first fifteen minutes.
- **Evidence.** `r3-24-town-asks-after-flag.png`: three tiny pictures and "To
  discover". The suggestions read "park, plinth, country lane" from minute
  three to the end of the hour.

### 9. The morning boat  (return tomorrow)

- **Rule.** At the first session after 04:00 each real day a trader's cog lies
  at anchor off the landing (whose it is, nobody knows until chapter 4). It
  wants three loads, each of a good the town makes or could make with one more
  building (say 6 loaves, 4 baskets of apples, 5 fish). While the player
  plays, the town carries that good to the shore as it is made (one load per
  40 s per source) and a rowboat ferries it out. Each crate filled pays 300 s
  of that chain's gold. All three: a chest on the beach, 10 blocks and, one
  day in three, a free special piece. It sails at 04:00 full or not; nothing
  is lost. Each day running that all three were filled adds a tenth, to ×2 at
  ten days.
- **Seen.** The cog at anchor, three crates on deck with the good's picture
  and pips filling, carriers on the beach, the rowboat going out and back.
- **Hook.** An order to fill (Hay Day's boat) that steers building ("it wants
  fish and I have no pier") with the town doing the carrying, and a streak.
- **Needs.** L. Rules: orders from the clock. Town: the cog, crates, ferrying.
- **How often.** Daily; ten to twenty minutes of each session.
- **Evidence.** Back after two hours: one line of small text and 26,009 gold
  with nothing new to spend it on (`r3-27`).

### 10. Swelling bubbles  (return tomorrow; small)

- **Rule.** A ripe bubble left alone goes on ripening: worth half its grower's
  rate for every second it waits, up to 20 minutes of play, and through time
  away up to the away limit. (An orchard at 0.18/s: 5 gold at first, 108 after
  twenty minutes.) Drawn in four sizes: plain, plump, heavy with a gold rim,
  bursting. A barn gathers at plump. Tapping often or seldom earns the same
  total, so it is never a chore.
- **Seen.** Fat bubbles all over the town on coming back; four pickers and
  heaped baskets for a big one instead of one picker.
- **Hook.** Something ripening that is worth waiting for, and a town full of
  things to pop on return.
- **Needs.** S. Rules: worth by time waited. Town: four sizes, crew by size.
- **How often.** Every return, and every few minutes of play.
- **Evidence.** Run 5: the orchard's bubble waited 46 s and nothing else
  ripened; run 6: a gathering paid less than two seconds of income.

### 11. Show them once  (automation as the reward of a mini-game)

- **Rule.** A job done well three times by hand teaches the settler who stood
  watching; they keep the tool. Woodcutter (three trees felled): fells the
  nearest tree in the light to their home every 120 s, +1 block, the tree
  regrows. Rock fisher (three fish landed): the catch goes to the nearest
  stall within 40 steps as a chain (+0.12/s): the stall's first good. Gatherer
  (five bubbles tapped): taps plump bubbles within 12 columns. Each is one of
  the one-per-three workers. After the hand-over, the job by hand pays double
  for its first five goes of a town day (hands add).
- **Seen.** The settler takes the axe from where you left it and walks out;
  from then on someone is always chopping, carrying a log, fishing.
- **Hook.** Automation as reward: the design's own line for chapter 5 ("the
  town does by itself what you did by hand"), tasted at minute four. It gives
  the mini-games a point.
- **Needs.** M. Rules: counters and three small producers. Town: the
  woodcutter's round (the fall and regrowth exist), the fisher (exists at the
  landing), the gatherer.
- **How often.** Three hand-overs in the first fifteen minutes; one with each
  new job after.
- **Evidence.** Run 3's log, "a town day of hands pays": felling
  `[1,1,1,1,…]`, fishing `[6,6,6,6,6,3,2,1,1,…]`, and nothing ever takes over.

### 12. Timber!  (felling, redone)

- **What is wrong now.** 19 s in first person for one block (two only at a
  perfect score). Mid-swing the eye was on the grass with the tree at the edge
  of the picture (`r2-02-felling-mid.png`); up close the tree is a few big
  flat shapes (`r2-03`). No choice, no risk, the same every time.
- **How it would play.** In the town's view. Tap the hand on a tree: the
  nearest settler walks over and chops three strokes. A pencil line on the
  ground sweeps round the trunk, one turn in three seconds: where it will
  fall. Tap to call "Timber!". What it lands on decides the pay: open grass,
  2 blocks; **another tree within its length: that one goes down too, along
  the same line: +2 each, up to a row of four (8, and 9 for a clean row)**;
  the stream, 3 (it floats to the shore); a path, 1, and people jump aside; a
  building, 1, it stops against the wall and a slate slides off. Two settlers
  saw it up and carry the lengths to the pile by the fire; the Blocks count
  ticks as each lands. About eight seconds of play. No taper: the trees
  growing back (six minutes) are the limit.
- **Hook.** A streak with a risk, and a layout game inside it: trees are free
  to plant, so the player plants rows to fell.
- **Needs.** M to L. A job in the town's view: the sweep, a fall along a
  bearing, falls that chain, logs and carriers; pay by what was hit.
- **How often.** The main source of blocks in the first fifteen minutes (ten
  to twenty goes); later the woodcutter does it and the player comes for rows.

### 13. The net  (fishing, redone)

- **What is wrong now.** No hand offered it in three mornings. Started through
  the debug handle from the rock the rules choose: half the picture is the
  dark face of the cliff (`r5-01-fishing-wait-0.png`). Eighteen seconds for a
  13 cm sprat worth 3 gold (`r5-03`). The second catch was a bottle: "A
  message from somewhere far off", worth nothing, leading nowhere.
- **How it would play.** In the town's view. A shoal comes into the cove by
  itself every 150 to 210 s and stays 45 s: dark fish shapes under the water,
  gulls wheeling over them. Tap the gulls: two settlers wade out with a net.
  The player draws one loop round the fish with a drag (the cork floats are
  laid along the stroke; six squares of net at most); let go and it closes:
  what is inside is caught, the rest scatter. Twelve to twenty fish in two or
  three knots that drift apart: 2 gold a sprat, 6 a mackerel, one big fish a
  shoal worth 25 and kept on the almanac's fish page (twelve kinds by hour,
  season and rain: the catch table exists). Sometimes a boot; **sometimes a
  bottle, and then a pencil shape appears on the map** (design 8 promises
  this). They haul it up the beach and carry baskets to the stall, which sells
  fish for the next 180 s (+0.12/s). Ten seconds of play.
- **Hook.** A surprise on a clock, a one-stroke skill, a collection, and the
  catch feeds a chain that can be watched.
- **Needs.** M to L. The shoal, the stroke, the haul and carry; the fish
  shadows, the catch table and the gulls exist.
- **How often.** A shoal every three minutes; perhaps one in two taken.

### 14. Coins say what sold  (small, nearly free)

- **Rule.** No rule changes. A coin rising from a seller carries the picture
  of the good that fed it (a loaf, an apple, a fish; nothing for a plain
  sale), and a chain's coin is drawn 1.3 times the plain one. Where a link
  runs at less than its full share, the picture is in grey pencil.
- **Seen.** Loaves over the stall, apples over the shop, a grey loaf over the
  shop that is too far.
- **Hook.** The chain is read by watching, without opening the gold card.
- **Needs.** S. `links()` already gives the good and the share; the pictures
  exist in the bubbles.
- **How often.** Every coin: about one a second in a town of twenty.
- **Evidence.** `r3-12`, `r3-20`: the same crown from every building.

### If the two mini-games are kept in first person instead

Felling: keep the eye on the trunk the whole time; six seconds, not nineteen;
pay 2 to 4 and stack the timbers where the player can see them; let the fall
hit something. Fishing: choose a standing place with water across the whole
picture; a first bite within four seconds; the first fish of a day always
worth keeping (10 gold or more); make the bottle do something.

---

## 3. Ranking

Delight 1–5 × how often 1–5 ÷ cost (S 1, M 2, L 3, halves between).

| # | Proposal | Delight | Often | Cost | Score | |
|---|---|---|---|---|---|---|
| 10 | Swelling bubbles | 3 | 4 | 1 | 12.0 | **top five** |
| 3 | Hands wanted | 4 | 5 | 2 | 10.0 | **top five** |
| 4 | Big days pay | 5 | 4 | 2 | 10.0 | **top five** |
| 11 | Show them once | 5 | 4 | 2 | 10.0 | **top five** |
| 1 | Build up the fire | 5 | 3 | 1.5 | 10.0 | **top five** |
| 8 | Pencil on the ground | 3 | 5 | 1.5 | 10.0 | |
| 14 | Coins say what sold | 2 | 5 | 1 | 10.0 | |
| 2 | Sacks at the door (the handcart rule alone: 4 × 4 ÷ 1.5 = 10.7) | 5 | 5 | 3 | 8.3 | |
| 6 | The tide gives back | 4 | 4 | 2 | 8.0 | |
| 7 | Who's aboard (part (a) alone: 3 × 4 ÷ 1 = 12) | 4 | 4 | 2 | 8.0 | |
| 12 | Timber! | 4 | 4 | 2.5 | 6.4 | |
| 5 | Keep the fire in | 4 | 3 | 2 | 6.0 | |
| 9 | The morning boat | 5 | 3 | 3 | 5.0 | |
| 13 | The net | 4 | 3 | 2.5 | 4.8 | |

Six proposals tie at 10. I broke the tie by what Derek asked for: things to
watch, automation, and a deeper idle loop come before the two that mostly
explain what is already there (8 and 14, which are next). "Keep the fire in"
scores low only because it happens once; it mends the single worst ninety
seconds, and I would build it before anything below the line.

---

## 4. What should be cut, simplified or mended

1. **Discovery prizes for free things.** A kickabout green (four free squares
   of field) paid +12 blocks and +48 gold; so did the boules court, the
   basketball court, the tennis court and the running track: 64 blocks and 256
   gold in a minute of free painting (`r4-10`), while a park paid 2 and 8. The
   prize is priced from the almanac's picture town, houses and all. Price it
   from what the player's own building cost; a thing made only of free ground
   pays the least.
2. **Fishing at the landing is not reachable.** The hand looks for townspeople
   fishing; the settler on the rocks is one of the landing's own walkers.
   Either give the rocks their hand or take "fish from the rocks yourself" out
   of chapter 2 until fishing is redone. The pacing table assumes gold from
   fishing at 2.6 minutes that the build does not offer.
3. **The taper on mini-games** (6, 6, 6, 6, 6, 3, 2, 1, 1). It reads as the
   game breaking. Let the world be the limit: trees grow back, shoals come and
   go.
4. **"Oldest building first"** for workers. Invisible, and it makes moving a
   building a punishment. See proposal 3.
5. **Blocks at 10% dearer each, for ever.** 1,029 gold bought 11; two hours
   away buys about 40 and the next two hours about 7 more. Let the price ease
   back (one step per minute of play), or the middle game is a wall.
6. **The happiness number in the first twenty minutes.** It is 50, then 100 by
   twelve people, then 67 at twenty, then 100 for good after four free squares
   of field. Show only the face until there is something to choose between;
   make a playing field serve the 20 people nearest it, not the town.
7. **The Stall against the free shop.** The piece the chapter makes you buy
   earns less than a house that faces a plaza. Make them need each other (a
   shop beside a stalled plaza +50%) or make the stall the better earner.
8. **The 90-second night**, if proposal 5 is not built: 30 seconds.
9. **The town asks as a card of three unlabelled pictures.** Proposal 8, or at
   least the names under them.
10. **The return.** "On return the coins shower in" is one small line today.
    Let each roof give up its coins in turn for five seconds.
11. **The flag's moment.** Ease the view to the flag once, put the build ghost
    away while the banner runs up (a red wire cube sat on the stall through
    the whole ceremony, `r6-208`), and plant it where roofs do not hide it.
12. **A click just under a ripe bubble with a House in hand builds a house.**
    I broke my own orchard that way (`r3-18`: the apple trees turned to
    cypresses and the orchard left the gold card). While a grower is ripe, a
    click on its ground should gather.
13. **Chapter 3's goal is shown before chapter 3 can be played** (this build
    only).
