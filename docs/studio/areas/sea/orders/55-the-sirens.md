# Sea 55: the Sirens (2026-12-28)
Derek: "OMG add the Sirens too, on the rocks, and it draws in your fleet, and they have sonic attacks and a moveset."
Drawings, calm faces, fog, lit wings and song approved by the director. Built whole.

## Where
A ring of black rocks with wrecks on it, three Sirens on the three highest, on the first of nine places (`SPOTS`) of which she has seen no column. No land is changed (landing stays 15). A save that has seen all nine meets them: the rocks rise out of a fog on open water. Never with the Angler (`src/empire/lights/shared/lures.ts`). They sing only to a frigate or better in a fleet of strength 5; to others the rocks are quiet. Beaten, quiet for an hour of play.

## The call
Heard from 118 columns; at 94 she is told "turn back, or come". From 64 her fleet falls to dreaming a ship at a time and leaves the line for the rocks, deaf to orders. A shot of hers near it or her hull alongside wakes it. Then her own helm is drawn; she can hold it. (There is no ship's bell key at the helm: the bell rings when a ship wakes.)

## The helm's eye
Beside them it stands up to 17 degrees lower and looks as much higher (`SIRENS.tall`, `HelmTarget.tall`): all of it within 66 columns, none past 108, eased. Only its rest moves: the mouse's tilt reaches as far up and down as ever, the wheel as it was.

## The fight
From 37 columns, or her first ball. Every act is begun with a Siren rearing, wings wide, her colour lit; only an act her ship can get out of from where she is is begun (`waysClear`). Rings are staves of the song bending the water, a post and lamp at each side of a gap.

| Voice | Acts |
|---|---|
| Low (violet) | tide: three slow rings, the gap moves round; lullaby: one ship falls asleep |
| Middle (rose) | shriek: a cone; sails loose and guns still for 5 s; ring |
| High (sea green) | stones: the rocks crack, their shadows grow on the water; ring |
| Two together | duet: two rings from two rocks that cross |
| The last, alone | all but duet and lullaby, faster |

A ball as she draws breath counts twice; enough of them choke the song off. As each falls her voice leaves the music (`src/life/lights/sound/song.ts`: the parts are locked together to the sample). Her ships fight her from outside the rocks and sail round them to one on the far side (`round` in `FoeClaim`, `stationRound` in the fleet). Won: the fog lifts, the wrecks' gold is hers, her ships wake.

## The prize: the Sirens' Shell
A conch on her bow, a folded wing along each side, pearl and rose. G: one enemy ship within 38 columns, the one she points at or the nearest, leaves its line and comes dreaming to her for 11 s, firing wide; rests 24 s. Her hull 0.85. A trader pays 6,000.

## Numbers (a bot at the helm, not a playtest)
One frigate that dodges wins in 169 to 220 s, a fleet of three in 208 to 218 s; ships that do not dodge last 133 to 161 s at a first meeting (147 on the mean). Till she has beaten them once a blow takes a third of what it does later (`SIRENS.gently`), but not the last one's.

## Scenes
`sirens-call`, `sirens`, `sirens-last`, `sirens-look` (the drawing); `item-sirens-shell`, `sirens-shell-fight`, `lineup-sirens-shell`.
