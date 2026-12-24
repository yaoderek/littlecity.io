# Fighting 31 What a wonder gives you      (core)

## Derek, 2026-12-23
To the idea that a beaten wonder is yours: "id prefer it to be more like custom vessels or custom things you can add to fleet, i dont think an
actual walking colossus would be the move. itd be too op."

## What the player gets
Each wonder won gives **one thing nobody else has**: a vessel for her fleet, or a piece fitted to a ship, made in that wonder's own image.
Seen across the bay you know where it came from. The director's first thoughts, better ones welcome:
- the Drowned Cathedral: a bell ship; its toll makes foes near it lose their aim for a few seconds
- the Floating Isles: a small balloon tender that goes with the fleet and drops one bomb, then must wind up again
- the Tree: a living ship of green wood, slow, that mends herself at sea
- the Colossus: a bronze ram in the shape of its fist, for any big ship's bow
Cover the wonders that have a fight today, and leave a plain slot (one folder each) for those to come.
- **Fun and different, never too strong.** Each does one clear new thing with a real weakness; none is simply the best ship. Beside a galleon of
  the same price class it wins some fights and loses others: show it in a table. One of each; sunk, she can be built again at the yard for a price.
- **The winning is a moment**: the wonder gives it up before your eyes, and it sails or is lifted into your fleet.
- It is steered, moored, repaired, named, fitted and called to the fleet as every ship is, and has a card. The Almanac shows the ones
  still to win as dark shapes.
Someone who has already won a wonder in an old save gets its gift the next time they sail there.

## Yours
A new folder `src/life/lights/fighting/wonder-gifts/`, and the ship kinds it needs, built on what Sea 40 (her ironclad) made for new kinds.
Scenes: `gift-<wonder>` for each, and `gift-fleet` (all of them sailing together).

## Rules
Follow `docs/studio/WAVE-2026-12-22.md` (model Opus 5.6; the queue; pictures at full size; nine languages; the Free digest stays
`a3a8703fb59950ff03cc9336e7dadfab8110c48a`; `tools/free-graph.test.ts` passes; old saves load). Before you report, start the
Free game and the Empire through the dev server (`node tools/starts.mjs <a free port>`): no page errors. Five agents work side by side now:
stay in your own files as far as you can, and name in your Result every shared file you changed.
The helm's view is new since 2026-12-23 (`src/empire/jobs/helm.ts`): the eye about 52 degrees up, down to the horizon as the mouse goes up.
Judge everything at sea from that view. W sails, S backs, A/D steer; the mouse only looks and aims. Do not change that.
Speed was hard won: 60 frames a second at 2560x1440. No allocation every frame, far things sleep; measure your scene before and after.
