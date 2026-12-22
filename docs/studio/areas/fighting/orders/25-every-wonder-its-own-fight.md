# Fighting 25 Every wonder its own fight      (core, then one run a wonder)
Rules: `docs/studio/WAVE-2026-12-22.md`. Port 5425. After Lighthouses 10 (lights and powers) and Fighting 24 (the bar) are on
lights/main.

## Derek, 2026-12-22
"Add more mechanics to the monuments to make them different and fun to play (e.g. different attacks, weapons, types of craft
that attack you, effects on you)."

## The design (the director's)
One idea a wonder, readable on sight, that uses sailing and not only shooting. Each: a way in, an attack with a clear sign, a
trick or weakness, its power when lit (Lighthouses 10's `power` slot). 3–8 minutes, retry from outside, progress kept.
| Wonder | What happens | Craft or effect | Its power |
|---|---|---|---|
| World Tree | roots rise and close the channels; burn or shoot them to reach the trunk; seed pods fall | vines hold your ship | your ships mend at sea |
| Upside-Down City | waters pull upward: spouts lift and turn your ship; ride three to ring its bells | steering reversed inside a spout | you jump rough water |
| Drowned Cathedral | sail into the nave; ring bells in the order the light shows; drowned choir pulls currents | fog, ghost rowing boats | see in fog and at night |
| Sky Village | not a fight: friendly wind gates, a timed race between the pillars | gusts | a following wind |
| Babel Spire | climb it with your guns: tiers wake one by one, each with a new weapon; tiers fall when their piers break | flaming barrels rolling down the street | your guns reach further |
| Sea Wall | a siege: the gate opens to let gunboats out; slip in or break the hinges | quick gunboats | cannon for your towns |
| Star Fortress | mortars mark the water; the five points cover each other, find the blind one; the captain sorties | fire ships that run at you | heavier shot |
| Colossus | it moves: its arm sweeps, it stamps waves; shoot the chains at ankles and wrist, sail under it | tall waves to meet bow-on | it guards your home |
| Floating Isles | gliders drop bombs; break the anchor chains and an isle comes down, making a bridge or a wave | gliders to shoot down | a glider scouts for you |
| Iron City | its siege stands; tune only | ironclads | as now |

## First run (this order)
What they share (phases, warnings, reset, the boss bar's use, a slot folder a wonder like the lighthouses'), then **three**, very
unlike each other, to final quality: **the Colossus, the Drowned Cathedral, the Floating Isles**. Derek plays them; the rest follow
as cards. The wonders' look stays unless a moving part needs building; a part that moves must look as good as one that stands.
Scenes `ready=<wonder>-fight` and `-won`. Tests: each can be won by a cog and two consorts, each attack's warning, no stuck state.

## Result: the Colossus (2026-12-22)
**What they share** (`src/life/lights/fighting/wonder-fights/`, README there): a wonder's folder claims its slot, and its light, its
conquest, its pins and the sea's push ask that fight. Signs on the water, great waves her ships ride, chains, and a standing
part of a wonder lifted out and moved. The serpent's proof that there is always a way out is asked before every ball blow.

**The Colossus.** Chained by both ankles and a wrist, it takes her for its jailer.
- It swings a great iron ball: a lane (sweep) or a round (slam) is drawn on the water first. The ball then lies in the sea: shoot it.
- It lifts a foot and stamps: a tall wave runs out. Bow on she rides over it; broadside it strikes her and carries her off.
- The ankle chains' posts stand in its harbour: sail in between its feet. The ball cannot reach her there, the waves do.
- Three chains broken it is free, conquered, and its light may be lit. Sail off and it sleeps; what she broke stays broken.
- Its guns of blocks are quiet. An old save that had conquered or lit it has it free. Its recipe is untouched.

**Numbers.** A plain good player with a cog and two consorts frees it on all five test seeds in about 3.5 to 4 minutes of play,
at most two hits taken. Signs stand 1.6 s or more, longer for a ship lying still. 60 frames a second in the scene.

**Scenes:** `colossus-fight`, `colossus-ankles`, `colossus-won` (port 5425). Seen at 1440 x 900 in every state, and on a phone.

**Tests:** the fight's 15 (full), its neighbours', typecheck, lint, free-graph; the Free digest is `78d81893`.
`perf:edit` is over budget on this Mac now, on the base commit as well (other work was running); run in turn, base and this
branch cannot be told apart.

**Not done / asks.** Nobody has played it by hand yet: its difficulty is a simulated player's. From the helm close in she sees legs, ball and chain; the
whole giant shows in the look round and from its name. The old scenes `colossus-guns` and `colossus-last-gun` show guns that
are quiet now: may I remove them? Next: the Drowned Cathedral, then the Floating Isles.
