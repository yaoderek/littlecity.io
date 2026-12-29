# Fighting 50: the Angler

Derek, 2026-12-28: "The angler would be super fucking funny. Make it genuinely look basically exactly like loot and a free lighthouse, and then the ANGLER COMES and it's genuinely a hard, scary boss fight."

## Result

(Fighting 51, after Derek played it: "clicking e to claim should start it, not shooting it … have it rise up and show its full max … the swaying light is confusing … should sink and rise more slowly so it feels more imposing".)

**The bait** (`angler.rules.ts` BAIT). A small light nobody has claimed, on a rock: the towers' own drawing, lamp, beam and pool of light, on the map and in the Missions as the true ones, gold and crates afloat round it (they are truly hers). Laid only for a frigate, galleon or ironclad in a fleet strong enough, in mist or toward evening, seldom (after the first, 28 to 43 minutes of wild sea between), one at a time with every other lure (`shared/lures.ts`). Never near a real light, a wonder, a whirlpool, the Sirens or whatever a mission leads to. The rock is solid to hulls and balls and never moves. Only E ("Claim", offered from 21 columns) starts anything. After the first it comes as a chest on a sandbar, a bell, a boat in need.

**The rising** (`films/angler`). One take. The eye glides from her helm to a low place behind her ship and stays; the lamp gutters out; a second of silence; the rock lifts and tilts, the stalk under it, the head and on until all of it stands over her masts; the roar, its name; the eye glides back. The film moves the rules' own beast (`angler.hold.ts` introStep), so nothing can differ between film and play: it stands there still, looks at her, then sinks. Skippable once seen.

**The fight** (ANGLER, HOLD). Four attacks, each with one sign and one answer:
- the bite: a ring of teeth on the water; sail out of it.
- the dark: every light out but its lamp, coming low over the water with the eyes under it; shoot the lamp and it is dragged up stunned, or get out of its way.
- the suck: a whirlpool runs into its open mouth; sail away, or fire into it (a bomb, mine or barrel swallowed makes it gag).
- the charge (from half its health on, when it no longer hides): down a marked lane; get out of it.

Between them it lies up, open to her guns. It has weight (`heave`: a greatest speed and a push for rising, nose and jaw), the sea heaps up over it and closes after it (`heap.ts`), and its swells lift every ship. Its bite comes twice, one after the other; from half its health on it always attacks twice before it lies up. A blow takes over a third of the hull of the ship she steers, less of the others' (they cannot dodge by her hand). No attack is laid that a ship of her kind could not sail out of (`waysOut`).

**Won.** Its lamp is torn off and floats: gold by its water, and the Angler's Lamp for a ship's bow (draws what floats, and foes, to her).

Scenes: `angler-bait` (E is seconds away), `angler`, `angler-late`, `angler-chest`, `angler-bell`, `angler-boat`, `item-anglers-lamp`, `lineup-anglers-lamp`, `anglers-lamp-fight`. Tool: `tools/angler-play.mjs` (plays a scene: pictures by phase, video, slow frames, LEAPS: the most anything moved in one frame, `--captain` to time a fight).

**Only E starts it.** An act may be `keyed` (`sea/acts/act.ts`): a click on it or on its word is a shot, never the act. The bait's rock is a hull (`hullsAfloat`), so ships slide round it. Its film is `firm` (`films/guard.ts`): only E, Enter, Escape, Space or a finger's tap skips it, never a shot or a steering key.

**Times** (headless game at full speed, a frigate, galleon and frigate with their upgrades, from the end of the film): a captain who steers out of the signs, 0.9 s late, wins in 3:01 and loses no ship. One who never steers out of anything loses the first ship at about 1:45, the second at about 3:35 and the last at 4:00, with the Angler at 3%. One run each on these numbers; runs differ (the runs on nearly the same numbers: 2:48 and 5:09).

Shared files changed: `render/gloom.ts` (`douseLamps`), `sea/boat.system.ts` (her lamp heeds it), `sea/met/kit/signs.ts` (`ring`), `sea/afloat/afloat.rules.ts` (`layAfloat`), `lighthouses/chart.ts` (`claimMark`), `todo.ts` (`ends`), `ui/lights/missions/missions.ts` (the bait shows in any water) and `rewards.ts`, `sea/pay.ts`, `missile.rules.ts`, `mortar.rules.ts`, `wreckage.rules.ts`, `harpooners.rules.ts`, `acts.test.ts`, `towns/stall/goods.ts`, `sea/start.ts`, `wonder-gifts/`, items indexes. With 51: `films/film.ts` (a film may be 16 s), `wonder-fights/swell.ts` (`ringsBy`), `sea/hostile/whirlpool/` (`whirl.draw.ts`, shared with its mouth), `sea/hostile/wild.ts`, `lean.ts`, `tools.rules.ts`, `shop/belt/belt.rules.ts`, `tools/lib/browser.mjs` (`before`).
