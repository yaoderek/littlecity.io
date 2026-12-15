# 08c2 The storyteller finished: the ribbon in the almanac, seen, his scene test on      (card)
Model: Opus   Branch: studio/home/08c-the-storyteller (continue it)   Worktree: wt-studio-story08c
Starts: now. Browser: yes, port 5351. About 60 turns: stop at 75.

## Why
08c ran out of turns (read its Result and Asks): he comes, sits and pencils a plot, but the almanac shows no
ribbon, nothing was seen, and his scene test is skipped. First `git merge lights/main` into the branch.

## Done when
1. The ribbon: a told building has a ribbon on the almanac's left page (`src/ui/lights/almanac.ts`, `.css`), small
   as the page's own marks (match the existing UI's sizes). His tag names the building: pass its name key from the
   ui side (the shell may hand `life` a function that names it) rather than importing `src/ui` into `src/life`.
2. His scene test on: the scene picks a dusk with no other visitor in town (or he is saved as in town), and he is
   at the fire within its frames.
3. Seen in the built game at 1440 × 900: `08-lantern-coming.png`, `08-telling.png`, `08-ribbon.png` in
   `.context/home-08c/`, every one opened and judged; every-scene by seed for `storyteller`; typecheck, eslint on
   your files, his tests and the almanac's, the Free line `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` unchanged.

## Result   (the builder fills this in, then stops)

**Done.** All three points are done, in d07b3f9a and this commit.

The ribbon works. When the storyteller tells of a building, his tag now names it ("He tells of a building not yet found: the Inn"), and the almanac puts that building first under "To try next" with a small red ribbon (12 by 17 px, in the palette's reds) on its card. Once the building is found, the ribbon goes, because found buildings sit on the found page. The name comes in through `nameToldWith(discoveryName)`, called from `src/ui/lights/almanac.ts`, so `src/life` does not import `src/ui`. A tap now picks the first suggestion he has not told of yet. The new line `storyteller.toldOf` is in all nine languages.

The scene test is on. The rules now save whether he is in town (`in` in his bag, given to the visits deck as `here`), so a reload during a telling keeps him at the fire. Old saves, which have no `in`, read as "not in town". If another visitor holds the deck when a game loads, he is counted as gone and comes again later. The scene sees off whoever holds the deck (in the ready world that is the lying tide piece) and then brings him. He is at the fire within four frames.

**Not done.** Nothing in the order is left.

**Pictures.** These are in `.context/home-08c/`, taken in the built game at 1440×900, scale 1, and all opened and checked:
- `08-lantern-coming.png`: he walks in along the shore at dusk, with the tag "A storyteller comes along the shore".
- `08-sitting.png`: he sits at the fire, with the tag "The storyteller has a tale to tell".
- `08-telling.png`: after a tap, the tag names the Inn and the Inn's ghost plan shows on the grass.
- `08-ribbon.png`: the almanac is open, and the Inn leads "To try next" with the ribbon at its top right corner. The ribbon is small, overlaps nothing and reads at 1x.

**Tests run.** All went through `tools/turn.sh heavy`:
- The storyteller folder, the visits folder, `src/empire/lights/home`, and both almanac tests: 175 passed.
- The typecheck and eslint on my files, both clean.
- Every-scene for storyteller on seeds 7, 1, 23 and 12, all passing. I ran these from a temporary filtered copy of the every-scene test and then deleted it.
- The Free line is still `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.

**Traps.**
- In unit tests the lines are not loaded, so `t()` returns the key. The told-line test therefore checks the keys, plus `{name}` in each language's text.
- In the ready world, the tide piece holds the visits deck. A plain `bring('storyteller')` fails quietly there, which is why his scene test was skipped before.

**Asks.**
- The call `nameToldWith(discoveryName)` lives inside `createAlmanac`, because cards may not edit `src/app/lights.ts`. It would sit better where the shell wires the ui, so the name function is set once even if the almanac is never built. Whoever owns `src/app/lights.ts` can move this one line.

## After the merge (director, 2026-12-14)

Merged as `639e55d7`. Typecheck and lint clean, the visits, almanac and Empire home tests 175 passed, the Free line unchanged. The pictures were opened and are right: he sits at the fire at dusk, his tag names the Inn and its plan is pencilled on the grass, and the almanac's small red ribbon marks the Inn first under "To try next". The Ask (move `nameToldWith` into `src/app/lights.ts`) is a small card for whoever next touches the shell.
