# Look 11: a sea with depth

Derek: "The ocean just looks a bit flat right now ... very flat and one-dimensional, single colored. It'd be nice if it had more depth and more beauty, especially at night: it just looks like a shade of purple."

## What it is now

- `src/render/shaders/sea-look.ts`, the Empire's page only. Laid over the graded water by the sea's own ink, so rings, shots, wakes and pins lie on it untouched. The water stays a flat sheet; all form is worked out.
- **At the helm**: long swells in two sizes, each with a lit and a shaded side and lifted by its height; dabs of light along a crest; the sun's or the moon's road, ending short of the gun's ring. Swells run with the light, for run across it neither side was lit.
- **From above**: no swell at all (it read as corduroy), only large soft patches of depth and wind, each size turned its own way.
- **Colour**: by day the drawing's own, deeper; by dusk teal to ink with gold on it; by night deep blue. By dusk and night the page's grade is not used on the water: its indigo and plum were the purple.
- **Shoals**: a slow net of light on the bottom, and dark weed.
- **Light on it**: lamps, lit windows and lighthouses in broken bars, and the hulls mirrored, from the helm and the town, not from a height. Coins and gold stars lay none: their glow is an odd step of the picture's 255, a lamp's an even one (`surface.ts`; a mark says so with `setParams(1, 0.01)`).
- **The whirlpool**: swells calm toward its rim; by night its funnel is in the sea's blue.
- The veil on sailed but unlit sea is nearly gone from the water.

## How it is paid for

Worked out a pixel at a time it cost 3.8 ms. `SEA_FIELDS` works it out once in 4 x 4 pixels, into the upper half of the mist's two small pictures (the page may read no more pictures); `SEA_LOOK` mixes the colours and cuts the edges a pixel at a time. The old water's own patches and far dashes are left out under it. Low graphics and phones (`levels.ts` `sea: 0`): the colour, patches and swells, no ripples, glints or mirror.

TIMES

## Not done

- No glow of its own in the wakes by night: they are pale foam as before.
- The painted world map (zoomed out past the 3D) keeps its old sea.
- Shallow water drawn as ground (a reef's own flats) is still violet by night.
