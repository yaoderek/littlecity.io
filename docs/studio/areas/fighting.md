# Fighting

Raids, cannon, ship guns, boarding, landings, squads, Mend, powers. Opens in Phase 2. This top section is
what every Fighting agent reads; keep it under 60 lines.

## Direction (Derek's words; newest first)

- 2026-12-13, the campaign: "Random raids from the ocean… you have to fight them off. You can help fight
  them off playing god with the mischief power-ups, or you can literally man the cannons and shoot them
  off, maybe in third person too, but they will automatically defend as well if you have cannons built, or
  if you build a castle your guards will help defend you."
- 2026-12-13, the fleet: "You can command a fleet as in you just click a spot and your fleet goes there, or
  you click the boats you want to control and click a spot and they'll sail there, and then you click
  shoot and they'll all shoot that one thing… very simple fleet command."
- 2026-12-13, the lighthouses: "Sometimes the lighthouses will be guarded by enemies… different types of
  enemies, and some of them should be actually kind of hard, that will require significant investment into
  shipyards." "It shouldn't be the same type of gameplay every time: some lighthouses could be heavily
  walled off so you can't just use traditional tactics… or it's just a lot of enemies… or requires
  intervention from you with nukes or whatever." The Great Lighthouse "is kind of your boss fight".
- 2026-12-13: "The fighting mechanic: first off those mechanics [have to be] really good, so you have
  probably a whole team working on that stuff. But not only that, there's a lot of nuance to it": at sea,
  random bandits, sea monsters.
- 2026-12-09: "Eventually we will have boats with cannons." Clicks at the helm must act.
- 2026-12-09, his decisions for the design: fights are hands-on; the worst an enemy does is burn the town;
  nothing rebuilds by itself; Mend costs blocks or gold; powers (lightning, bomb, nuke) are bought with gold
  as one-time things; "cannons: yes".
- 2026-12-09: barracks and an armoury "train troops who go out and conquer for you, passively: you're the
  active one in creating the buildings that lead to them being spawned"; "war runs by itself and you can
  join"; "you build your empire either through peace or through war".
- Earlier: "Viking raids that take your gold"; the town's mischief tools as defence "that still wreck your
  own town".

From the design (section 11): enemies attack only while the player is playing; an assault is sized so the
town's own defences save about half and the player's hands save the rest; nothing is destroyed for good.

## The core (a proposal for the Survey to test and rewrite)

One fight that is good with nothing else in it: **a raid on the town, seen coming, fought with the player's
own hands, lost or won in about two minutes, with a clear end and a fair bill.** Then the same at sea: one
ship against one ship. Everything bigger (assaults, fleets, forts) is those two, multiplied. To settle:

- The raid redone. Its faults are listed below; the interrupted fix is on `lights/3-defence-b`.
- Aiming and firing a gun, on land and afloat, as one thing that feels the same in both places.
- What the town does by itself and what the player adds, and how each is shown.
- Losing: what burns, what Mend costs, how the town looks and recovers. It must not feel like a fine.
- Boarding with warning and a way out; captured ships kept.

## Slots (for the core to define)

- **A kind of raider** (who comes, in what, what they do ashore).
- **A ship's weapon** and **a defence piece** for the town.
- **A power** bought with gold.
- **A kind of soldier or squad.**

## What exists

- Raids: `src/life/lights/raid/`, `src/life/raid/`, `src/life/cannon/guns.ts`; rules `raids.ts`.
- The fleet, the sea fight, the landing: `src/life/lights/battle/` (`battle.system.ts`, `fight.ts`);
  rules `war.ts`. Barracks and squads: `src/life/lights/pieces/barracks.system.ts`.
- Scenes: `ready=raid`, `barracks`, `assault`, `fleet`, `seafight`, `landing`, `relight`.
- The art review that failed the raid: `docs/lights/art-3.md`.

## Known faults

- **The raid** (a redo): the town's cannon never fires; the manned gun looks through the town's houses; the
  gun's bubble slides and a missed click builds a block; no end line within 3.5 minutes; Mend charges for a
  ruin under cloud; raiders could not land at a town on a terrace (routes by hop and ladder now exist).
- A frozen frame of 1.6–1.8 s on a block placed during a raid (Platform is finding the cause).
- The battle fights at its own placeholder fort, not the Red Sails' real one (seams in
  `docs/lights/requests/battle.md` and `nations.md`). Joining them is Phase 3 and needs Neighbours.
- Boarding gives a few seconds' warning and no way out. Captured ships are not added to the player's.
- `ready=fleet` shows two cogs and the settlers' boat where three cogs are promised.
- No screen for the fort, the barracks or sending the fleet.

## Card ideas (seeds only)

Torch-bearers; a ram; fire ships; a raider chief who must be thrown; a chain across the harbour mouth; a
watchtower that sees sails sooner; grapeshot; a bell that calls the town to arms; a rescue of a neighbour's
town under raid.

## Share of the campaign

About three hours of play, most of it against the three nations.

---

## Log

- 2026-12-13: brief written from the first build's notes. No survey yet.
