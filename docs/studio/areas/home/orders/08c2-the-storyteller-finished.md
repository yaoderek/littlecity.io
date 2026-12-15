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
