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
