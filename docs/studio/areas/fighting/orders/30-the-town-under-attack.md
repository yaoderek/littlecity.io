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

## Result

Branch `yaoderek/town-under-attack`.

**What comes.** Besides the landings with torches of before: *shelling* (Red Sails brigs lie off by day and fire on what earns), a *night raid* (black
sloops with red lanterns out of a fog bank, throwing fire) and now and then a *siege* (the sky goes dark, two waves of brigs, then the armada's
great ship; sink it and the rest run). Told at once: bell, drums, a line at the top with "See", or "Sail home" at a helm far off, which has her
there at once. They heave to in sight first: 32 s for a shelling, 12 s at night, 50 s for a siege; 100 to 150 s while she is far off; a Tower adds 14 s.

**The town fights.** Cannons, Towers and a marble keep fire by themselves, Walls take balls, moored ships help (one hit in 2.4 s tells, so the town
decides). She may also take the helm or fire a Cannon herself: both hit them. Moored ships are never shot at.

**Damage.** What is hit is a ruin that keeps its shape (stage 2), earns nothing and smokes in the Free game's smoke. At most 4 places (8 in a siege),
30% of her buildings, half her income; no gold is taken. A broken yard builds nothing (a ship on its slip waits, its progress kept); no trader comes to a
broken pier or during a fight.

**Mending.** A hammer and price over each broken place; at the top how many, the gold a second lost, "Mend all" with its price, and Automend; a Missions
row. The first mend after an attack is free if she has no Block and less gold than the price of one Block's worth.
**Automend**: 5,000 gold (some eight to ten minutes of a middle game's income), at the top or in the gold's card, with a switch. One building after another.

**When.** After her first raid and 7 minutes after her first gun or Tower (with none: after 4 raids), in a town of 6 buildings or more; 8 to 11 minutes
apart; a siege from 16 buildings, after 3 attacks from the sea, with 4 between. Never with a card open or the game closed. One under way is not saved:
a save made in it is closed with no more lost.

**Table** (left to itself, mean of 6 seeds; small 1.4, middle 5, great 11 gold a second; sunk, broken and lost are per attack):

| attack | town | guard | ships | sunk | broken | nothing broken | gold/s lost | of its income | walls took | seconds |
|---|---|---|---|---|---|---|---|---|---|---|
| shelling | small | weak | 2.0 | 0.0 | 2.7 | 0% | 0.49 | 38% | 0.0 | 93 |
| shelling | small | fair | 2.0 | 1.2 | 1.8 | 0% | 0.41 | 32% | 0.0 | 92 |
| shelling | small | strong | 2.0 | 2.0 | 0.8 | 17% | 0.08 | 6% | 0.0 | 50 |
| shelling | middle | weak | 4.0 | 1.3 | 3.8 | 0% | 1.06 | 23% | 0.0 | 94 |
| shelling | middle | fair | 4.0 | 2.8 | 2.7 | 0% | 0.78 | 17% | 0.0 | 81 |
| shelling | middle | strong | 4.0 | 3.0 | 0.5 | 50% | 0.12 | 3% | 0.8 | 49 |
| shelling | great | weak | 4.0 | 2.2 | 3.8 | 0% | 0.92 | 9% | 0.0 | 93 |
| shelling | great | fair | 4.0 | 3.8 | 0.8 | 50% | 0.20 | 2% | 1.2 | 53 |
| shelling | great | strong | 4.0 | 3.7 | 0.0 | 100% | 0.00 | 0% | 0.5 | 48 |
| night | small | weak | 2.0 | 0.0 | 2.3 | 0% | 0.44 | 34% | 0.0 | 73 |
| night | small | fair | 2.0 | 1.8 | 1.7 | 17% | 0.37 | 29% | 0.0 | 64 |
| night | small | strong | 2.0 | 2.0 | 0.3 | 67% | 0.08 | 6% | 0.0 | 34 |
| night | middle | weak | 4.0 | 1.8 | 3.8 | 0% | 1.06 | 23% | 0.0 | 73 |
| night | middle | fair | 4.0 | 3.3 | 2.0 | 17% | 0.57 | 12% | 0.0 | 55 |
| night | middle | strong | 5.0 | 3.7 | 0.2 | 83% | 0.04 | 1% | 2.5 | 35 |
| night | great | weak | 5.0 | 2.8 | 3.3 | 0% | 0.80 | 7% | 0.0 | 69 |
| night | great | fair | 5.0 | 3.8 | 0.5 | 50% | 0.12 | 1% | 1.2 | 43 |
| night | great | strong | 5.0 | 4.0 | 0.3 | 67% | 0.08 | 1% | 1.3 | 40 |
| siege | middle | weak | 6.0 | 2.0 | 8.0 | 0% | 1.98 | 43% | 0.0 | 222 |
| siege | middle | fair | 8.0 | 6.3 | 7.8 | 0% | 2.02 | 44% | 0.0 | 179 |
| siege | middle | strong | 10.0 | 10.0 | 1.0 | 0% | 0.24 | 5% | 9.3 | 138 |
| siege | great | weak | 7.0 | 3.8 | 8.0 | 0% | 2.08 | 19% | 0.0 | 214 |
| siege | great | fair | 9.5 | 9.2 | 2.7 | 0% | 0.73 | 7% | 9.0 | 146 |
| siege | great | strong | 10.0 | 9.3 | 1.8 | 0% | 0.46 | 4% | 6.2 | 141 |

A siege on a middle town with only two Cannons and a Tower breaks as much as on a careless one: it wants a well built harbour.

**Speed**, 2560x1440, `town-siege`, one page and one view: at peace 8.9 ms a frame at the median (111 fps), under siege 11 ms (about 90 fps). An earlier
round, with other work loading the Mac, gave 16 ms under siege, so only the calmer round compares. Not measured on a quiet Mac.

**Checks.** Typecheck and lint clean. 409 tests in 59 files passed (attacks, mending, raids, neighbours, cannon, jobs, the interface, words, the free
graph); after the last change, the broken yard, its own 119 passed. Digest `a3a8703f...` unchanged. `tools/starts.mjs`: Free and three Empires, no page errors.
Pictures of all five scenes, a Cannon in hand, the helm, "Sail home", and how a shelling ends were opened at 1440x900.

**Scenes** `?empire=new&ready=` `town-bombarded`, `town-night-raid`, `town-siege`, `town-broken`, `automend`.

**Shared files changed.** `src/empire/lights/fighting/raids.ts`, `fighting/rules.ts`, `shared/context.ts`; `neighbours/rules.ts` (trader); `sea/rules.ts` (yard);
`src/empire/jobs/gun.ts`, `src/life/cannon/guns.ts` (attackers as targets of a Cannon); `src/render/gloom.ts` (two may darken the sky); `src/life/lights/sea/show.ts`,
`sea/start.ts` (home at once); `src/ui/lights/index.ts`, `cards.ts`, `words.ts` ("route" in the gold's card now reads "Trade routes"), `works/works.css`;
`guide/steps.ts`, `guide/index.ts` and `src/i18n/locales/*.json` (the old line "What they burnt stays burnt..." is gone: the Missions row says it).

**Not done.** Not played through over hours: when attacks come is tested in the rules only. The great ship's sinking and a siege's end were not pictured.
The landing's own end line still says "Mend them: Tools, Mend", which works. `src/ui/lights/index.ts` has also changed on lights/main since: expect to merge it by hand.
