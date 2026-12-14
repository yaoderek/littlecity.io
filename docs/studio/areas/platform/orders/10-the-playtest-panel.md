# 10 the playtest panel            (core, no browser: the director looks after the merge)
Model: Opus   Branch: studio/platform/10-the-playtest-panel   From: lights/main at 917313f1 or later
Starts: now. Browser: no. About 90 turns: stop at 105 whatever is left, with the Result written.

## Why (Derek, 2026-12-13)
"When you spin up the game for me to play, make it on debug mode so that I have infinite gold, infinite
blocks, whatever. And then I can tweak various settings and controllables in the game."

## What the player gets (the player here is Derek, playtesting)
Any Empire address with `&debug=1` (a prepared scene too: `?empire=new&ready=goods&debug=1`) opens the game
as it is, plus a small panel. With it he never waits for gold or Blocks and can push the game wherever he
wants to look. Without `debug=1` nothing changes at all.

## Done when
1. **The switch.** `debug=1` on an Empire address turns the mode on; nothing else does (not Free build, not
   an address without it). Read once at start, in one place, and passed to what needs it. Tests.
2. **Never short.** In the mode, gold and Blocks never run out: every price is still shown and paid (so the
   coin, the count and the unlocks still play), then both are topped back up at once (gold to at least
   100,000, Blocks to at least 500). Anything gated on having gold or Blocks is open. Done through the rules'
   own API (add the smallest hook to `src/empire/lights-api.ts` if one is needed; say what), not by forging
   numbers in the view. Tests.
3. **His real town is safe.** A debug session never writes his real save. It keeps its own save under its
   own key (say which), so a reload with `debug=1` comes back to the debug town and a reload without it
   comes back to his real one, untouched. Test that a debug session leaves the real save byte for byte.
