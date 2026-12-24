# Sea 40 The ironclad in her own shipyard      (core)
It takes the place of Sea 32 (never begun). Read that order first: its "What the player gets" holds.

## Derek
2026-12-17: "add ironclads in your own shipyard". 2026-12-23: do it.

## What the player gets
Winning the Iron City unlocks the ironclad. A plain step in her yard (the works it needs) and then she can build one: the Iron City's
ironclad in her own colours, steam and sail, the hardest hull and the longest guns, dear in gold and Blocks. It is bought, sailed, steered,
moored, repaired, fitted and sunk exactly as her other ships are, and joins the fleet by pointing at it (E). Building it should feel like the
top of the ladder: the yard shows it on the slip as it is built, and its first sailing is a moment.
Missions lead to it once the Iron City is hers. Today's stand-in (iron plate as the unlock) goes or stays as makes plain sense; say which.
Seen from the higher helm view it must read at once as the biggest thing she owns.

## Yours
The shipyard, the ship kinds and their drawing, the ship's card. Enemy ironclads' strength belongs to Fighting 29.
Scenes `her-ironclad` (at her quay), `ironclad-building` (on the slip) and `ironclad-fleet` (leading her fleet into a fight).

## Rules
Follow `docs/studio/WAVE-2026-12-22.md` (model Opus 5.6; the queue; pictures at full size; nine languages; the Free digest stays
`a3a8703fb59950ff03cc9336e7dadfab8110c48a`; `tools/free-graph.test.ts` passes; old saves load). Before you report, start the
Free game and the Empire through the dev server (`node tools/starts.mjs <a free port>`): no page errors. Five agents work side by side now:
stay in your own files as far as you can, and name in your Result every shared file you changed.
The helm's view is new since 2026-12-23 (`src/empire/jobs/helm.ts`): the eye about 52 degrees up, down to the horizon as the mouse goes up.
Judge everything at sea from that view. W sails, S backs, A/D steer; the mouse only looks and aims. Do not change that.
Speed was hard won: 60 frames a second at 2560x1440. No allocation every frame, far things sleep; measure your scene before and after.

## Result
Branch `yaoderek/ironclad-in-her-yard`. Scenes: `ready=iron-works` (the city just hers, the works to build), `ironclad-building`
(80 s from her launch), `her-ironclad` (at her quay), `ironclad-fleet` (at her helm against the Grey Court's patrol).

**The way to her.** Lighting the Iron Light says "New ship: the ironclad", and the Missions carry it at the helm. At home they ask
for an iron works: a House two by two and three storeys on the pale squares beside the yard, 12 Blocks, the yard's sixth level.
It gets two striped stacks that smoke, a forge, plates and a crane. Then the Missions ask for the ironclad. Until the city is hers the yard is "of 5"
and nothing shows of any of this.

**The ship.** 12,000 gold and 150 Blocks, two minutes on the slip.

| | Galleon | Ironclad |
|---|---|---|
| Hull drawn | 6.0 x 1.5 columns | 11.2 x 2.8 |
| Guns | 12 | 16, reaching 5 columns further than any other ship of hers |
| Equipment slots | as before | 5 |

30 hits before upgrades (49 with all three), top speed 2.2 (faster than the galleon), slowest of all to turn. Her blue and cream over bare iron, red bands on
two smoking funnels, sails, and a pale iron deck: from the helm's high eye only decks show, and no wooden ship has that one.

**The build and the launch.** Iron frames, red oxide plates, paint, masts and funnels; then down the ways dressed in flags, low
spray down both sides, a second wave, and eight guns' salute. She stops short of any ship lying off the yard.

**The plate: it stays.** Iron plate is still the city's prize for the ships she has (+1 Hull, +1 Guns each). It is no longer the unlock;
the ironclad is.

**Found on the way, fixed.** Bow on to a beach in a small cove with W and a turn held, she could stay pinned: she now backs her
engines and comes round, within 20 s from every heading (`steam-off.test.ts`). New from the slip with a galleon at anchor off the yard she never
got away: she now finds a way clear of it (`way-off.ts`). Both are for her length only; other ships sail as they did.

**Numbers.** Built game, 2560 x 1440, 8 s each, median / 95th percentile frame:

| Scene | ms |
|---|---|
| `grey-patrol` (the same fight led by a frigate: the "before") | 16.7 / 33.3 |
| `ironclad-fleet` | 16.7 / 33.3 |
| `her-ironclad` | 16.7 / 16.7 |
| `ironclad-building` | 16.7 / 16.8 |

Measured before the two fixes above, which run only while she is held.

**Checks.** Typecheck and lint clean. Tests of the files changed pass, with the nine languages' lines, tap-words, `free-graph` and the old saves.
Free digest unchanged (`a3a8703f...`). `starts.mjs`: Free and the three Empire starts, no page errors. New tests: `iron-works`, `ironclad` (the
scenes), `steam-off`, `way-off`. Two limits in `ships.test.ts` and one list in `long-gun.test.ts` were widened for one more kind of ship.
Pictures: `.context/ironclad/` in this workspace.

**Shared files changed.** Empire rules: `empire/lights-api.ts`, `lights/shared/{context,look}.ts`, `lights/fighting/tuning.ts` (her
guns and reach). Voyage: `empire/voyage/sailing.ts`. Fighting: the rules of `duel` (and `duel.show.ts`, the size of her wreck), `fleet`, `kraken` (and `fair.ts`), `serpent`,
`wreckage`, `guns/{define,bow-chaser,long-gun,swivel}`, and `iron-city.{show,lines}.ts` (her row in their lists, her reach; no enemy's
strength). Look: `look/lineup`. Free's: `vocab/ships.vocab.ts`, `rules/life/berths.fact.ts`, `life/ships/visit.ts`,
`parts/actors/ships/{rig,build-stages}.ts`. Guide: `ui/lights/guide/{half-hour,index,steps,todo,yard-plan}.ts`. `jobs/helm.ts` is untouched.

**Not done.** Nobody has played the whole way from the city to the launch in one sitting: each step was opened from its scene.
Her sinking and her repair use the same rules as every ship's and were not looked at on screen. Her price and
her strength are first numbers, for Derek to judge. She carries the ironclad's battery, not Sea 32's turrets.
