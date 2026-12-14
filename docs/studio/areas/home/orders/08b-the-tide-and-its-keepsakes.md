# 08b the tide seen, and its keepsakes            (core)
Model: Opus   Branch: studio/home/08b-the-tide-and-its-keepsakes   From: lights/main at the Home 08 merge or later
Starts: now. Browser: yes, port 5349 (Fighting 06b runs beside on 5350). About 110 turns: stop at 140, Result written.

## Why
Home 08 made the tide's slot (`src/life/lights/home/visits/`, rules in `src/empire/lights/home/visits.ts`) and the
fire circle (`src/life/lights/home/moments/`). Seen in `ready=tide`: the barrel came to rest up on the bank behind a
house on seed 7, its tag over the roof (read 08's Result; take your own `before.png` first). And
the pieces do nothing once carried up but pay.

## What the player gets
At dawn something glints on the wet sand at the water's edge, in plain view. Two people from the nearest doors wade
out knee-deep and carry it up between them. What it was stays in the town and does something you can see.

## Done when
Seen at 1440 × 900, every picture opened, in `.context/home-08b/`. A commit after each line.
1. **Where it lands.** `tidePoint` picks wet sand at the waterline, in the fire's light where it can, never hidden
   behind a building from the default view, clear of piers, berths (`berths()`) and hulls. Seeds 7, 1 and 12.
   `sand-7.png`, `sand-1.png`, `sand-12.png`.
2. **The wading.** A tap sends two walkers from the nearest doors; they wade out, lift it between them and carry it
   to the fire. No wait or cost to the player: the gold or Blocks rise at the tap. `08-wading.png`.
3. **The keepsakes**, each seen: the ship's bell on a post by the fire, ringing (a sound already in the game) as each
   of her boats comes in (`08-bell.png`); the cask, the next Stall free (its price reads 0 in the tray); the
   figurehead standing in the town; the stern lantern at the pier, lit by night (`08-lantern.png`). The figurehead's
   green: at most a small glow on nearby homes' wish, no happiness number anywhere (Derek: population only).
4. **The first night's circle**: the landing's two sit at the fire through the first night (`landfall.system.ts`).
   `08-first-night.png`.
5. **Windows**: while the circle sits, its people's windows are dark; each lights amber as its people go in, as the
   town's lamp code allows. `08-going-in.png`.
6. `ready=tide` and `ready=keepsakes` (all eight given, by day and by night) as prepared scenes; every-scene for
   your scenes by seed; targeted tests; typecheck; eslint on your files; the Free line unchanged.

## Yours to touch
`src/life/lights/home/visits/`, `src/life/lights/home/moments/`, `src/empire/lights/home/visits.ts`,
`landfall.system.ts` for line 4, the Stall's price read for the cask.

## Not in this order
The storyteller (08c), the lamplighter (08d). The save keeps only what 08 keeps, plus nothing new unless a keepsake
needs a place: then one small field, old saves loading with it empty.

## Result   (the builder fills this in, then stops)

Lines 1, 2 and 3 are done and committed; lines 4 and 5 are not started (out of the turn budget); line 6 is done for what was built.

**What changed.** All in `src/life/lights/home/visits/tide/`.
- Where it lands (`tide.sand.ts`, commit 0450bdcf): the tide leaves its piece on the wet sand at the water's edge, on the fire's own shore (a land walk, never over a river), in the fire's light where it can be, clear of the wreck, every pier and every hull, and never behind a house or a bank from the default view.
- The wading (`tide.show.ts`, commit 54225a64): a tap sends the two from the nearest doors; they walk down, wade out knee-deep one either side of the piece (a pair chosen so both are in the sea and both are seen), lift it between them, carry it up the beach together and set it down where it is kept (`tide.keep.ts`), then go home.
- The keepsakes (`tide-keep.show.ts`, `tide.keep.ts`, `tide.rules.ts`, commit 03154349): the bell hangs on a small gallows post by the fire. It rings the game's own struck bell (synth `strike`, 'bell', only with sound on) and swings when one of her boats comes in: lies at a pier or berth, comes home to a lit shore, is towed in afloat, or comes alongside. The figurehead stands painted on its block by the fire. The stern lantern stands on its post on the shore beside the home pier where a spot there is in plain view; otherwise it stands by the fire. It is lit from dusk to dawn. Barrel, nails, chest (chart rolled on its lid) and cask lie behind the fire, and if the water comes close there they go on round the fire. The cask makes the next Stall free: the tide bag gained `stallAt` (the Stall count when the cask came in; old saves read null), and the rules wrap `ctx.specialPrice` so the Stall prices 0 until one more is bought. The figurehead does nothing more: no glow, no number.

**Pictures** (`.context/home-08b/`, 1440x900, each opened):
- `before.png` is the before.
- `sand-7.png`, `sand-1.png` and `sand-12.png` show the piece on the sand by the water on three seeds.
- `08-wading.png` (seed 7, ready=tide, zoomed): the two stand knee-deep in the sea either side of the barrel, lifting it between them.
- `08-bell.png` (ready=keepsakes, seed 7, by day, near the fire): the gold bell on its post, the unlit lantern, the chest with the chart and the figurehead by the blue house. The barrel and cask are on the bank behind. The tray's Stall reads 0. The bell is not ringing in this picture, because no boat comes in during the scene; the ringing is only in code and tests.
- `08-lantern.png` (ready=keepsakes-night, seed 7, near the fire): the lantern burns amber beside the bell post and the chest, with the figurehead standing in the firelight. On seed 7 every shore spot by the pier is hidden behind the houses there, so the lantern stands by the fire.
- `08-first-night.png` and `08-going-in.png` were not taken (lines 4 and 5 not built).

**Prepared scenes.** `ready=tide` (from order 08) shows a piece lying on the sand. `ready=keepsakes` is the chapter 2 town by day with all eight given and the Stall free. `ready=keepsakes-night` is the same a few seconds into the night.

**Tests run** (targeted, via turn.sh heavy):
- `src/life/lights/home/visits/tide/` (3 files, 14 tests). They cover the sand on seeds 7, 1 and 12, the wading, the cask's free Stall across a reload and a purchase, old saves reading `stallAt` null, and the two keepsakes scenes (all kept, Stall price 0, every spot on land at the fire's height and out past the seats).
- every-scene seed 7 parts 1, 5 and 6, which hold tide, keepsakes and keepsakes-night.
- Typecheck is clean, and eslint is clean on the tide folder.

