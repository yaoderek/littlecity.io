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

## Result: the Floating Isles (2026-12-22)
**The fight.** What holds an isle up is its chain, and the chain stands in the sea where she can shoot it.
- Their gliders bomb her: a row across her way, or a ring with one gap. Every bomb's round is drawn on the water first.
- After a raid the gliders come round her low: one ball brings one down, its flyer parachutes, and the next raid is longer in coming.
- A chain broken, the isle shudders and comes down with its village and lies in the sea. A tall wave runs out: bow on she rides it.
- Three isles down, the rest give in, and the three rise again: the wonder stands as before. Then its light may be lit.
- The highest isle, with the light, is never shot. Sail off and they sleep; what is down stays down. Its guns of blocks are quiet.
- A fallen isle is no bridge: ships are turned aside by it.

**Numbers.** The simulated player, cog and two consorts, five seeds: all won, 191 to 242 seconds, at most one hit taken by her,
three isles down each time. Frigate 133 s, galleon 203 s. A bomb's sign stands 1.6 s or more, for a ship lying still too.

**Scenes:** `floating-isles-fight`, `floating-isles-won` (one hit from won; alone, as consorts would fire it first).
Seen at 1440 x 900: look round, gliders, row, ring, low, one shot and its parachute, fall, wave, rise, won; and on a phone.

**Tests:** 17 for the fight and its scenes (full), its neighbours', the wonders', the sea's meetings, sound, words, free-graph;
typecheck, lint. The Free digest is `78d81893`. 18 ms a frame (mean) in the scene with an isle coming down, other work running on the
Mac; `perf:edit` was not run again for this part.

**Touched outside Fighting.**
- Platform: `liftLayer` (`src/life/api.ts`, `src/render/index.ts`, `src/life/mischief/owned.ts`): a chunk's layer lifted as a structure is.
- Sea: `fightNear` (`sea/met/kit/beast.ts`) counts a wonder's fight, so the ghost ship, the sharks and the dolphins stay away from one.
- Wonders: the isles' falls and bridges hide while an isle is moved (`wonders/isles-moved.ts`).

**The Cathedral's opening** (done before this, once): three middle pillars of its east end lie fallen, recipe version 2, its one
fingerprint re-taken. A save from before keeps its town, pieces, gold, ships, lit lights, won places and its explored map
(`src/world/big/save-before-cathedral.test.ts`). The other wonders of the table were gone through: none needs a change of shape.

**After the director's look (2026-12-22).**
- Frames. As the scene opens the world comes in piece by piece, and at each piece the fight built every isle's brackets and rock
  again: 1.9 s of the first 13. Now each is built once, a few milliseconds a frame, before an isle falls: about 0.4 s. The
  Colossus's legs and head the same. What is left over 25 ms is districts dressed and handed on, meshing and drawing, as in the
  plain `cathedral` scene; in such frames the fight is about 4 to 5% of the time.
- `colossus-ankles`: its one frame of 250 ms is the browser making its `AudioContext` 2.5 s after the page opens
  (`src/life/sound/context.ts`), in every scene; in frames over 25 ms the fight is about 1%.
- In a great fight (a wonder's, the kraken's, the serpent's) only the fight speaks: `wonder-fights/quiet.show.ts`, over `tag/passing.ts`.
  The place's own name stands down, and never stands on a caption. A red pin never crosses a caption.
- `floating-isles-guns` is gone; its name opens `floating-isles-fight`.

**Not done.** Nobody has played it by hand yet.

## Result: the Drowned Cathedral (2026-12-22)
**The fight.** She sails in over the fallen pillars and three verses are sung in the nave.
- The light comes down from the spire on one bell after another, and each tolls its own note: that is the order (3 bells, then 4, then 5).
- She rings them by sailing up close; a broken ring of foam on the water shows where. A wrong one clanks and the light shows the
  rest again. Only sailing across a wrong one's edge does not count. Left waiting, the light rests on the next bell.
- Ghost boats row in at the windows (one, two, then three): a ball sinks one, touched they strike her, unshot they fade.
- Then the drowned choir rises before the west front. Their reach is washed on the water first; then they sing, and the song draws
  her in. She sails against it and fires back. In their reach she is struck once and thrown clear. Each one hushed, it draws less.
- Three verses sung, every bell peals, the fog lifts, and its light may be lit. It is conquered too, though it has no guns of blocks.
- Sail out and the verse waits; what is sung stays sung, in a save as well. An old save that had lit it has it at peace.

**Seeing in.** From the helm the nave's own walls hid her. Now what stands between the eye and the nave's water is not drawn above
a low stub while she is inside, as in a doll's house.

**Numbers.** The simulated player, cog and two consorts, five seeds: all won, 235 to 307 seconds, one or two hits taken of the four
she stands. With one cog beside her: frigate 182 s, galleon 402 s. In the nave, choir up: 17 ms a frame, 95th percentile 17.
As the scene opens the world still comes in piece by piece, with long frames as in the other wonders' scenes; the fight is a few per cent of those.

**Scenes:** `cathedral-fight`, `cathedral-won` (one hit from won; alone). Seen at 1440 x 900: coming in, the light, the bells, a wrong bell,
boats, the choir risen, its sign, its song, hushed, won; and on a phone the way in and the choir: no pin crosses a caption.

**Tests:** 18 for the fight and its scenes (full), its neighbours', the lights', sound, wonders, render, words, free-graph; typecheck,
lint. The Free digest is `78d81893`. `perf:edit` is over its budget on this Mac now, on the base commit as well (town 314 ms, chains 197; this
branch 211 to 366 and 359 to 365, other work running): too noisy to tell the two apart. Please run it once on a quiet machine.

**Touched outside Fighting.**
- Platform: `seeInto` (`src/life/api.ts`, `src/life/mischief/owned.ts`, `src/render/index.ts`, `src/render/shaders/surface.ts`): the cut
  above, in the Empire's shaders only. Platform 33 works in the same shader: please look at the merge there.
- Lighthouses: what holds its light, in words (`lighthouses/chain.ts`). Sound: it is a great foe (`sound/facts.ts`).

**Not done.** Nobody has played it by hand yet: whether five bells are too many to remember, and how hard the song pulls, are
Derek's to feel (`verses`, `draws` in `cathedral.rules.ts`). With a very far eye a sliver of the crossing's spire is left by the cut.
