# Look 07: a blast with body, and clouds to fly through

Derek, 2026-12-25: "with the nuke blast, when it like hit detonates in mid-air or like detonates on the side of a building, it still appears to go straight up instead of like being an actual volumetric explosion […] right now, the explosion effect was built for a ground detonation, but now a lot of the time it strikes on the sides of buildings […] it should still have a nuke of the mushroom cloud, but it should have like more volume on like the bottom and the sides and like initial impact as well. […]
maybe like some shrapnel, like some more like explosion effects, maybe like a second of like a second, like a small flash to like indicate like a big explosion there […] could we get some volumetric clouds just like in the world as well? It's like when flying around or like doing anything, like actual clouds that kind of are wispy and like float around."

He loves flying the missile more than anything in the game. Empire only; the Free game's nuke stays as it is.

## 1. The blast (first, sent by itself)

Today: `src/life/mischief/nuke.system.ts` (and `nuke-timing.ts`, `meshes.ts`), staged from the ground up; the missile's hit `src/life/lights/sea/missile/{pilot,missile.show}.ts` (`burstAt`: where, which way it flew, what it hit).
What he should see, wherever it goes off (against a wall high up, in mid-air, on water, on the ground):
- **The hit, under a tenth of a second:** a hard white flash with a small sharp star at the very point, one dark frame, then a second, bigger flash. The nearest walls lit white from that side.
- **The burst, the first second:** a ball of fire swelling to every side from that point, down and out as much as up, uneven, lobes pushing past each other, licking round the tower; more of it goes back the way the missile came and out along the wall it struck. A thin shell of shocked air round it. Shrapnel: burning stones and beams thrown on long
  arcs with smoke trails, some at the eye, bouncing and smoking where they fall; a spray of sparks; the hit thing's own colours in the pieces.
- **The weight, one to four seconds:** the fire rolls up into itself and darkens; smoke pours down the wall and spreads over the ground or the sea in a wide low skirt when it gets there; only then the stem draws up from that skirt through the burst's place, and the mushroom opens over it. In mid-air: a full round ball first, its foot falling as smoke, and a thinner stem reaching down.
- **After:** the cloud leans with the wind and thins as now; burning bits, embers and a scorch where it struck, on the wall too if the wall stands.
Drawn in the game's hand (flat tones, ink outline round the whole, on twos), rich in volume: light and dark sides, the inside glowing through, nothing see-through where lobes meet. The new sounds are there (`src/life/lights/sound/`): keep picture and sound on the same beats. The eye is shaken once, hard, and settles.
A hit on a tower still fells it the way it flew; the building must still break at once.
Cost: no frame over 25 ms at 2560x1440 from the effect itself; all pools made before the missile is fired, never at the hit; fewer pieces on a phone. (Platform 35 works on what a blast does to the town: not yours.)
Send pictures in a strip (0, 0.05, 0.1, 0.25, 0.5, 1, 2, 4, 8 s) for a wall hit, mid-air, sea and ground. Scene: `missile-great` as it is, and `blast-wall` (one click from hitting a tower's side), `blast-air`.

## 2. Clouds in the world

There are low-poly heaps far off in the sky already (`src/render/sky-clouds.ts`, `shaders/day-sky.ts`): made things, facets, lit by the sun, blue in shade. He likes low-poly that respects depth. Now clouds in the world itself, at flying height, that drift with the wind, throw soft shadows that slide over sea and land, and that she can fly through:
- Wispy: torn and stretched, thin at the edges, a few big ones with body, many small shreds; growing and thinning slowly. The same light and colours as the sky's, at every hour (gold at dusk, blue by night). In front of a mountain or a tower they hide it; behind it they are hidden.
- Flying the missile or by F: they rush past, one now and then closes round the eye for a moment as soft white with streaks, then opens on the view. That moment should be a joy.
- At the helm: a few between her and the far wonders, round the high peaks and the tall wonders' heads.
- Over her town from above: never between her and what she builds; only their shadows, faint, and a shred at the view's edge when far out.
- Not on the map. Little on reduced motion. Few, cheap, one draw or two; no frame slower than now by more than 1 ms at 2560x1440.
Scene: `fly-clouds`. Pictures at day, dusk, night, from the missile, F, the helm and the town.

## Result, part 1: the blast

The missile's blast is its own now: `src/life/lights/sea/missile/blast/shape.ts` says what is where at each moment (pure),
`blast.show.ts` starts it at the hit, `src/render/blast-pass.ts` draws it. Its room and shaders are made while the missile's breath
is held. `nuke.system.ts` keeps only what runs over the ground for it; the Free game's nuke is as it was (its digest passes).

**Scenes**: `?empire=new&ready=blast-wall` and `blast-air`: one click, and the missile flies itself there. `missile-great` as it was.

**Cost at 2560x1440**, timed by turns with and without it at six moments: 0 to 2.8 ms a frame; the whole frame's median 16 to 24 ms.
In real flights at 1440x900 the longest frame of the blast was 33 ms (83 before).

**Tools**: `tools/blast-look.mjs` (pictures at set moments, `--cost`), `tools/missile-film.mjs --scene blast-wall --plan none`.

**Not checked**: the sound against the picture by ear; a real phone; Windows; reduced motion (nothing is changed for it);
the look from over the town.
