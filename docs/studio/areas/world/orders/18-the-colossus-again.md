# World 18 The Colossus made again      (core, key art)

## Derek, 2026-12-23
"colossus looks like shit, redo it"

## What is wrong (open `?empire=new&ready=colossus`)
A stack of plain boxes. The head is a crate, the chest a grid of bricks, the arms are square beams at odd angles, no neck, no face, no hands;
its parts do not even meet. From most sides nobody would say it is a person.

## What the player gets
A giant that stops you when it comes out of the mist: the greatest statue in the sea. **A person at a glance, from every side and far away**:
true proportions, weight on one hip, a neck, shoulders, a face with a brow, nose, mouth and eyes that say something, hands with fingers
that hold things, a robe or armour that falls in folds, a crown. Old bronze gone green or worn stone with gold left in the creases, moss and birds'
nests, a cracked knee, rope ladders and little houses that show how big it is. Its lighthouse is held up in the hand as its reason to be. The ring harbour at its feet
stays and is worth the visit; her ship still sails in between its legs.
How it is made is yours: it need not be of the game's blocks. Sculpt it as real shapes, drawn in the game's own ink and paper so it belongs beside
the World Tree and the best of Free's buildings. Draw its outline first from four sides and settle that before any detail.

**The fight stays**, on the new body (`src/life/lights/fighting/wonder-fights/colossus/`): it wakes, its head turns after her, it stamps, swings the
ball on its chain, its three chains break, and set free it bows. It should move as one heavy body with joints, not loose pieces: that is half of
the wonder. Its blows, their signs and its rules stay as they are (Fighting 29 is tuning strength now), and so does everything it blocks and
what her shots hit.

## Yours
`src/life/lights/wonders/colossus.ts`, the fight's meshes, pose and show. Its slot, name and light on the chart do not change; a saved Empire gets the new one.
Scenes `colossus`, `colossus-under`, `colossus-fight`, `colossus-ankles`, `colossus-won` all shown again.
Pictures before you report, full size: from far in the mist, from the helm, from under it, its face close, from behind, awake, swinging, bowing,
at night with its lamp lit. If any one of them would not do as the game's poster, it is not finished.

## Rules
Follow `docs/studio/WAVE-2026-12-22.md` (model Opus 5.6; the queue; pictures at full size; nine languages; the Free digest stays
`a3a8703fb59950ff03cc9336e7dadfab8110c48a`; `tools/free-graph.test.ts` passes; old saves load). Before you report, start the
Free game and the Empire through the dev server (`node tools/starts.mjs <a free port>`): no page errors. Several agents work side by side:
stay in your own files as far as you can, and name in your Result every shared file you changed.
The helm's view is new since 2026-12-23 (`src/empire/jobs/helm.ts`): the eye about 52 degrees up, down to the horizon as the mouse goes up.
Judge everything at sea from that view. W sails, S backs, A/D steer; the mouse only looks and aims. Do not change that.
Speed was hard won: 60 frames a second at 2560x1440. No allocation every frame, far things sleep; measure your scene before and after.