4. **The panel.** A small card, closed to a single small button in a corner that nothing else uses (find a
   free one at 1440 × 900 and 1024 × 700; match the existing buttons' size and look; nothing bigger), opened
   and closed also with the backquote key. In it, each a plain control:
   - never short (on by default in the mode), +1,000 gold, +50 Blocks;
   - game speed: 1×, 2×, 4×, 10× (the rules' clock and what is drawn from it; say what does not follow);
   - the time of day: dawn, day, dusk, night, now;
   - every building and combination found now (the almanac full), and the Flag plantable;
   - raiders: on, off, one now; the storm skipped;
   - the camera: look speed and the cursor look's dead zone at the helm, if those are numbers in the code
     (say where they live); the zoom limits;
   - fps and the gold a second shown live;
   - the prepared scenes listed by name, each a link that reopens with `debug=1` kept.
   A control that cannot be done without touching another area's rules is left out and listed in the Result
   with where it would go.
5. **Words.** The panel is a developer's tool Derek alone sees: its labels are plain English and need not
   go through `t()` (the director's decision; say so in a comment at the top of the panel's file). Nothing
   a player sees without `debug=1` changes.
6. Old saves load. Targeted tests (the files you touch), typecheck and eslint on your files, the Free build
   line unchanged: `node tools/digest.mjs | grep -v '^empire\.' | shasum` prints
   `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.

Lines 1 to 4 are the order.

## Yours to touch
New files: `src/ui/lights/debug*.ts` and its css, `src/app/debug*.ts`. The smallest hooks in
`src/app/lights-ready.ts`, `src/app/main.ts` (Empire's branch only), `src/empire/lights-api.ts` and
`src/empire/empire.ts` (or where gold and Blocks are kept), the save's key. Not `src/ui/lights/{index,count,
wanted,cards}.ts` or `src/ui/lights/guide/**` (Home 09 is in them now): mount the panel from `src/app/`.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/platform.md` (top). How a prepared scene opens
(`src/app/ready/scene.ts`, `src/app/lights-ready.ts`), where the Empire is saved and loaded, `window.__lc`
in `src/app/main.ts`.

## Not in this order
A debug view of the rules' insides (graphs, the pacing sim). Free build. Anything on the live site.

## Result   (the builder fills this in, then stops)

Branch `studio/platform/10-the-playtest-panel`, from `lights/main` at `24d169d1`: commits `5656480e` (line 1),
`8a3b5208` (line 2), `5215e2ee` (line 3) and `614793f6` (line 4), then this Result. No browser was used (the order
says none), so there is no picture. Where layout can only be judged by eye, what was chosen and why is written below.

**Line 1, the switch: done.** `debugAsked(params)` in `src/app/debug.ts` is true only for an Empire address with
`debug=1`. It is false for Free build, without `debug`, and for `debug=0`, `debug=true` or a bare `debug`.
`src/app/main.ts` reads it once, right beside `bootLights`, as `const debug = !scenarioName && !shared?.ok &&
debugAsked(params)`, and hands it on: the save key to `bootLights`, a debug clock to `runLights`, the switches to the
frame and the panel. Tested in `src/app/debug.test.ts`.

**Line 2, never short: done.** The hook is `Empire.debug` in `src/empire/lights-api.ts`, an optional interface
`EmpireDebug` that fakes do not need to have. Its rules are in `src/empire/lights/empire.ts` (`debugHooks`):
- `topUp(gold, blocks)` raises gold, and the Blocks brought in, so that the gold and the Blocks in hand are at least
  the given numbers. It never lowers them. It sends `changed` only when something rose.
- `openAll()` adds every almanac entry to the found list, every idea to Home's bag (with `flagOffered: true`), and
  one Flag to the hand.

Prices are still shown and paid as ever. Every frame after `lightsRun.frame`, while never short is on,
`keepTopped(empire)` brings the totals back to at least 100,000 gold and 500 Blocks. Tests show:
- a purchase pays, then the top-up restores it;
- 400 houses pass `allows` after the top-up, where fewer passed before;
- nothing is ever lowered;
- `openAll` makes `knows('flag')` and `flagOffer().offered` true and puts a Flag in hand, and that survives a reload.

**Line 3, his real town is safe: done.** The save key is `debug`, in the Empire's own IndexedDB database
`little-city-lights`, store `empires`. The real one stays `main`.
- `bootLights` takes the key as a parameter, and `runLights` writes under `boot.save`. So `debug.prev`,
  `debug.kept.<time>` and the tab channel's id all follow the debug key.
- A debug tab never takes over the real one, and a broken debug record is put aside under `debug.kept.*`, never
  `main.kept.*`.
- `?empire=new…&debug=1` and the prepared scenes are throwaways, as before, and write nothing.

`src/app/debug-save.test.ts` runs a real session, then a debug session with gold, Blocks and the almanac written
twice. It shows `main`, `main.prev` and every other record left byte for byte (JSON compared). A reload with
`debug=1` comes back to the debug town (its seed, gold at least 100,000, the Flag known). A reload without it comes
back to the real town (its seed, its gold, the Flag not known).

**Line 4, the panel: done.** Layout and scope:
- The files are `src/ui/lights/debug.ts` and `debug.css`, and `debug-address.ts` for the address switch the shell
  reads without loading the panel. It is mounted from `src/app/main.ts` by a dynamic import, only with `debug=1`.
- The button is the top corners' button: a `.lc-card .lc-corner` around a 38 px `.lc-btn.lc-round` with the `tune`
  icon, 47 px in all. It sits in the bottom right corner, 10 px from the right and 12 px from the bottom.
- Why that corner: in Empire the only thing there, the tip jar, is hidden (`.lc-lights .lc-tip { display: none }`
  in lights.css).
  - At 1440×900 and at 1024×700 the tray is centred, and the corner is clear of it unless the tray is wider than
    about 900 px at 1024.
  - The keys line is bottom left, and the top corners and the Empire's count are at the top.
  - The Free build guide sheet, when it is open, covers that right edge and also the button (z-index 4 under its 5).
    The backquote key still works then.
- The card has the welcome card's size: 264 px wide, padding 10/13/11, 12 px type. It stands above the button and
  scrolls if taller than the window less 150 px.
- The backquote key opens and closes it, except while typing in a field or with a modifier key held.

The panel's controls:
- **Money:** never short (on by default), +1,000 gold, and +50 Blocks (both through `topUp`, above the floor).
- **Speed:** 1×, 2×, 4× and 10×.
  - What follows it: the rules' clock (a debug clock passed to `runLights`, with `frame(real × speed)`), and the sky
    and life (`signals.advance(elapsed × speed)`), so also the jobs' step, which is life's.
  - What does not follow: the helm and the boat at sea, the towns' trader, nations, the ships drawn, battle and
    defence, which run on real time. setTimeout delays (such as the relit lights spreading) and the camera do not
    follow either.
  - The caps: the rules' frame is capped at 0.25 s, so 10× is reached only above 40 fps. The sky and life are
    capped at 0.1 s a frame (`TIME.maxStep`), so 10× there is about 6× at 60 fps.
- **Time of day:** dawn, day, dusk and night hold the sky there (`signals.glideTime`). "Now" lets it run on. During
  the very first day and night, the run-on of Home 06a6 sets the sky itself and overrides this.
- **Found:** every building and the Flag (`openAll`).
- **Raiders:** on or off (`holdRaids('debug', …)`), and one now (the defence's `raid()`; before the first hands
  exist it says "Not yet").
- **Storm:** skip the opening storm. It is on by default: a debug address without `opening` gets `opening=0`. The
  switch writes `opening=0` or `opening=1` into the address, which the film reads when it plays (a new town only).
- **Live:** fps, gold per second (`empire.rate`), gold and Blocks.
- **Scenes:** every prepared scene by name (SCENES and the found ones), each a link
  `?empire=new&ready=<id>&debug=1` that keeps the language and seed. Stubs are greyed.

**Line 5, the labels: done.** The labels are plain English, not `t()`, as the top comment of `src/ui/lights/debug.ts`
says. Nothing a player sees without `debug=1` changes: every new path checks `debug`, the clock speed is 1, and the
save key is `main`.

**Line 6, the checks: done.**
- Old saves still load: `src/app/lights.test.ts` passes.
- Targeted tests passed: `src/app/debug.test.ts`, `src/app/debug-save.test.ts`, `src/ui/lights/debug.test.ts`,
  `src/app/lights.test.ts`, `src/app/lights-ready.test.ts` and `src/empire/lights/empire.test.ts`.
- `npm run typecheck` is clean, and `eslint` is clean on every touched file.
- The Free build line `node tools/digest.mjs | grep -v '^empire\.' | shasum` prints
  `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`, unchanged.

**Left out (they belong to other areas' code):**
- The camera look speed: it is the literal `input.dx * 0.3` in `src/empire/jobs/helm.ts` (Jobs).
- The helm's cursor-look dead zone: there is none to tweak. The helm uses pointer-lock movement, and the only mouse
  number is `DRAG = 8` px in the same file.
- The zoom limits: the helm's `LOOK = { minZoom: 0.55, maxZoom: 2.8 } as const` in `helm.ts` (Jobs), and the map's
  `ZOOM_MAX = 14` and `zoomMin(aspect)` in `src/render/camera.ts` (Render), and `SeaBounds.zoomMin`.

To offer them, Jobs and Render would turn these constants into a small settable object (for example
`helmTuning.look`, `cameraLimits`), which the panel would then set.

**Asks:**
1. Is the bottom right corner right for the button? Look at 1024×700 with the tray open, and with the guide open.
2. Should the panel also offer "start a new debug town" (clear the `debug` record)? For now Derek can open
   `?empire=new&debug=1` for a throwaway.
3. Jobs and Render: the camera numbers above, if Derek wants them in the panel.

## Director's notes (after the merge, 2026-12-13)
Merged at 98f28794 and published to the dev site. Seen in `ready=goods&debug=1` on the preview and the dev
site: 100K gold, 500 Blocks, the panel's button bottom right, the card open with every control. The card's
top edge touches the gold count (fix card). Asks: the corner stands; "a new debug town" is `?empire=new&debug=1`
for now; the camera's numbers go to Fighting 10b's brief (the helm by the cursor makes them a settable object).
