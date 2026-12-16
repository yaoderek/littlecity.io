# Slice 04d The start tuned: Almanac in the column, cheaper pieces, the axe, the seasons, farms      (core)
Branch: `studio/slice/04d-start-tuned`   Worktree: `prague/.context/wt-studio-slice04d`   From: lights/main (`54e1a8aa` or later)   Port 5391.

## Derek, 2026-12-16, after playing the start (his words; pictures in `.context/slice-04d/derek-*.png`)
1. "Have the Almanac either above or below the Missions, it's annoying where it is right now." (`derek-almanac-placement.png`:
   the sheet floats left of the Missions, over the town.)
2. "Stalls should only cost 1 block. It's ridiculous they cost 2."
3. "For cutting down trees: instead of hover to click, [put an Axe] in Tools, like [the other tools] act, and when you click
   on a tree with an axe, it will just do the cutting down thing. Much more intuitive; update the tutorial to reflect this."
4. "Option for Gun shouldn't show until the shipyard has been built." (`derek-gun-label-early.png`: the "Gun · 250 gold"
   tag by her pier.)
5. "Reduce dock cost so that you can build the starter dock for free or near-free: the first two [Docks] are free, the
   last needs to wait like 1 second [of income]. That way you can also get to the shipyard faster; right now it's too
   expensive."
6. "After building the dock, the next piece of advice should be: Set sail and get exploring!"
7. "Somewhere on one of the bars: Autumn, Year 1 or Winter, Year 1, to keep track of the seasons. A nice environmental
   detail I really want." (The Empire already has seasons/time of day somewhere: find what drives the look and show it.)
8. "Add the windmill and farm mechanics. Make the field pretty cheap: your default size is a batch of four [squares] for
   the field and it only costs one Block to place, so you can place more farms and fields. Otherwise blocks are unequal,
   because a house is a block too." So the second way for the stall (Slice 04 left it out: no bakery piece): wheat field
   (four squares a Block) → windmill → bread for the stall, as plain and guided as the orchard.

## What the player gets
1. The Almanac's sheet lives in the right-hand column, directly above or below the Missions card (your call which reads
   better), same width as the column or a little wider, never over the town's middle; the Missions stay readable.
2. The Stall costs 1 Block (keep the first-half-hour Blocks in balance: say the new numbers).
3. **The Axe** in the Tools drawer, a tool like the others: with it in hand the cursor is an axe over a tree she may fell,
   a click fells it (the existing felling, watched, Blocks in). The hover-to-fell icon goes. "Fell a tree" mission and
   its hint teach the Axe ("Pick the Axe in Tools, then click a tree"), the hand pointing at Tools then the Axe.
4. The Gun's tag and offer appear only once a shipyard stands.
5. Docks: the first two of hers free, then the price low enough that the third is about one second of her income at that
   point; the yard's dock pieces cheap enough that the shipyard is reached sooner (tune with Sea 24, who is making the
   first shipyard small: price per Dock is yours).
6. After her dock: the mission and hint "Set sail and get exploring!" (take the helm; done when she has sailed out some
   way or found something), then the shipyard mission.
7. "Autumn, Year 1" (the season and the year the game is in) in small type by the gold count or the Missions title, in
   the bars' manner, nine languages.
8. Farms: the Field places four squares for one Block by default (the brush's size 4 as its default in Empire); a windmill
   and a bakery chain that turns wheat into bread the stall sells, guided like the orchard ("Your stall wants bread: a
   field, a windmill, a bakery" or the orchard). Use the Empire's existing goods/chains (`src/empire/lights/home/`).

## Yours to touch
`src/ui/lights/guide/*`, `src/ui/lights/almanac.ts` and css, `src/ui/lights/index.ts`, the tray/tools (`src/ui/lights/tray.ts`,
the Tools drawer), `src/empire/lights/home/*` (prices, goods, offers), `src/empire/lights/sea/tuning.ts` (dock gold only).
Not the shipyard's form or card (Sea 24), not ships or the sea (Sea 25, Look 01).

## Every order of this batch
Model: Opus 5.5. About 150 turns, stop at 180. Read `docs/studio/HOW-TO-WORK.md` and `STUDIO.md` §3 first. Browser only
through `tools/turn.sh gpu` (two at a time across agents: wait your turn), one short run at 1440 × 900. Free build
unchanged: `node tools/digest.mjs | grep -v '^empire\.' | shasum` prints `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`,
and `tools/free-graph.test.ts` passes (no Empire code in the Free game). Every player line through `t()` / `*.lines.ts`
in nine languages, same change. Empire old saves need not be kept (must open without throwing). Targeted tests only;
typecheck via `tools/turn.sh heavy npm run -s typecheck`. Prepared `ready=` scenes for what you change, pictures from the
built game in `.context/<order>/`, opened before saying a thing is in. Commit after each unit, no attribution lines.
Four other agents run beside you (Slice 04d, Sea 24, Sea 25, Look 01, Platform 19, each in `prague/.context/wt-studio-*`);
never touch their worktrees. If you must edit a file the order gives another, keep it small and say so in the Result.
Write the Result at the end of the order: what changed, scenes, pictures, what is not done, tests, Asks.
