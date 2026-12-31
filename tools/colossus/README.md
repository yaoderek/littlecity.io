# The Colossus's sculpture

The giant is shaped in code and packed into `src/life/lights/fighting/wonder-fights/colossus/giant.bin`.

- `figure.mjs`: every solid of it, by the part it hangs from. Change its shape and its colours here.
- `sdf.mjs`: the shapes it is made of, and the skin drawn over them.
- `carve.mjs`: skins, thins and paints each solid. Each is kept in `.context/tmp/clay` and made again only if its shape changed. After changing how a solid is painted, raise `VERSION`.
- `look.mjs`: a picture of it without the game or the graphics card: `node tools/colossus/look.mjs out.png --views front,quarter,face [--fast]`.
- `bake.mjs`: writes `giant.bin`: `node tools/colossus/bake.mjs`.

Where its joints are, and how it stands for a pose, is `bones.ts` beside `giant.bin`: these tools and the game read the same file.

Its west hand is three parts, one drawn at a time: `fist-west`, `open-west` (palm down, to take her) and `cup-west` (palm up, with her in it).
Its fight in the game's own page, headless, frozen at the moments you ask for: `tools/turn.sh gpu node tools/colossus-look.mjs --plan plan.json --ready colossus-grab`.
