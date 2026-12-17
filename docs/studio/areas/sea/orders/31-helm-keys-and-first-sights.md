# Sea 31 Esc leaves, S backs; first sights of every wonder; the windmill's preview; fewer animals      (core)
Branch: `studio/sea/31-keys`   Worktree: `prague/.context/wt-studio-sea31`   From: lights/main (latest)   Port 5394.
Model: Opus 5.5.

## Derek, 2026-12-16 (his words)
1. "I don't know why you made S the exit button. S should not be the exit. Exit should always be Escape. S could be
   reverse on the boat."
2. "Sometimes I'll click Escape and it'll send me all the way back to the frigate at the start."
3. "When you meet any wonder, you should play the cutscene. I don't know if it does this, but it should definitely do this."
4. "Glitch where I click on a windmill and try to place it down but it doesn't preview the windmill itself when I'm
   hovering over the ground."
5. "The animals are all pretty good. I like the quality. They're just a little too frequent, a little too many of them …
   decrease their frequency by one half. Make them a little more rare. There's a little too many, it's kind of lagging the
   game a little."

## What the player gets
1. **Esc leaves the helm** (one press, with Sea 27's glide back up); **S slows and backs** her (as before Sea 26: brake,
   then astern slowly); the keys line says "W sail · S back · A/D steer · click fires · T target · Esc leave". Sea 26's ↓ for
   backing off a pier folds into S. The mouse is freed when she leaves (pointer lock released). Phones keep the button.
2. **Esc never jumps elsewhere**: find why Esc sometimes sends her "back to the frigate at the start" (likely: Esc while
   command had passed, or while a card/map/fly was open, takes the helm of the first ship or resets the view to a stale
   ship's spot; or the builder view's Esc "reset view" fires after the helm's): reproduce, fix at the cause, test.
3. **Every wonder's first sight plays its look-round** (the existing `firstVisit` / `seaWondersSeen` in
   `src/life/lights/sea/start.ts`): check it fires for every wonder on the chart including the Iron City, the Great
   Lighthouse and any wonder added since, on first coming within sight at the helm (not only on arriving), once; and its
   name card. Test that every wonder in the chart has one.
4. **The windmill (and every special piece) previews** its ghost on the ground under the pointer before placing, like a
   House does; find why the windmill's doesn't (Slice 04e made it a Blocks-priced special) and fix for all specials.
5. **Animals half as many**: halve the rate and the count of every sea-life and land animal (Life 01 / Look 03: pods,
   whales, turtles, fish schools, flying fish, gulls at coasts and spots, terns) so they are rarer; say the before/after
   numbers and the frame/memory cost before/after at ×2.

## Every order of this batch
No hard turn cap; high quality bar; commit after each unit, no attribution lines. Read `docs/studio/HOW-TO-WORK.md`,
`STUDIO.md` §3, `FIRST-PRINCIPLES.md` first. Browser only through `tools/turn.sh gpu`, 1440 × 900. Free build unchanged:
`node tools/digest.mjs | grep -v '^empire\.' | shasum` prints `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`;
`tools/free-graph.test.ts` passes. Player lines in nine languages. Visual changes judged by full-size frames beside the
Free game's own (`little-city-quality-bar-visuals`). Targeted tests; typecheck via `tools/turn.sh heavy npm run -s
typecheck`. Other agents beside you in `prague/.context/wt-studio-*`: never touch their worktrees; small edits to shared
files said in the Result. Write the Result at the end of the order: what changed, numbers, scenes, pictures, not done, Asks.
