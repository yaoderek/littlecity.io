# Fighting 40: guns for the town

Derek, 2026-12-25: "just like have the mortar be a separate viable thing that you can use to defend your base but also like have cannons be upgradable so like when you're like when you hover over a cannon or like click on a cannon you can like upgrade it as well and then also I've got a corresponding tutorial like this when you like initially defend your base it's like it tells you to defend your base with the cannon and then or like as one of the
missions and it like one part of it will be like upgrade the cannon"

1. **A cannon that grows.** Point at a Cannon she placed: its tag says what it is and "Upgrade: 200 gold"; a click does it there and then. Three steps: the Cannon as it is; a **Long gun** (longer barrel on a stone stand: reaches further, hits harder); a **Great gun** (heavy bronze on an iron turntable, a little powder house beside it: harder still, two shots close together).
   Each is seen at a glance from the town's usual view and sounds bigger. The upgrade is a moment: old barrel hoisted off, the new one set down, a proving shot out to sea. The tag says plainly what it gains ("Reaches further. Hits harder."), and pointing shows its reach on the water. Prices from `docs/studio/economy/README.md`, so a first upgrade comes soon after the first cannon, the last with a galleon.
   Kept in the save by the cannon, moved with it, given back with it: taken up (Home 40), what the upgrades cost is not lost.
2. **A mortar for the town.** Its own building in Buildings: squat, fat-barrelled, in a round pit of sandbags or stone. Very long reach, slow, a high arc with a whistling shell and a ring on the water where it will land; a burst that hurts every ship close by; it cannot hit what is right under it. Cannons for what is near and quick, the mortar for a pack coming in or a big slow
   ship standing off to bombard: both worth having, neither instead of the other. Two steps of its own by the same tag. It comes with the second raid's strength of foe or the frigate, whichever is first. Use what the ship's mortar has (`src/life/lights/sea/mortar/`): one shell, one burst. The guns lay and fire by themselves, as now.
