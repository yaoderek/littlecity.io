# Fighting 24 One health bar in the middle, then the sea serpent      (core)
Rules: `docs/studio/WAVE-2026-12-22.md`. Port 5424. Two units; finish and commit the first before the second.

## Derek, 2026-12-22
"Move health bars to the middle like most games normally are. Have the kraken be like progressive health bars with each arm
instead of multiple HP bars." "Adding a serpent that's fun and fair."

## 1. The bar
- One boss-style bar at the **top middle**: the foe's name, one wide bar, nothing else. It replaces the corner cards
  (`src/life/lights/fighting/foes/grey-navy/cards.ts` `foeCards`, the kraken's, Red Sails', Iron Fleet's).
- **A group** (patrol, pair): the bar is the ship under your aim or last hit; small pips under it, one a ship, dark when
  sunk. The marked target (T) wins.
- **The kraken**: one bar split into segments, an arm each and the head last. They drain in order; a severed arm breaks
  its segment off with a small crack; when the arms are gone the bar refills once for the head ("The head"). Hitting any
  arm still counts on its own segment.
- **Yours**: your ship's hull a slim bar at the bottom middle, shown only when hurt or in a fight. Your fleet's as small
  pips beside it.
- Two foes at once: the nearer has the bar; the other a thin one under it. Never overlaps the Missions, chart or hints,
  at 1440×900, 1280×720 and on a phone (390×844 and 844×390). A chip of white shows the hit just taken.

## 2. The serpent
A long sea serpent, as good as the best thing in the Free game. A real body of many joints following the head's path
(follow-the-leader, no stiff segments), arching out of the water in loops, scales and a fin, a face with character.
- **The fight has a shape you learn:** it circles (loops show where it is; shots at the body do half) → its wake turns
  toward you and the water glows a clear 1.5 s before each attack → after a missed attack its head is up and slow for 4 s:
  hit it now for full.
- **Attacks, each dodged by sailing well:** *Lunge*, straight along a line drawn on the water (turn out of it). *Coil*, a
  ring closing round you with one gap (sail out of the gap; caught, you are slowed and squeezed until you land 3 hits).
  *Dive*, a dark shadow under you, then up (keep moving). At half health it adds a *tail sweep* and gets a little faster.
- **Fair:** nothing from off screen, no attack without its sign, never two at once, one hit never takes over a quarter of
  a sound hull. Fought with a cog and a gun it takes 60–100 s; a good player takes no damage. Scales gently with the
  fleet, as `kraken/fair.ts` does.
- **Where:** warm southern deep water, never home waters or beside a town; its own rest, never with the kraken. It flees
  if you sail far enough away. The spear is the kraken's only.
- **Reward:** gold and a *serpent scale*: a figurehead your ship wears for good, +10% turning.

## Scenes and tests
`ready=kraken-bar`, `patrol-bar`, `serpent`, `serpent-coil`, `serpent-won`. Test the segments' order, the bar's choice, each
attack's warning time, the gap always being reachable by a cog, and a simple dodging player winning unhurt.

## Result (2026-12-22)
**Part 1, the bar**: done and merged (`bf9310a2`). Since: the kraken's spear hint is said only when she carries none; on a
phone the helm's caption (what to dodge) stands clear of the Missions, where it was hidden behind them, and the stick's
line no longer lies over the ship on a phone held sideways.

**Part 2, the serpent** (`src/life/lights/fighting/serpent/`): done.
- *Its body*: 73 joints on the way its head has swum, 36 columns long, arching in loops that stand still while it glides
  through them. It comes up out of one hole in the sea and goes down through one. Jade scales, cream belly, coral crest,
  frills, horns, eyes that follow her; its face says what it means (aiming, spent, smug, hurt).
- *The fight*: it circles; lunge, dive, then coil, each once, then by the seed; from half its health its tail as well, 15%
  quicker. Every sign is at least 1.5 s, drawn on the water and heard (`serpent-warn`). After a miss its head is up 4 s
  (2.4 s after a hit). A ball on its head counts 2, on its body 1.
- *Fair*: before every attack her ship is sailed on in the rules and must have a way out, else it is not made
  (`dodge.ts`). No lunge from off the screen. A blow takes 1 hit, 2 from a hull of 8 or more. Its health grows with the
  fleet's guns.
- *Numbers*, a plain dodging helm, five seeds each: cog 69 to 91 s, first boat 75 to 109, frigate 59 to 64, galleon 93 to
  126; no hit taken in any.
- *Where*: warm deep southern water; its own rest (15 min of play, down to 7 for a strong fleet), 3 min after a kraken. It
  lets her go 30 columns off, or within 6 columns of a shore, so it never comes up to a quay.
- *Reward*: floating salvage as every beaten foe leaves (5 pieces the first time, then 3) and its scale: a figurehead on
  the ship she steers (it goes with her from ship to ship), her turning 10% quicker.
- *Sound*: `serpent.sounds.ts`. Surfacing, call, warning, strike, dive, and the boss's music (its close when beaten).
- *Words*: `serpent.lines.ts`, nine languages.

**Shared files touched**: `empire/lights/fighting/foes.ts` (`passes`: a foe a ship sails over), `sea/start.ts` (that, and
her turn with the scale), `ships/dress.ts` (the figurehead), `kraken/flesh.ts` (more than one beast), `fleet/fleet.show.ts`
(no rings under it), `wreckage/wreckage.rules.ts`, `sea/life/sealife.*` (shapes shared; quiet while it is up),
`core/warmth.ts` (from `render/worldmap.ts`), `empire/jobs/jobs.css`.

**Scenes**: `serpent`, `serpent-coil`, `serpent-won`, `kraken-bar`, `patrol-bar`, `two-bars`.
**Checks**: typecheck and lint clean; 213 targeted tests pass, and the six scene tests of the full tier; Free digest
`78d81893…` unchanged, free-graph passes. Pictures: `.context/fighting-24/` (not in git), 1440×900, 1280×720, both phones.

**Not done**: nobody has played it by hand; its times are a simulated helm's. A galleon's fight runs past 100 s. A ship
lying still never draws the tail (there would be no way out of it). Frame time was not measured.
