# Sea 51: a sea that bites

Derek, 2026-12-27, from his playtest: the random events at sea (rough water, storms, whirlpools, falling rocks and their kin) are "for sure a bit too weak".

Make them felt: a storm shoves her off course and hurts a careless captain, a whirlpool truly pulls, big seas throw the ship about. Always seen or told in time, always escapable by a player who reacts, gentle near home, never the reason a new player loses a first boat. No storms on the mini-map. Weapons and enemies are Fighting's: untouched.

## Result (2026-12-27, branch `yaoderek/platform-37-bugs`)
| | Before | Now |
|---|---|---|
| Rough water | 72% of her pace, bow wanders 9°/s, a small roll | the same pace, 15°/s, rolls and pitches about half as much again; a great wave every 20 to 30 s |
| Great waves | none | a wall of water down the wind, seen and told about 5 s ahead. Bow or stern to it: nothing. Side on: carried 3 columns, bow swung about 25°, and in a storm 12% of her hull |
| Storm | no wind; a bolt took 1 hit | shoves her down the wind, 0.45 to 1.25 columns/s; a bolt takes 15% of her hull (still once a storm at most for the ship she steers); a wave every 13 to 18 s |
| Whirlpool, halfway in | round 1.5, in 1.1 columns/s | round 2.7, in 1.5 columns/s; told five columns before the rim |
| Squall | sideways 0.4 columns/s; never drawn or told | up to 1.1 (0.7 for the bigger ships), a third near home; dark water, rain and a line |
| Falling rocks (only in the long race) | slowed 1 s, wave push 13 | slowed 1.8 s, push 17, for the captains too |

- **A way out, always** (tests): every ship gets out of a storm even straight up its wind, and out of every whirlpool if she turns away once told, whichever way she turns.
- **The first boat** is never lost to weather: its last hit is spared, and a whirlpool throws it out again.
- **Gentle:** no wind and no great wave within 160 columns of home, all of it from 260 on. A storm keel, a paddle steamer, the Upside-Down City's light and a star kite spare her as before.
- Nothing new is saved. Nothing on the mini-map. Guns, aim and foes untouched.
- **Tune:** `BLOW`, `SEAS`, `STORM`, `GENTLE` in `hostile/rough-sea/rough-sea.rules.ts`; `POOL`, `THROWN` in `hostile/whirlpool/whirlpool.rules.ts`; `SQUALL`. **Scenes:** `storm`, `rough-sea`, `whirlpool`, `squall`.