3. **Taught by the first defence.** One mission in small steps, each done by doing: as the first raid is over (or before it, if she has gold): "Guard your harbour": *Place a Cannon by the shore* (the hand puts it in hers, the good places glow) → *Upgrade it* (the hand on its tag; the first upgrade is dear enough to matter, never out of reach: she has the raid's prize) →
   the next raid comes on a clear day, small, and her gun meets it: "Your Cannon got one!" → later, when it opens: *Build a Mortar*. It follows Fighting 37's lesson of the tools and must not talk over it. One short line at a time, waiting on her click as all missions do.
4. **Raids that answer.** Raiders weigh guns by size (Long 1.2, Great 4, Mortar 2, Great mortar 4.5 Cannons), so their hulls grow with them, 1.8 times as fast in a siege. And the first gun is felt (the director, 2026-12-25): under her guns' fire they carry off less, by the hits those land at once: a lone Cannon spares a third of a robbery, a Long gun half. This holds for a landing too. A simulation, 20 raids each, no ship and no hand of hers (gold is the mean over all raids; about one in seven is driven off by her people even with no gun):

| town | guns | by day: broken, gold | by night: gold | siege: broken, gold |
|---|---|---|---|---|
| small | none | 2.6, 17 % | 17 % | |
| small | 1 Cannon | 2.0, 2.7 % | 0.7 % | |
| small | 1 Long gun | 1.6, 1.0 % | 0.5 % | |
| middle | none | 4.0, 21.3 % | 21.3 % | 8, 25.5 % |
| middle | 1 Cannon | 3.8, 14.2 % | 10.8 % | 8, 17.0 % |
| middle | 1 Long gun | 3.6, 8.1 % | 2.5 % | 8, 11.2 % |
| middle | 3 Cannons | 2.6, 0 | 0 | 7.8, 0 |
| middle | 3 Long guns | 1.9, 0 | 0 | 7.5, 0 |
| middle | 2 Long guns, Mortar | 1.1, 0 | 0 | 6.0, 0 |
| great | none | 3.9, 21.3 % | 21.3 % | 8, 25.5 % |
| great | 1 Cannon | 3.8, 14.2 % | 14.2 % | 8, 17.0 % |
| great | 1 Long gun | 3.6, 9.4 % | 3.8 % | 8, 11.2 % |
| great | 4 Cannons | 2.0, 0 | 0 | 7.5, 0 |
| great | 4 Great guns | 0.1, 0 | 0 | 2.5, 0 |

What a siege costs a guarded harbour is buildings to mend, not gold.

Scenes: `harbour-guns` (a cannon of each step and a mortar, a raid coming in, gold to spend), `guard-harbour` (the mission from its start).
Home 40 (undo, R turns, right-click takes back) and Sea 48 (ships' tags) work at the same time: use their tag, do not make another. Send in parts: 1, then 2, then 3 and 4.

## Result

**A Cannon that grows.** Point at one: its tag has "Upgrade: 200 gold" and what it gains, its reach is a white ring on the water, and a click does it. Cannon → Long gun (200) → Great gun (2,500). The old barrel is hoisted off, the new one set down, and it fires a proving shot to sea. Each step is a block kind of its own (`src/core/guns.ts`), so the save, a move and a taking up keep it; an undo gives back the grown gun. Grown guns are never sold on the bar.

**A Mortar for the town** (1,200 gold, a quarter more each time), in a pit of sandbags; one step up, the Great mortar (4,000). I read "two steps of its own" as these two sizes. On the bar once two raids have come or a frigate may be built.

| gun | reach | seconds a shot | hits | too near |
|---|---|---|---|---|
| Cannon | 26 | 3.4 | 1 | |
| Long gun | 32 | 4.8 | 2 | |
| Great gun | 37 | 4.6 | 2 balls of 2 | |
| Mortar | 50 | 11 | 3, and 2 to all within 5.5 | 12 |
| Great mortar | 62 | 10 | 5, and 3 to all within 7 | 12 |

**The mission**, a row at a time in the Missions, each waiting for her click: Place a Cannon by the shore (in her hand, good places glow) → Upgrade your Cannon (the view goes there, the hand over it) → one light brig by day: "Your Cannon got one!" → Build a Mortar. Silent while the tools lesson runs and in any raid. A town past its fifth raid gets no small raid: whatever comes next is met.

**Raids that answer.** Raiders weigh guns by size (Long 1.8, Great 4, Mortar 2, Great mortar 4.5 Cannons), so their hulls grow with them. A town with Cannons only meets what it met before, until its guns weigh more than 11 Cannons. A simulation, 8 raids each, no ship and no hand of hers (gold lost is the mean):

| town | guns | raid by day: broken, gold | siege: broken, gold |
|---|---|---|---|
| middle | none | 3.9, 23 % | 8, 27 % |
| middle | 1 Cannon | 3.8, 22 % | 8, 26 % |
| middle | 3 Cannons | 2.8, 0 | 8, 0 |
| middle | 3 Long guns | 0.5, 0 | 3.8, 0 |
| middle | Mortar only | 3.3, 0 | 8, 26 % |
| middle | 3 Long guns, Mortar, Tower | 0.4, 0 | 2.4, 0 |
| great | none | 3.9, 23 % | 8, 27 % |
| great | 4 Cannons | 2.1, 0 | 7, 0 |
| great | 4 Great guns | 0.1, 0 | 1.3, 0 |
| great | 3 Great guns, 2 Mortars | 0.1, 0 | 1.3, 0 |

(The "none" rows are of 10 raids, taken before the last change of weights, which does not touch them.)

Scenes: `harbour-guns`, `guard-harbour`; the five guns in a row: scenario `empire.town-guns`.

Tests: `town-guns.test.ts` (gold once, the save, the mission from any save), one in `game.test.ts` (undo).
