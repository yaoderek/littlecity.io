# Fighting 50: the Angler

Derek, 2026-12-28: "The angler would be super fucking funny. Make it genuinely look basically exactly like loot and a free lighthouse, and then the ANGLER COMES and it's genuinely a hard, scary boss fight."

## Result

**The bait** (`angler.rules.ts` BAIT). A small light nobody has claimed, on a rock: the towers' own drawing, lamp, beam and pool of light, on the map and in the Missions as the true ones, gold and crates afloat round it (they are truly hers). Laid only for a frigate, galleon or ironclad in a fleet strong enough, in mist or toward evening, seldom (after the first, 28 to 43 minutes of wild sea between), one at a time with every other lure (`shared/lures.ts`). Never near a real light, a wonder, a whirlpool, the Sirens or whatever a mission leads to. For the sharp-eyed: no gulls, the lamp sways a hair, the rock breathes. After the first it comes as a chest on a sandbar, a bell, a boat in need.

**The turn** (`films/angler`). E, the coin nearest the rock, a bump, or a ball put into it: the light goes out, silence, the dark under the whole fleet, two eyes, the island tilts and lifts, the jetty snaps, then the head. From her view and back; skippable once seen. Then the first bite, which can be sailed out of. The Missions row ends with: "That was not a lighthouse".

**The fight** (ANGLER). The bite from below (ring); the dark, with false lights and its own that sways, her own lamps out too; the suck (a bomb, mine or barrel swallowed makes it gag); the flail; small fry. Weak: lamp, eyes, open mouth. At half health it stays up and charges.

**Won.** Its lamp is torn off and floats: gold by its water, and the Angler's Lamp for a ship's bow (draws what floats, and foes, to her).

Scenes: `angler-bait`, `angler`, `angler-late`, `item-anglers-lamp`, `lineup-anglers-lamp`, `anglers-lamp-fight`. Tool: `tools/angler-play.mjs` (plays a scene: pictures by phase, slow frames, `--profile`).

Shared files changed: `render/gloom.ts` (`douseLamps`), `sea/boat.system.ts` (her lamp heeds it), `sea/met/kit/signs.ts` (`ring`, `band`), `sea/afloat/afloat.rules.ts` (`layAfloat`), `lighthouses/chart.ts` (`claimMark`), `todo.ts` (`ends`), `ui/lights/missions/missions.ts` (the bait shows in any water) and `rewards.ts`, `sea/pay.ts`, `missile.rules.ts`, `mortar.rules.ts`, `wreckage.rules.ts`, `harpooners.rules.ts`, `acts.test.ts`, `towns/stall/goods.ts`, `sea/start.ts`, `wonder-gifts/`, items indexes.
