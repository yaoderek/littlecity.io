# Sea 36 An ocean worth shooting at, and dolphins that speed you up      (core)
Rules: `docs/studio/WAVE-2026-12-22.md`. Port 5436. After Fighting 24 is on lights/main (its health bar, its serpent).

## Derek, 2026-12-22
"Adding scaling oceanic fightables, like low-tier ones, like swordfish, other things that are shootable but make the ocean feel
alive." "Make dolphins give you a speed boost."

## 1. Dolphins
Sail with a pod at your bow and you go **30% faster** (eased in over a second) while they stay, about 20 s, longer if you keep
a steady course. The wake brightens, spray flies, the view widens a touch; no meter. They come to you and race ahead so
you follow. Never in a fight. Shooting one is not possible.

## 2. The ladder of sea foes, small to large
Each has one clear habit you can read, its own way to be beaten, a small reward, and life when nobody is fighting it.
- **Swordfish** (from your first gun): a school of 3–5 flashing past; they turn and dart at your hull in a straight line
  with a fin showing. One shot each. A nibble if they hit.
- **Giant jellyfish**: a drifting glowing field at dusk; slows you and stings if you sail in; popped by one ball each,
  a chain of pops if close together.
- **Sharks** round wrecks: circle, then rush when you stop. Two shots.
- **Giant crab** on a sandbar or reef: throws rocks in an arc with a marked landing; turns its shell to you; shoot when it
  lifts its claws to throw.
- **Manta ray**: huge, peaceful, glides under you; leaps if startled. Only fights if shot first.
- **Ghost ship** in fog (mid game): fades out when aimed at too long, solid when it fires.
- **Old turtle** the size of an islet with trees on its back: friendly, carries a chest if you come alongside slowly.
Strength, numbers and pay grow with the fleet (`kraken/fair.ts`) and distance from home. Home waters have only fish.

## 3. How often
Something to see within about 40 s of open sailing, something to fight about every 2–3 minutes, never two fights at once,
with quiet between. Most are avoidable by sailing on. Small ones use no boss bar: a small one over them once hurt.
Dealt by the deck there is (`met/deck/deck.rules.ts`), a folder each. All die and flee well: no pops, no vanishing.
Cheap: instanced, asleep when far, at most about 20 bodies awake.

Scenes: `ready=dolphin-run`, `swordfish`, `jellies`, `sharks`, `crab`, `manta`, `ghost-ship`, `old-turtle`. Tests: the pace over an
hour's sailing on three seeds, each foe beatable by a skiff with one gun where it first appears, the boost's limits.

## Result (2026-12-22)
**First unit** (merged): dolphins that carry her along 30% faster, and the swordfish.

**Second unit**
- **Dolphins:** they leap about 2.5 columns out from her sides, by turns and further ahead, and as one comes down the next goes
  up. Behind a cog, at least one was in plain view in each of the six pictures looked at.
- **Jellyfish** (evening and night): 8 to 13, drifting in knots. Touching them slows her to 45% and stings. One ball each; those
  within 2.8 columns pop after it, so a ball into a knot takes several (three in the pictures).
- **Sharks:** round a wreck. They circle, and rush down a marked lane once she stops. Two shots each.
- **Giant crab:** needs a shore. Throws rocks at a marked round; a ball rings off its shell unless its claws are up. 3 to 5 hits.
- **Manta ray:** glides under her, leaps if sailed over at speed. Shot, it falls on a marked round, then lies winded.
- **Ghost ship:** fleet strength 5 or more. Thins away when aimed at for 1.6 s, solid when it fires, in banks of fog of its own.
- **Old turtle:** nobody's foe. Lie alongside slowly and it gives its chest.
- **Hurt small foes** show little pips over them, no boss bar. Whales keep away while the turtle or the manta is up.

**How often** (an hour's sailing, three seeds, a made-up sea with an islet every 90 columns):

| | seed 1 | seed 2 | seed 3 |
|---|---|---|---|
| things met | 52 | 55 | 50 |
| seconds between them, mean / longest | 27 / 35 | 27 / 35 | 27 / 32 |
| seconds from fight to fight, mean | 151 | 160 | 155 |
| shortest / longest | 105 / 274 | 108 / 236 | 98 / 234 |
| foes awake at once, most | 13 | 12 | 4 |

Never two of the deck's fights at once. A fight can still be over four minutes off when nothing fits the place she is in.

**Checks:** types and lint clean; sea 243 passed, 16 skipped; i18n, scenes, helm and free-graph 167 passed, 8 skipped; kraken,
serpent, wreckage and fleet 101 passed, 10 skipped (run before the jellies were put in knots). The skipped ones are mostly kept
for the full gate, which has not been run. `met/ladder.test.ts` beats each foe with a skiff and one gun on five seeds. The Free
game's digest is unchanged (`78d81893…`).

**Pictures:** every foe at 1440×900. Ghost ship, turtle and crab also at 844×390; jellies at dusk, ghost ship by night. The ends of the
ghost ship, the manta and the turtle's gift were staged by `testing/sea36.mjs --each`, not played through by hand. 41 to 58 frames
a second with one or two test browsers open, 29 to 36 in the slowest runs; not measured on its own.

**Not done**
- Not pictured: the death of a crab or a shark, and the sharks, manta and jellies at phone size.
- The pace was not measured on the real chart, nor beside patrols and raiders.
- lights/main has moved on (Fighting 26) and is not merged in here; no file is changed on both sides.
