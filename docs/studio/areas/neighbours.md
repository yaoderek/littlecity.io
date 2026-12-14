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

## The core (decided by the Survey, 2026-12-13; detail in orders 02 to 08)

- **The first friendly town** (`town-1`): her smoke, then roofs, lamp and banner from the sea. At her pier
  E "Hail Haverstock": a bell, her name, and over her pier what she makes and wants. Once friendly, E "Ask
  Haverstock to join: 800 gold" (the next 1,200): her banner down, yours up, her people cheer, her light
  warms into yours; you build in it and her buildings pay you.
- **Trade, two hulls.** *Her cog* at Home's trader berth, never on your boat: seen coming, a bubble, two
  deals (blocks; a load of a good you have `stock` of), crates carried down and up, she leaves by herself, no
  timer, the card small and still at the side. *Your boat* carries her want: "Take on 10 apples" at home.
- **Standing**: +5 hailed, +4 a deal, +8 a want carried; -3 her trader leaves with nothing, -10 a gun in her
  light; drifts toward 25 a day. Shown by her banner (red, white, green) and who comes: wary, her trader
  seldom; neutral, trader and crew; friendly, her boats fish off your shore and her crew comes ashore.
- **A hostile neighbour**: first a friendly town warns of red sails (a red smudge on the map). Noticed: a
  line told once, her horn, her sails shaken out, a longship on your horizon till her first raid, her fort
  and sails marked. Tribute is the Grey Court's: her envoy asks 600 gold a day for three days; paid, the
  Gate opens; unpaid a night, war (Fighting's).
- **Logbook** (Home 09 stops), one per town in sight: "Hail Haverstock", "Carry Haverstock her apples", "Ask
  Haverstock to join: 800 gold". **Lighthouses**: 5 The Mole Light is order 05; 10 The Gate is order 08.

## Slots (one folder of HOW-TO-WORK's five files, under `src/life/lights/`)

A town's want `towns/wants/<name>/`; a trader's cargo `towns/cargo/<name>/` (today's two deals become
`blocks/`, `a-load/`); a kind of town `towns/kinds/<name>/`; a visitor from a neighbour is Home's
`home/visits/<name>/` (Home 08); a nation `nations/<name>/` (Red Sails, then Iron Fleet and Grey Court).

## Known faults (seen 2026-12-13)

- A town met gives no name, line or sound, the only E is "Cast the net", joining has no way in, a crane
  stands by her mill. Her cog moors on your boat, her bubble overlaps the wheel's, kit pills crowd the
  pier, her card hides the crates. Noticed: no line or mark (`marks()` empty). A knoll at the fort's gate.

---

## Log

- 2026-12-13: brief written from the first build's notes. No survey yet.
- 2026-12-13, Survey (01): played trader, a sail to Haverstock, her map card, redsails, noticed, bridge.
  A town is lovely from the sea and gives nothing to do on arriving; trade is a card over the pier; joining
  has no way in; noticing is only sails shaken out. Pictures in `.context/survey/`.
- The core decided: hail with E, two hulls for trade, standing shown by banner and who comes, joining for
  800 then 1,200, a warning before the Red Sails notice, the Grey Court's tribute for the Gate.
- Orders: 02 rules; 03 hail; 04 trade seen; 05 joining and lighthouse 5; 06 nation slot and noticing;
  07 two kinds of town and her crew ashore; 08 Iron Fleet, Grey Court, envoy and lighthouse 10.
- Order: 02 first, then 03 and 06 side by side; 04 and 05 after 03; 07 and 08 last, after Home 08.
