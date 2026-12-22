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
