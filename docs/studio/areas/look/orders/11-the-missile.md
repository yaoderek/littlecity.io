# Look 11: the missile

Derek (2026-12-28): "improve the missile texture, right now the asset is bad." It is what the pilot sits right behind for a whole flight.

## What it is now

- `src/life/lights/sea/missile/body.ts`: a red nose with an eye and a grin on either side and a brass tip, cream over a waist, two red stripes and its number (07) on the slope of its back the pilot sees, 07 on both sides, panel seams, rivets, chips; a red drum scorched toward a steel bell blued by its heat, the bell's inside aglow; four fins with thickness, a flap on a brass hinge, bolted feet. Same length, same bell, same place for the flame: the flight and the blast are untouched. About 6,500 triangles, one of it at a time.
- `glintMesh`: the sun's glint, kept to the sun's side, so the paint turns under it as it rolls; warmest at dusk. `missileNightMesh`: the same body by night, its tail and fins lit by its own fire, flickering with it.
- `fire.ts`: a white heart going to amber, a crown of orange tongues round the bell; burning harder, a longer heart in white and gold beads.
- `deck.show.ts`: one aboard stands in the submersible's open hatch, its face and number to who stands astern; it climbs in the held breath; its tube empty, or she dives: the hatch is shut.
- The shipyard's and the shop's picture of the submersible (`tools/ships/pictures.main.ts`) shows the same missile standing in her hatch; the touch button's picture is redrawn after it.

## Found on the way

By day everything flown close before the eye was greyed by the veil that lies on sailed but unlit sea, taken from whatever sea it was over (`src/render/shaders/composite.ts`, the Empire's eye view only). What is within 6 columns of the eye and well over the water is free of it now (gone by 10): the missile, the firework and her planes have their full colours.

## Follow-up: the launch's water and the boom's vapour

`missile/water.ts`. The launch throws up three torn sleeves of water, small round drops and flat foam: no lumps. By night they are pale by themselves and warm at the foot, where the fire is. The sleeves sink before the eye goes through them, and a drop near the eye is drawn small. The boom is three thin broken rings of `MIST`, gone in about 0.4 s, dim by night, with a warm wisp on the inner side (a deep orange, because the night's tint turns a pale one mauve).
