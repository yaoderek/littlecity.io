# World 30: the towns defend themselves

Asked (Derek, 2026-12-29): every town but Haverstock with at least two cannons and a ship of its own; many small defences, never one big one; they only defend; the town falls when all of them are down.

## What stands where

`src/life/lights/towns/mood/garrison.ts` has all of it: how many, how strong, where.

| Town | Cannons | Ships |
|---|---|---|
| The first (Haverstock) | 1, as before | none |
| The other two near home | 2 | cog |
| Goldacre | 3 | brig, cog |
| Kalliste | 3 | brig, 2 cogs |
| Marmora | 4 | brig, 2 cogs, to the west of its arena's waters |
| Drumhill | 4 | brig, cog |
| Saint Maren | 3 | brig, 3 cogs |
| Longwatch | 5 | brig, 2 cogs |

Hits each takes, in home, middle and far water: a cannon 3, 6, 8; a cog 6, 12, 16; a brig 14, 28, 38. From the middle's water out their crews are practised (`drilled`): they lead a steady turn, and fire one after another, 1.8 seconds apart.

At peace they are the town's own: no enemy, sails furled, at anchor. Her first hit on any of them turns all of them on her, for as long as she goes on. A guard lost comes back after 20 minutes of play with her at least 110 columns away, out of sight. A town that is hers keeps them, in her blue; they stand there and do not fight raids, which come only to her home.

Taking a town by force pays 60 gold for each guard and each stage of its water besides the town itself.
