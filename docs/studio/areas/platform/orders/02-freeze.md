# 02 the freeze                                                                (fix)
Model: Opus   Branch: studio/platform/02-freeze   From: lights/main at ca657242
Worktree: /Users/yaoderek/conductor/workspaces/littlecity/prague/.context/wt-studio-freeze   Port: 5302

## What the player gets
The game no longer stops dead for a second and a half when a trader's deal is taken, or when a block is
placed during a raid.

## Done when
- The frozen frame of 1.6–1.8 s is reproduced in the built game with a script (`ready=trader`: take a deal;
  `ready=raid`: place a block while the raid is on), measured, and its **cause named**: which call, in
  which file, doing what, shown by a profile or by timing marks, not by guessing. The art review that found
  it is `docs/lights/art-3.md` (search "1.6"); an earlier attempt wrote nothing down.
- If the fix is small and outside `src/empire/lights/**` (another agent is splitting those files now), it is
  made, the same script shows the longest frame at each of the two moments under 50 ms, and
  `npm run perf:edit` is within budget. If the fix belongs inside `src/empire/lights/**` or is large, write
  the cause and the exact change under Asks and stop.
- The measuring script is kept as `tools/freeze-check.mjs` so the director can run it after merges.
- Look once for the same cause at other moments (any gold spent, any building appearing, a ship launched)
  and list what you find.

## Yours to touch
Whatever file holds the cause, except `src/empire/lights/**` and `src/empire/lights-api.ts`.
`tools/freeze-check.mjs`.

## Read
`docs/studio/areas/platform.md` (top). `docs/lights/art-3.md` only around "1.6".

## Not in this order
The 86–115 ms first ship leaving a pier. The 160 ms first-click audio start. Any other speed work.

## Result   (the builder fills this in, then stops)

**Done.** The cause is named and fixed outside `src/empire/lights/**`. Each moment's own longest frame is now
16.8 ms (trader) and 33.4 ms (raid).

**The cause.** The frozen frame was `new AudioContext()` in `holdAudio()` (`src/life/sound/context.ts`). It ran
inside the first tap that reached the sound system's `pointerdown` listener (`start` → `gesture` in
`src/life/sound/sound.system.ts`). The music made a second context in the same tap (`src/app/music.ts`, `start`).
The first AudioContext of a page starts the browser's audio service and the sound device inside the
constructor, and the page is held still until that finishes. It is not the deal and not the edit:
- At the trader, the bubble's `pointerdown` stops propagation, so the **"Buy 18 blocks" click is the page's
  first gesture**. At the raid, the first click is the house. On the phone it was the tap that sold the load.
- Profile (CDP sampling at 200 µs, unminified build). The trader click's only long stretch is
  `gesture → start → holdAudio → AudioContext`: 128 ms self of 135 ms, plus 21 ms for the music's own
  `AudioContext`. The review-era build (21670052) gives 210 of 216 ms. The raid's first click on the old
  build: 96 of 100 ms. `towns.deal` called by hook (no gesture) has a longest frame of 16.8 ms, and so does a
  house placed by `__lc.edit`, 33 ms.
- The tail: how long the constructor takes depends on the machine. First context per browser, alone:
  95–240 ms. Three browsers at once: 201–239 ms. Six at once: 237–995 ms (`/tmp/fc-ac/ac.mjs`). Later
  contexts in the same browser take 1–2 ms.
- The review's own `run2.mjs`, run unchanged against the review-era build: once **1,505 ms** at the first
  click (the gun bubble missed and placed a block). Three more runs gave 160, 171 and 255 ms at the same
  click. The review's `run1.mjs` gave 129 ms at the deal. The review's "1.5 s after the click" is the end
  time of the gap (its `__gaps` store when a frame ends), so the frame began at the click itself. The
  1.6–1.8 s frames were this constructor while the shared Mac's sound and graphics were busy with other
  agents' browsers.

