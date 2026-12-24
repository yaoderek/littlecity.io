# Fighting 30 The town under attack      (core)

## Derek, 2026-12-23
"there should be more attacks on your hometown like the raids, but actually scary, that can affect your production + require mending.
enable automend as a purchasable upgrade for a lot of gold." He liked the idea of a siege in which the town you built decides the day.

## Today
A raid is a longship or two that costs one house, mended for 2 Blocks. It is a nuisance, not a fright.

## What the player gets
1. **Attacks that frighten.** Several kinds, each known at a glance and each with its own answer: ships that lie off and bombard the harbour,
   landings with torches, a night attack out of the fog, and now and then a true siege: an armada on the horizon, in waves, with a great
   ship at its heart. You see it coming (sails, drums, the bell, the sky) with time to sail home or man the guns.
2. **Your town fights.** Towers, walls, cannons, the garrison and moored ships all count, visibly. A well built harbour turns an attack back
   by itself; a careless one burns. She may fight from her ship, from a cannon, or both. It ties building to fighting: that is the point.
3. **Damage that matters.** What is hit is broken and stops: a broken mill, stall or works earns nothing till it is mended, and gold per
   second falls where she can see it and why. A broken yard builds no ship, a broken pier takes no trader. Smoke marks each from afar.
4. **Mending is plain.** One click mends one thing for its price; one button, "Mend all", names the whole price. A mission says what is broken.
5. **Automend**: an upgrade for a lot of gold (dear: a goal for the middle game, by the gold she earns then). The town's builders then mend by
   themselves, one thing after another, and you see them at it. It uses Blocks or gold as mending does. It may be switched off.

## Fair
- **Nobody loses a town.** Buildings break and can always be mended; nothing she built is erased, her saves are safe, and she can always
  afford the first mend (never a spiral). Gold taken has a cap.
- They grow with her town and fleet. None before the first raid of today; the first big one well after her first tower or gun. More often than
  now, never two close together, never while she reads a card or the game is closed (nothing attacks while she is away).
- An attack while she is far out at sea is told at once, with a fast way home, and the town holds long enough for her to come.
Try it with a small, a middle and a great town, weak and strong: a table of what was broken, gold lost, seconds.

## Yours
Raids on the home town (`src/empire/lights/fighting/raids.ts`, `src/life/lights/fighting/raiders/**`, `defences/**`, `src/life/lights/raid/**`), mending, and what broken
buildings earn. Enemies at sea belong to Fighting 29: take its numbers as they are on lights/main when you start.
The Free game's raids stay exactly as they are. Scenes `town-bombarded`, `town-night-raid`, `town-siege`, `town-broken` (after one, to mend) and `automend`.

## Rules
Follow `docs/studio/WAVE-2026-12-22.md` (model Opus 5.6; the queue; pictures at full size; nine languages; the Free digest stays
`a3a8703fb59950ff03cc9336e7dadfab8110c48a`; `tools/free-graph.test.ts` passes; old saves load). Before you report, start the
Free game and the Empire through the dev server (`node tools/starts.mjs <a free port>`): no page errors. Five agents work side by side now:
stay in your own files as far as you can, and name in your Result every shared file you changed.
The helm's view is new since 2026-12-23 (`src/empire/jobs/helm.ts`): the eye about 52 degrees up, down to the horizon as the mouse goes up.
Judge everything at sea from that view. W sails, S backs, A/D steer; the mouse only looks and aims. Do not change that.
Speed was hard won: 60 frames a second at 2560x1440. No allocation every frame, far things sleep; measure your scene before and after.
