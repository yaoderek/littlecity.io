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

## Result
**The Colossus is a person now.** A bearded king of worn stone in green bronze armour, a crown of sun rays (one broken) on his head, his weight on one
hip: he reads as a person from the front, the back, both sides, below and far off. He holds an islet with the lighthouse, a cottage and a tree
in his open hand. Nests with eggs, moss, a cracked knee, ladders, and little houses on his shoulder and foot show his size. He is sculpted, not
built of blocks, and drawn in the game's ink and paper. The ring harbour and its town stay; her ship sails in between his feet.

**He moves as one heavy body.** Asleep his lids are down and his head hangs; he wakes, lifts his head and scowls after her; he leans into
the swing, sinks after the slam, puts his weight on one leg to stamp, reels when a chain breaks; set free he throws his arm up, then bows with his
fist on his breast. Blows, signs, rules and strength are untouched (`colossus.rules.ts` not edited).

**How it is made.** `tools/colossus` (its README) shapes and paints him and writes `giant.bin` (832 KB, fetched by any Empire that has him on its chart, never by Free:
not measured on a slow line). Thin blocks inside him stay in the world, not drawn, and are what stands there if the file never loads.

**Shared files changed**
- `src/world/big/relay.ts`: older saves are known as "only this wonder changed". Without it a kept Empire lost what she had seen beyond the near sea.
- `src/world/big/save-before-cathedral.test.ts`: that old save now differs by the Colossus too. New: `save-before-colossus.test.ts`.
- `src/life/lights/fighting/wonder-fights/chain.ts`: a chain can be hauled in (the Floating Isles' chains are drawn as before).
- `src/life/lights/wonders/in-place.test.ts`: the Colossus's own print, since its recipe is new. No other print changed.

**Speed**, built game, 2560x1440, scene `colossus`, 10 s: before median 16.7 ms, 95th 16.7, worst 17; after median 16.7, 95th 16.8, worst 33. First
frame 4.6 s before, 4.9 s after (one run each). In the fight (dev server): median 16.6 to 16.7, 95th 19 to 20, worst 23 awake and 44 asleep.
He is 105,700 triangles near, 13,000 far.

**Checked.** The five scenes looked at. Typecheck and lint clean; the Free digest is `a3a8703f...`; free-graph, no-throw 001-010, opening/before, the
wonders, pins, conquest, wonder guns, every wonder fight and the old-save tests pass. `tools/starts.mjs`: no page errors.
The print test failed once straight after two builds and passed on the runs since; it has a time limit, which is the likely cause, not proven.

**Pictures** are in this workspace's `.context/colossus` (not committed).

**Not done, or worth knowing**
- Within about 26 columns the helm's view shows only his feet until the mouse looks up. That is the new helm view, left alone.
- At night he is a dark shape against the sky, with his eyes, his lamp and its beam bright; lamplight does not fall on him.
- The chain and the aiming targets still make a few small objects a frame, as they did before; the body itself makes none to speak of.
- Not played through by hand; the swing, the stamp, the reel and the bow were judged from frame sequences.