**The fix.**
- `src/life/sound/context.ts`: a new `warmAudio()` makes the shared context while the page loads, with no
  holder. `holdAudio()` resumes it if the browser left it suspended.
- `src/life/sound/sound.system.ts`: `create` calls `warmAudio()` when sound is on.
- `src/app/music.ts`: the music uses `holdAudio()`/`releaseAudio()` instead of its own `new AudioContext()`.
- Now one context per page is built at load, 85–110 ms (2–4 ms when the browser's audio is already up).
  None is built at any moment after that.
- New unit test: a context warmed at load is the one the first holder gets, resumed.

**Numbers** (built copy, 1440 × 900, 1×, Metal, vsync; `tools/freeze-check.mjs`; "the moment" = frames that
begin within its first second):

| moment | review | HEAD before (ca657242+) | after (two runs each) |
|---|---|---|---|
| trader, "Buy 18 blocks" clicked | 1,617 ms | 116.7 ms | 16.8, 16.8 ms |
| raid, house placed by a click during the raid | 1,736 ms | 66.6 ms | 33.4, 33.4 ms |
| launch (watched 16 s) | 244 / 607 ms | – | 16.8 ms |

**Run.**
- `tools/turn.sh gpu node tools/freeze-check.mjs trader raid [launch] [--profile] [--seconds n]
  [--hook|--review|--shots]`. It exits 1 if a moment's own frame is 50 ms or more. It also lists every
  AudioContext the page builds.
- Checks: `npx vitest run --project unit src/life/sound/ src/app/music.test.ts` (19 pass), typecheck, eslint
  on the touched files, `npm run perf:edit` (within budget). The digest without `empire.` is unchanged
  (`78d81893…`).
- No picture: nothing on screen changes, and the scenes `ready=trader` and `ready=raid` are the prepared
  scenes for this order.

**Found elsewhere (the same cause looked for).**
- No other code builds an AudioContext. Finds' bell, the raid, cannon, horn, nations and jobs sounds all go
  through `holdAudio`. With the music holding it, the shared context no longer closes and is rebuilt
  mid-play.
- Gold spent and buildings appearing go through the same first-gesture path: covered.
- Another stall, not this cause: **60–100 ms when a ship sets out**. It came 4.5 s after the trader deal and
  10 s after the raid click: `stepShip` (`src/life/lights/ships/fleet.system.ts`) → `planDeparture` →
  `searchFrom`/`graphFrom` (`src/rules/life/ship-routes.ts`), a sea graph built in one frame. This is the
  excluded "86–115 ms first ship leaving a pier".
- About 180–230 ms of stalls happen while a scene opens, before anything is done. Not looked at.

**Traps.**
- `__lc.towns.deal()` and `__lc.edit()` never show the freeze. It needs a real pointer gesture, and it is the
  page's first one.
- The 1.6 s tail only appears when the Mac's sound and graphics are busy. On a quiet machine the same frame
  is 100–250 ms. Read single numbers with that in mind; this script's 50 ms gate is the honest check.
- `perf.mjs` without `--vsync` shows false stalls.
- Headless Chromium allows autoplay, so a context made at load starts out `running`. In a real Chrome it is
  `suspended` until the first tap, and `holdAudio` resumes it. Real Chrome may also print an autoplay
  warning in the console at load.
- The review scripts copied for reproduction live in `/tmp/fc-art` (BASE pointed at 5302). The temporary
  builds are in `/tmp/fc-old` (21670052) and `/tmp/fc-head` (ca657242).

**Asks.**
- Platform/Ships: the 60–100 ms sea graph in `planDeparture` (`src/rules/life/ship-routes.ts`) when a ship
  sets out. Cache the graph per world, or build it across frames. It is outside this order.
- Director: this fix also removes the "160 ms first-click audio start" that was listed as not in this order.
  It is the same call. Close that item, or keep it only to check how a real Chrome behaves.
