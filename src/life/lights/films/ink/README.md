# The ink kit

A small picture-maker of its own (raw WebGL2) for films that are drawn, not filmed: the opening uses it, and the boss intros can.
It looks like the game made bolder: flat colour in two or three tones with a hand-cut edge, one strong light, the game's ink line.

**One rule makes it look drawn: two clocks.** Cameras and bodies run smooth; whatever a hand would redraw (claws of foam, rain, speed
lines, sparks) steps twelve times a second. The shaders have both (`uT`, `uTwo`); in your own sums use `Math.floor(t * 12) / 12`.

## A frame

```ts
const ink = new InkStage(document.body);        // its own canvas over the page; ask ink.ready() each frame until true
ink.begin(eye, look, t);                        // the lens; the light and the air; the film's clock
ink.shadows(middle, reach, () => things());     // if it wants shadows: before the things, which are then drawn again
ink.things([[thing, matrix]]);                  // the game's own meshes: ink.thing(pack([mesh]))
ink.sea(told); ink.wall(matrix, told);          // a sea; one great wave with a section of its own (and, if asked, an eye in it)
ink.puffs(many, told); ink.crowd(many, told);   // cloud; many of one small thing (claws, drops, gulls)
ink.sky(told);                                  // after everything solid: it fills what is left
ink.light(strokes.data, strokes.corners, { halo: true }); // light laid over it all: lamps, beams, lightning
ink.end({ impact, speed, rain, fade, wash });   // the page: ink, impact frame, speed lines, rain, paper
ink.release();                                  // lets the card's memory go
```

Everything is a function of `t`, so a held moment is the moment played. Cover the page with `setCovered(true)`
(`src/render/sea-storm.ts`) and the game's picture is not drawn underneath.

## What is where

| File | What |
|---|---|
| `stage.ts` | `InkStage`; the types `Look` (light and air), `Page` (the last pass) |
| `glsl.ts` | the shaders |
| `maths.ts` | lens, flights through keys, eases, chance that is the same every time. A picture held upright opens the lens by itself |
| `sea.ts` | the sea's height in numbers, sum for sum as the shader has it: `lies()` sets a hull on it |
| `strokes.ts` | lightning, beams, rings of light |
| `shapes.ts` | a claw of foam, a drop, a gull |
| `water.ts` | `Water`: the great wave (its section, its foam, the eye in it) and water flung up from a point; `onWall()` sets a boat on its foot |
| `arm.ts` | a kraken's arm: one straight drawing laid along a spine of 64 points (`bent`), so it is posed by the line it makes; `standing` gives six that rise from the sea |
| `../sound.ts` | `FilmSound`: a film's sounds, piano, beds and silences written against its clock (the opening's: `../../opening/trailer/score.ts`) |
| `pack.ts` | the game's meshes at sixteen bytes a corner (a worker can do it) |

## Traps

- An impact frame is a flash: two or three frames, and never more than three flashes in any second. Nothing checks this for you.
- `ink.sea` draws over whatever stands lower than it: put a boat on it with `lies()`, on a wall's foot with `onWall()` (`water.ts`).
- Close to a hull, put the eye in her own frame, or the next sea will be between them.
- A lantern's reach that lights a tall thing also turns the sea under it to sand: give `ink.sea` a shorter one of its own (`uEmber`).
- A frame of a film that throws, a card that is lost or a worker that fails must bring the film to its end, never stop it (`opening/film.ts` `drop`).
- Play it through, not only held: `tools/film/play.mjs` records its sound, its frame times and that it ends.
- `scale` is how large the pictures are drawn against the page (1.25: crisper lines than the screen). Lower it on a weak machine.
- `fwidth` belongs in fragment code only (`cut`); the vertex shaders share `COMMON`, not `FRAG`.