**Free line:** `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`, unchanged after each commit.

**Left for a follow-up:**
- Line 4 (the landing's two sit at the fire through the first night, in `landfall.system.ts`) is not built.
- Line 5 (windows dark while the circle sits, amber as people go in) is not built.
- The bell has no picture of it ringing. A scene that brings a boat in would show it.

**Asks:**
- Line 5 needs a change outside this order. Empire windows ignore occupancy: `src/life/dusk/window-light.behaviour.ts` lights every empire window with `empireLight(time)`. The change needed is one line: in empire, `isOccupied(ctx.stage, home) ? empireLight(time) : OFF`. With it, the fire circle can call `setOccupied(stage, house, false/true)` (`src/life/dusk/occupancy.ts`) as people sit and go in. The file belongs to the dusk/lights owner.
- The home pier's quay on seed 7 lies behind houses from the default view. If the sea's `pier.quay` preferred a seen shore spot, the lantern (and the kit's casks) would read better there.

## After the merge (director, 2026-12-14)

Merged into lights/main. The Free line held at 78d81893. Typecheck and eslint on the changed files are clean. The home tests pass except the landing sweep, the known batch timeout, which passes alone. The every-scene seeds pass. I looked at `08-wading.png`, `08-bell.png` and `sand-1.png`: the piece on wet sand in view, two wading out for it, and the keepsakes in the town read well. Lines 4 and 5 went to Home 08e (the evening), with the window line done there. The bell-ringing picture and the pier quay hidden on seed 7 stay on the board as small cards.
