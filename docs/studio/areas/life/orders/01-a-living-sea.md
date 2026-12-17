# Life 01 A living sea: life by biome, fishing spots      (core)
Branch: `studio/life/01-living-sea`   Worktree: `prague/.context/wt-studio-life01`   From: lights/main (latest)   Port 5400.

## Derek (2026-12-16, his words)
"Infuse life really into the world. Right now you have biomes, but there's not much biome-specific stuff that really
happens. Maybe if you have a shallow water reef, in the shallower waters there are dolphins that swim alongside your ship.
They jump out of the water; it's just kind of nice." And: "fishing … you go fishing at the various fishing spots to get
gold" (the nets are bought: that is Sea 29's shop; this order makes the spots and the fishing).

## What the player gets
1. **Life by biome and depth** (World 10's waters: cold / mild / warm, deep / shelf / shoal), seen from the helm, each kind
   simple and charming in the game's ink-and-flat-colour manner, animated, cheap (instanced, only near her):
   - warm shallows and reefs: dolphins that come to ride her bow wave and leap alongside, turtles, bright fish flashing
     under the surface;
   - deep water: a whale's back and spout far off, now and then a breach; flying fish;
   - cold north: seals on rocks, puffins, ice floes near the snowy ranges;
   - every coast: seabirds by biome (gulls, terns diving), crabs on beaches;
   - land by biome: deer or goats on high ground, sheep on green islands (the Free game's critters where they exist).
2. **Fishing spots**: marked shoals of jumping fish and circling birds (more on shelves and reefs), each biome its own
   catch. With a net fitted (Sea 29's shop: until it lands, a placeholder `hasNet(ship)` that the shop will answer), she
   sails slowly through a spot and the catch comes up as gold (a visible net haul and the coin), the spot thins and
   returns later. Without a net: a line "You need a fishing net: buy one at the shipyard's shop".
3. A Mission the first time she sees dolphins (a delight, no task) and the first fishing spot ("Fish here: sail slowly
   through the shoal").

## Scenes
`ready=dolphins`, `ready=fishing-spot`, `ready=cold-north`, `ready=deep-whale`. A frame sequence of dolphins riding her bow.

## Every order of this batch
Model: Opus 5.5. No hard turn cap; the highest quality bar; commit after each unit, no attribution lines. Read
`docs/studio/HOW-TO-WORK.md`, `STUDIO.md` §3 and `FIRST-PRINCIPLES.md` first. Browser only through `tools/turn.sh gpu`, at
1440 × 900 (the Mac is shared by up to six agents: keep browser runs short). Free build unchanged:
`node tools/digest.mjs | grep -v '^empire\.' | shasum` prints `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`;
`tools/free-graph.test.ts` passes. Every player line through `t()` / `*.lines.ts` in nine languages, same change. The early
game's progression carries through (a Mission and its tuckable hint, the tutorial hand on what to click, an unlock moment,
gold and Blocks). Empire old saves need not be kept (must open without throwing). Memory at ×2 and frames no worse
(`tools/page-memory.mjs`, `tools/empire-speed.mjs`): everything far away sleeps and streams. Targeted tests; typecheck via
`tools/turn.sh heavy npm run -s typecheck`. Prepared `ready=` scenes; pictures and short frame sequences from the built
game in `.context/<order>/`, opened before saying a thing is in. Other agents work beside you in
`prague/.context/wt-studio-*`: never touch their worktrees; keep edits to shared files small and say them in the Result.
Write the Result at the end of the order: what changed, tuning as played, scenes, pictures, what is not done, tests, Asks.

## Result (2026-12-16, branch `studio/life/01-living-sea`)

### What lives where (all drawn near her only, from the seed and World 10's waters; nothing saved but her firsts)
`src/life/lights/sea/life/`: `waters.ts` reads the chart at a column (land, depth from the shelf: deep < 0.3 ≤ shelf <
0.84 ≤ shoal; warmth from `waterWarmth`: cold < -0.35 < mild < 0.35 < warm). `residents.ts` cuts the world into cells,
each by the seed alone holding one of a kind or none where it suits (worked out once while she is near, forgotten far
behind). `settled.ts` draws the nearest few of each kind from a small pool; `sealife.show.ts` the pod, the whale and the
flying fish; `sealife.meshes.ts` every creature (small, round, flat-coloured, inked, as the gulls and sheep are).
- **Warm and mild shelves and shoals, under way:** a pod of 3-5 dolphins comes in under the water from her side (soft
  shapes below the surface), takes station at and beside her bow (clear of her side however broad the ship), and rides
  it: fins cutting the water, each leaping in its own rhythm (every fourth leap high, with a roll), a ring on the water
  as each leaves and comes down. 30-50 s, then they peel off astern; becalmed 6 s or out of their water, they go. Next
  pod 50-100 s of good water later (×0.6 in warm). The first pod ever: "Dolphins! They have come to ride her bow wave"
  and a Missions row "Dolphins ride her bow" (hint: "Nothing to do: keep sailing and watch them leap") while they stay.
- **Warm shoals:** turtles paddling slow circles, up 9 s and under 5 (a shadow); schools of bright reef fish (orange,
  yellow, turquoise) under the surface, weaving and darting.
- **The deep:** a whale 8-13 columns off her bow every 45-90 s of deep water, swimming across her sight (always the
  way that takes it away from her): a blow, its long back rolling over with a second blow, then its flukes raised
  broadside to her as it sounds. One in three (never the first) breaches instead: up nearly upright, over onto its
  side, flukes and all, down in a great ring. The first whale: "A whale, blowing off her side".
- **Mild and warm water, under way:** flying fish, 4-6 bursting from ahead of her bow every 14-32 s, gliding off low.
- **The cold north (warmth < -0.3; floes < -0.55):** ice floes turning and bobbing, pushed aside by her hull; seals on
  low rocks by the water, heads up, now and then looking round; puffins in threes on the cliffs, and a pair flying fast
  and low over the water.
- **Every coast:** gulls wheeling by the shore. **Mild and warm water:** terns circling, hovering, then diving in.
  **Warm and mild beaches:** crabs sidling. **High ground (level 5+):** goats, turning now and then. **Green islands in
  mild and warm water:** the Free game's own sheep (spawned as its actor), grazing.

### Fishing (`src/life/lights/sea/fishing/`)
- **Spots** (`spots.ts`): one in a 30-column cell where open water (3 all round) suits, on shelves and shoals (and one
  column in sixteen in the deep), never within 32 of the chart's edge. Drawn within 48 columns, at most 4: the finds'
  own shoal wash and fish shadows, the water seething with foam curls (on the sea's own ink, no pen line), fish leaping
  in their water's colours, three gulls wheeling. Catch by water: cod (cold) 30 gold, mackerel (mild) 25, snapper (warm
  shoal) 35, tuna (warm) 40 (`fishing.rules.ts` FISHING).
- **Fishing:** she sails into a spot (radius 2.4) at 1.45 columns a second or less with a net: her net's cork floats lie
  beside her and fill for 2.6 s, then the net comes up full of fish, swings aboard, the gold coin rises (`payGold`,
  'salvage') and the sea pill says "Mackerel: +25 gold". The spot is thin (faint, no leaps, its gulls climb away) for 240
  s of play, then back. Too fast: "Too fast for the net: ease off and sail slowly through". No net: "You need a fishing
  net: buy one at the shipyard's shop".
- **`hasNet(ship)`** (`fishing/net.ts`): answers yes until Sea 29's shop calls `answerHasNet(fn)` (fn gets her ship id,
  or null for the first boat); `answerHasNet(null)` gives it back.
- **Mission:** the first spot she sees within 32 columns gives the Missions row "Fish here: sail slowly through the
  shoal" on it (hint "Let go of W as you cross it: the net comes up full, and pays gold") until her first catch.
- All lines in nine languages: `sealife.lines.ts`, `fishing.lines.ts`.

### Scenes (`?empire=new&ready=…`; each tested as the shell opens it)
`dolphins` (the warm Banks, a pod comes at once; hold W and they ride her bow), `cold-north` (the Crag Sound: floes,
seals, puffins, gulls), `deep-whale` (deep water off home: a whale at once), `whale-breach` (the same, breaching),
`fishing-spot` (just short of the shoal nearest home, bow on it).

### Pictures (built game, `vite build`, preview on 5400, 1440 × 900 1x, seed 7; in `.context/life-01/`, all opened)
- Dolphins riding her bow, a frame sequence: `bow2-00.png` … `bow2-11.png` (contact sheet `sheet-9.png`; close crop
  `crop-bow2-10.png`); earlier `dolphins-a.png`, `bow-*.png`.
- Fishing: `haul-00.png` … `haul-09.png` (sheet `sheet-8.png`: floats out, net up, coin, "Mackerel: +25 gold"),
  `haul2-*.png` (the boil un-inked), `fishing-spot.png`.
- Whale: `whale3-*.png`, `whale4-*.png` (back side on, blow, broad flukes); breach `breach3-*.png` (sheet `sheet-13.png`).
- Cold north: `cold-north-b.png`, crops `sheet-4.png` (seals, puffins, floes). Flying fish: `flyers-*.png`.
Honest reading: the dolphins at her bow and the whale (blow, back, flukes, breach) are the charm of it and read well;
fishing reads (boil, leaping fish, gulls, floats, the haul). Seals, puffins, crabs, goats and turtles are true to scale and
so small at the helm's usual zoom: they read close in, as specks from mid-water. Reef fish (a wash under the surface) are
faint on the brightest shoals. Flying fish are small pale darts, easily missed.

### Numbers
- Free digest `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` unchanged; `tools/free-graph.test.ts` passes.
- `empire-speed` (built, `--quality 0`, 8 s), base `88be1122` / mine: warm-banks median 16.7 / 16.7, steady p95 16.8 /
  16.8, js life 1.7 / 1.9 ms, draw 1.6 / 1.6 ms; highlands median 16.7 / 16.7, steady p95 33.4 / 33.3, js life 2.6 / 2.5,
  draw 7.3 / 6.9 ms.
- `page-memory` ×2, warm-banks, 40 s: live heap after a collection 165 / 166 MB; graphics 337 / 337 MB.
- Cost: one small mesh per kind; pools of at most 5 dolphins, 1 whale, 6 flying fish, and per kind 2-10 settled near
  her; spots 4 × (wash, 2 boil, 4 shadows, 3 leapers, 6 gull frames). Residents are looked up twice a second.

### Not done
- Swimming seals (heads bobbing in the water) and deer (goats only); the land animals do not walk.
- Life is not drawn from the town's view away from her (it centres on her boat wherever the camera is).
- The old near-home "shoal" finds with their E-net (`sea/acts/net.*`, 25 gold once a town day) still stand beside the
  new spots: two ways to fish. See Asks.

### Tests run (pass)
`src/life/lights/sea/life/sealife.test.ts` (rules, waters, scenes dolphins / cold-north / deep-whale / whale-breach),
`src/life/lights/sea/fishing/fishing.test.ts` (haul, thin and back, save, hasNet, the scene), `src/app/ready/scene.test.ts`,
`src/i18n/content.test.ts`, `src/empire/lights/shared/content.test.ts`, `tools/free-graph.test.ts`; typecheck; eslint on
both folders. Nothing the world is made from was touched.

### Traps
- The waters read World 10's `waterWarmth` from `src/render/worldmap.ts` (life may import render); the rules never do.
- Near home the shelf is narrow (most of it is "deep"): dolphins there keep to the shoals by the shores; whales are common.
- A dolphin follows its station a moment behind (`FOLLOW`); its station is led by her speed or under sail they trail aft.
- A whale's back mesh reads only side on: it swims across her sight; flukes are turned broadside to her.
- Marks lying on the water must carry the sea's ink id (`seaInk()`) and lie flush, or from afar they ink as dark specks.

### Asks
1. **Sea 29:** call `answerHasNet((ship) => …)` from `src/life/lights/sea/fishing/net.ts` once the shop's net is fitted
   per ship (null = the first boat); the "Buy a fishing net" Mission can follow the first spot (`fishing` bag `seen`).
2. **Director/Sea:** fold the old shoal finds' E-net (`src/life/lights/sea/acts/net.act.ts`, the 'shoal' finds of
   `src/world/big/finds.ts`) into the new spots, or retire it: two fishing mechanics is one too many.
3. **Look:** a fish icon for the logbook (`src/ui/icons.ts`, shared with Free build so not mine): the rows use 'heart'
   (dolphins) and 'town-harbour' (fishing) now.
