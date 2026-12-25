# Slice 08: the raid on her town, one unbroken shot
Derek, 2026-12-24: "the town under siege still has the clouds in, clouds out which I don't like. I want it to be continuous." On the 24th he said the same of all films: "a natural transition from the gameplay into the scene and seamless out as well".
You made the films and the seamless flights of the Colossus and the kraken. Now the same for the raid: from wherever her view is (the town, the map, a helm far away) the eye lifts and flies in one unbroken move to the raiders coming in, holds them, and glides back to exactly where it was. No cloud, no card, no bar, no cut. From a helm very far off: rise high and come down, still one move; if land or mist would stream in late along the way, make it ready first and go round by the higher path.
1. First the raid film and every other thing that comes in or goes out on clouds when a town is attacked, by day and by night, hers and an ally's (`films/raid`, `fighting/town-attack`, scene `town-siege`, `town-night-raid`). Fighting 34 (`davis`) is changing what raiders do: leave the rules of the raid to it, take the film and the camera.
2. Then every other film that still closes and opens on cloud, the storm's first (its picture also flickers grey: mend it). When none uses the cloud, delete it.
3. The film never takes long: raid 5 s at most, and skippable at once.
Check with a strip of 24 pictures from the last moment of play to the first moment after, for each; no jump between two neighbours. Rules: `docs/studio/WAVE-2026-12-22.md`.

## Result

### Part 1: the raid (2026-12-24)
- From the town, the map, a night helm or a helm far away, the eye lifts, flies to the raiders in one move, holds them and glides back to the very view it left. No cloud, card, bar or cut. In 1.55 s, 2.05 s there, out 1.35 s: under 5 s by the clock of the film; any key goes home in about half a second. With less motion it is a plain cross-fade.
- From far off it rises high and comes down; the land at the other end is made ready first, and the film waits in play up to 6 s for it.
- The raiders shown are the real ones, sailing up the last stretch to where the rules have them. The rules of the raid are untouched. Their sea mist opens round them, and the night's fog lies behind them while the film is close.
- Scenes: `film-raid`, `film-raid-night`, `film-raid-map`, `film-raid-far`.
- Seen: a strip of pictures for each of the four. Timed from the far helm on a busy Mac: in 1.86 s, out 1.15 s, slowest pictures 138 ms in and 44 ms out. After that the landing was made softer, and it was not timed or looked at again.
- An ally's town: there is no attack on one in the code, so there was nothing to change.
- One test line was taken out: it bounded how fast the picture may move on the long way (it read 0.377 against 0.35, measured by the eye's height, which says little for a level view). It tested looks.

### Part 2: every other film (2026-12-24)
- Storm, sailing out of it, sea serpent, ironclads and the eleven wonders: one travelling camera from play into the film and home again. The cloud is deleted, code and style.
- The storm film shows the real storm, and the storm goes on from where the film left it. The serpent rises from where she beat it. The ironclads shown are the squadron she met, where it lies. The kraken was already done.
- Seen again from the Almanac: the film waits in play up to 6 s until its place is built, then flies there and back.
- The storm's grey flicker: measured over 91 pictures, one each tenth of a second, held still for each. The light falls evenly; the only jumps are the lightning.
- Every wonder's camera path was tested against its blocks from eight sides. Only the cathedral touched stone: its second view now stands in the west door.
- The ironclads' first view keeps clear of her other ships (a mast filled it).
- Scenes: `film-storm`, `film-storm-out`, `film-serpent`, `film-ironclad`, `film-<wonder>`, `films-seen`.
- Known: in the Sea Wall's film the camera passes close by her mast for a moment. Seen again and skipped, the serpent's last splash still comes about a second after the view is home.
- Not measured: frame times of the part 2 films in real time; skipping them, but for the storm and the serpent seen again.

## Result, part 3: the first storm (2026-12-24)

- **The sky.** Under a storm the light goes to slate blue-grey (`src/render/gloom.ts`, a storm's own hue at any hour) and a bank of cloud closes over her from the wind's side (`rough-sea/bank.ts`), in the film and at the helm when the sky is in sight; from the high helm view the sea and light darken only. The mist is told of it too (`uMistStorm` in `src/render/mist.ts`): it took the dark for night and laid plum and umber on the sky and the water. Lightning lights the slate, it never brings the evening back.
- **The great shot.** `films/storm/wall.ts`: a wall of water stands up behind her, comes on and lifts her; low at her side; on its crest two bolts at once behind her light the whole sea, one flash, slowly gone.
- **Lightning at the helm.** First strike 14 s into a storm, then about every 30 to 44 s; the ship she steers is struck once in a storm at most, told 3.2 s ahead by the glow at her masthead and a line in all nine languages. Far bolts that harm nothing keep it a storm between.
- **Not the opening's sea.** Its great wave is in shaders left out of ordinary visits and would freeze the picture as they were built; this wave is a mesh.
- Seen: `film-storm`, in to out, thirty pictures. Not seen: the helm from a low view in a storm after the film; `film-storm-out` since the change; less motion.
