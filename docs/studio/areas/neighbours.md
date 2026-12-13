# Neighbours

Survivor towns, traders and deals, standing, allies, the three nations' homes and characters. Opens in
Phase 2. This top section is what every Neighbours agent reads; keep it under 60 lines.

## Direction (Derek's words; newest first)

- 2026-12-13, after sailing the dev site: "It's not immediately clear how to interact with the other
  towns you encounter." "I really like the E to interact: when you're going around interacting with stuff
  you find, the E to interact is really good. I'm a big fan." So: a town met is hailed with E, like
  everything else at sea, and what it wants and offers is said there in the world.
- 2026-12-13, the campaign: "Once you have a little multi-island thing going, that's when you start
  running into new people. Your first few are friendly: you can trade with them, and they can be willing
  to join your empire for X amount of money… but then you start getting hostile [ones]." "The old nations,
  the Red Sails, the Iron Fleet, are part of this as well: they're defending some of the sub-lighthouses
  to get up to the Great Lighthouse."
- 2026-12-09, on the visiting trader: "This trading mechanic is great… I love this idea, this is exactly
  what I wanted, it's very cozy, this is great… more stuff like this please." His two fixes: the card must
  not sway with the mast, and no timer on it ("the trader will just leave when it's done").
- 2026-12-09: towns "start neutral and turn on how you treat them"; some places are abandoned and free to
  build; "you can build on a town once it is friendly or conquered, not while neutral".
- 2026-12-09: "some islands uninhabited, others procedurally generated towns and cities, friendly (trade
  with them) or hostile"; "you build your empire either through peace or through war".
- 2026-12-09, the story he decided: a big world met in order: empty places with free resources, friendlies,
  then a hostile nation with many ships and cannons, then a couple more.

The previous director's reading: the trader worked because someone arrives, is seen arriving, offers a
small choice in the world itself, and leaves by themselves. That shape is the model for this whole area.

## The core (a proposal for the Survey to test and rewrite)

**One neighbour worth knowing**: a survivor town the player finds, visits, trades with, helps, and in time
calls an ally, where each step is something seen happening and not a number rising in a card. Then the
first nation as the same idea turned hostile: a place with a character, seen before it is fought. To settle:

- What the player does at a town, beyond sending a trader: what it wants, what it gives, how its standing
  shows (its banner's colour exists).
- What an ally is in practice: its light becomes the player's and the player may build there (in the rules
  at standing 80).
- The nation slot, defined so the Iron Fleet and the Grey Court are two more entries and not two new systems:
  a home (its fort's plan), what it sends, when it notices the player, how it falls.

## Slots (for the core to define)

- **A town's want** and **a trader's cargo** (what a deal offers).
- **A kind of town** (fishing village, hill town, a town under a nation's thumb).
- **A visitor** who comes from a neighbour (shared with Home's visitor slot: agree one slot between you).
- **A nation.**

## What exists

- Towns: `src/life/lights/towns/` (three towns grown on islands of their own, each in its own clearing,
  smoke until met, a banner by stance, the trader's cog with crates both ways); rules `towns.ts`.
- The Red Sails' home: `src/life/lights/nations/`, `src/parts/lights/nations.ts` (coast, palisade fort, dark
  beacon, watchtower, longhouse, huts, jetties with crews).
- Bridges that carry light: each bridge square is a light of reach 3 (`src/empire/light.ts`; the price in the
  rules; scene set up in `src/app/ready/pieces5.ts`).
- Scenes: `ready=trader`, `redsails`, `noticed`, `bridge`.
- From the design (section 11.2): the Red Sails (longships, landing parties with torches, palisade forts);
  the Iron Fleet (warships that bombard, then land soldiers; a stone harbour fort with shore guns); the Grey
  Court (both, more of them, and fire ships; the old empire's fortified islands before the capital).

## Known faults

- A container crane stands in the survivor town. Berths are shared by two hulls. No crates are seen when
  blocks are bought.
- The moment a nation notices the player has no line and no event; its outposts are unmarked on the map.
- A town has a card on the map but there is nothing to do at the town itself.
- The Red Sails' buildings and piers are drawn only: they block no walking, so soldiers pass through them.
- A knoll stands outside the fort's gate on seed 7.

## Card ideas (seeds only)

The trader's crew coming ashore for an evening (asked for in the art review); a town's festival the player
is invited to; a refugee boat; a town that asks for help against its own raiders; a pilot who offers to
guide the boat through a reef; a rival trader; a wedding between two towns; a lighthouse keeper found alive.

## Share of the campaign

About two hours of play in peace, and the reason each nation is worth beating.

---

## Log

- 2026-12-13: brief written from the first build's notes. No survey yet.
