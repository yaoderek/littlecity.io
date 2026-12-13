# 07 the slots "a productive building and its good" and "a job by hand", two proofs each         (core)
Model: Fable   Branch: studio/home/07-slots-work-and-hands   From: lights/main once 06 has merged
Starts: after 06. May run beside 08. Browser: yes.

## What the player gets
A vineyard whose pickers carry grapes to the doors and the Stall, and a smokehouse that turns the pier's
fish into something worth more. A shoal in the cove to net, and a ripe field the whole street turns out to
mow. After this order a new productive building, or a new job by hand, is one small folder.

## Done when
- **Both slots follow `HOW-TO-WORK.md`, "Adding one piece of content"**: one folder, five files found by
  name (`<name>.rules.ts`, `.show.ts`, `.lines.ts`, `.scene.ts`, `.test.ts`), numbers in the rules file,
  no list edited anywhere. Each slot has a `README.md` (at most 40 lines, ten of them "how to add one")
  and a `_template/` folder. Where that section and this order differ, the section wins.
- **The slot for work**, `src/life/lights/home/goods/<name>/`. One entry says, in its rules: its one
  working piece (its price in gold, the idea or the building that must exist before it is offered) and
  where the piece works (on what ground, beside what, how many together); its good (a name, a value a
  load, whether it is eaten, which sellers take it, whether traders want it); what must be carried to
  it, if anything, and from how far; loads a minute; that it takes one worker. Its drawing: the piece in
  the game's pencil and wash, its worker seen at work, its load as carried, its picture for a bubble and
  for the almanac. Set where it cannot work, the piece stands in grey pencil with one picture of what
  it lacks. The deck (`goods.system.ts` and a hook in Home's rules) gives every entry, with no further
  code: its place on the bar and in the almanac with what it gives, its good counted at homes (03), sold
  and kept as stock, its links drawn by the carriers, its pencil lines while held (06).
  - **Vineyard** (`ready=vineyard`). Piece: a staked row of vines, 80 gold, after the Flag; three or more
    rows touching on grass are one vineyard. Grapes: eaten; taken by Stall and Inn; worth a fifth more
    than apples; traders want them. Pickers with tall baskets on their backs. Pictures: `07-vineyard.png`
    (pickers among the rows, a basket on its way), `07-vineyard-grey.png` (one row alone, saying it wants more).
  - **Smokehouse** (`ready=smokehouse`). Piece: a tarred hut with a tall chimney, 120 gold, once a
    Fisher's pier stands; works within three squares of water with a pier within 24 steps on foot. Two
    loads of fish carried in make one of smoked fish: eaten as its own good, sold for two and a half
    times fish, wanted by traders. Smoke rises only while it has fish; without, the chimney is cold and
    the door shut. Pictures: `07-smokehouse.png` (fish going in, smoke up), `07-smokehouse-cold.png`.
- **The slot for a job by hand**, `src/life/lights/home/hands/<name>/`. One entry says: on what waiting
  work its hand shows and what the town needs for it; one tap or two; who goes (one to four free people
  within 20 steps); what is seen, 12 seconds at most; what it pays, once (loads, Blocks, or gold with a
  coin); who takes it up as their work after three goes, if a building for it stands. Never a change of
  view; nothing lost by leaving it alone. The deck (`hands.system.ts` on 02's `hands()` and `lend`) shows
  at most two entries' hands in a town at a time, and never the same one twice in a town day.
  - **The net** (`ready=net`). On two days in three, at an hour that differs, a shoal comes into the
    cove: dark shapes under the water, gulls wheeling over it. Tap the gulls: two people wade out with a
    net. As it closes the hand shows once more for four seconds: tapped, six loads of fish; not tapped,
    three. The fish are carried to the nearest seller and count as a good at the homes it reaches that
    day. After three hauls one of them fishes from the rocks for good. Pictures: `07-shoal.png`,
    `07-net.png` (the two in the water, the net round the shoal), `07-haul.png`.
  - **The harvest** (`ready=harvest`). A Wheat field left three loads uncut stands gold and wears a
    hand. Tapped: up to four free people cross it in a line with scythes in eight seconds, stooks stand
    behind them, and four loads of grain go to the mill by cart (two wait in stooks if no mill is in
    reach). Left alone, the field's own mower cuts it at the usual pace. Pictures: `07-gold-field.png`,
    `07-mowing.png` (the line of four), `07-stooks.png`.
- Tests: each entry's rules through `createEmpire` with that entry alone; each deck with two entries and
  with none; one that opens each scene as the shell does. `__lc.costs()` in `ready=vineyard`: life p95
  at most 2 ms. Glossary: the four names, and "working piece". Free build's digest unchanged. Pictures in
  `.context/home-07/`.

## Yours to touch
`src/life/lights/home/goods/**` and `src/life/lights/home/hands/**` (all new),
`src/empire/lights/home/**` (the two hooks the decks need, nothing else), `docs/empire/glossary.md`.

## Read
`docs/studio/areas/home.md` (top). `docs/studio/HOW-TO-WORK.md`. `src/life/lights/sea/met/driftwood/`
(the folder to copy).

## Not in this order
Moving today's producers (orchard, mill, hives and the rest) into folders. More entries: each is a card.
Build in this order: the work slot and the vineyard, the hands slot and the net, the smokehouse, the
harvest. At turn 120 finish the one in hand and stop; an entry not begun becomes a card order, written
into the Result with its paragraph from above.

## Result   (the builder fills this in, then stops)
