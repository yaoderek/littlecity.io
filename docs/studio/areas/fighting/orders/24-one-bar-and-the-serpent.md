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
