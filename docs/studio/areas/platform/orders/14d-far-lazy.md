# 14d Speed, the next cut: sharp view, far districts lazy, foesOf, mist packing      (core)
Model: Opus   Branch: studio/platform/14d-far-lazy   From: lights/main f9c3be22
Browser: yes, port 5397, the BUILT game only, through `tools/turn.sh gpu`. About 130 turns, stop at 150.

## Why
Derek, 2026-12-15: "the site takes like a million years to start up and it's really blurry, really low
performance… it's trying to render the whole map at once… not sustainable as the map gets bigger… we have to do
dynamic rendering." The chart is now 1024 (World 06), and World 07 is adding ordinary places across it.

## Read
`docs/studio/STUDIO.md` (§3 is never bent), `docs/studio/areas/platform/orders/14-speed.md` whole, including the
14, 14b and 14c Results, their traps and the "Not done" list.

## The order
Steps, in order, with a commit and a measurement (`tools/empire-speed.mjs`: home, open-sea, colossus; `--sail`;
compare at `--quality 0` as the traps say) after each:
1. **Blurry.** Find why the view looks soft. Possible causes: the quality ladder dropping its render scale or pixel
   ratio, a soft level kept, an FXAA or upscale pass, or the canvas sized below devicePixelRatio. Derek's screen is
   1440p at 1x on an M5. On a machine that keeps up, the game must draw at full resolution at its usual level. The
   ladder may step down only after a sustained slow stretch, never during the start's load spike, and it must
   climb back when frames recover. Show before and after pictures at 1440 × 900 in `.context/platform-14d/`.
2. **Far districts lazy at a normal start.** Per 14c's "Not done": the resolver hands out far districts' shapes
   after the first frame, a slice at a time by distance; `poll` returns a shape and main.ts calls `setTown`
   (spread) for it. The rules must cope with far wonders turning up late; find every reader of whole-world
   structures that assumes all of them are there at start. Goal: home first frame under 3 s, open sea and
   colossus under 4.5 s (from 4.1, 6.5 and 7.1).
3. **`foesOf`** (fighting) costs 540 to 700 ms of self time per 25 s of sailing. Cache it or index it by district
   or ring, keeping the same answers (a test that compares with the old function on the fight scenes).
4. **`cloud.ts` packing stops at 511** (World 06's ask): make the mist's packing cover the 1024 chart without
   doubling graphics memory.
5. If turns remain, make the ready scenes' Stage lazy (14c "Not done") with the scenes' own tests watching.
   Otherwise leave it as a written next step.

## Checks
Typecheck; eslint on changed files; targeted tests (src/resolve, src/life/ships, src/world/big,
src/app/lights-ready*, save, debug-save, no-throw 001-010, opening/before, the fighting tests you touch). Free
digest `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` before and after. Old saves load.

## Not yours (parallel work on lights/main)
- World 07 adds `src/world/big/places.ts`, `src/world/big/regions/**`, `src/life/lights/places/**` and
  `src/empire/lights/places/**`.
- Platform 15 fixes `src/app/ready/ships.test.ts`, `own.test.ts` and `staffing.test.ts`.

No Co-Authored-By. Do not merge, push or publish.

## Result   (the builder fills this in, then stops)
