# Sea 40 The ironclad in her own shipyard      (core)
It takes the place of Sea 32 (never begun). Read that order first: its "What the player gets" holds.

## Derek
2026-12-17: "add ironclads in your own shipyard". 2026-12-23: do it.

## What the player gets
Winning the Iron City unlocks the ironclad. A plain step in her yard (the works it needs) and then she can build one: the Iron City's
ironclad in her own colours, steam and sail, the hardest hull and the longest guns, dear in gold and Blocks. It is bought, sailed, steered,
moored, repaired, fitted and sunk exactly as her other ships are, and joins the fleet by pointing at it (E). Building it should feel like the
top of the ladder: the yard shows it on the slip as it is built, and its first sailing is a moment.
Missions lead to it once the Iron City is hers. Today's stand-in (iron plate as the unlock) goes or stays as makes plain sense; say which.
Seen from the higher helm view it must read at once as the biggest thing she owns.

## Yours
The shipyard, the ship kinds and their drawing, the ship's card. Enemy ironclads' strength belongs to Fighting 29.
Scenes `her-ironclad` (at her quay), `ironclad-building` (on the slip) and `ironclad-fleet` (leading her fleet into a fight).

## Rules
Follow `docs/studio/WAVE-2026-12-22.md` (model Opus 5.6; the queue; pictures at full size; nine languages; the Free digest stays
`a3a8703fb59950ff03cc9336e7dadfab8110c48a`; `tools/free-graph.test.ts` passes; old saves load). Before you report, start the
Free game and the Empire through the dev server (`node tools/starts.mjs <a free port>`): no page errors. Five agents work side by side now:
stay in your own files as far as you can, and name in your Result every shared file you changed.
The helm's view is new since 2026-12-23 (`src/empire/jobs/helm.ts`): the eye about 52 degrees up, down to the horizon as the mouse goes up.
Judge everything at sea from that view. W sails, S backs, A/D steer; the mouse only looks and aims. Do not change that.
Speed was hard won: 60 frames a second at 2560x1440. No allocation every frame, far things sleep; measure your scene before and after.
