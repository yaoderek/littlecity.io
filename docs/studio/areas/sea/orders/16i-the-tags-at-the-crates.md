# 16i the price tags at their crates            (fix card, by eye)
Model: Opus   Branch: studio/sea/16i-the-tags-at-the-crates   From: lights/main at the 06b merge or later
Starts: now. Browser: yes, port 5347 (Neighbours 04 runs beside on 5348). About 60 turns: stop at 80, Result written.

## Why
16h put the shipyard's price tags ("Spyglass · 80 gold", "Gun · 250 gold" and the rest) in one row above her
masthead with long stalks down to the crates. With other ships in (`ready=harbour`, seen in
`.context/director/d-harbour.png`), the row floats among their masts, "Gun · 250" sits under the trader's "Trade"
chip, and the stalks cross a hull.

## What the player gets
Each tag stands just over its own crate on the pier, small, readable, its stalk short; none over a hull, a sail, a
ship's chip or another tag. What a tag prices is plain at a glance.

## Done when
Seen in the built game at 1440 × 900, every picture opened, in `.context/sea-16i/`. A commit after each line.
1. Look first: `ready=harbour`, `ready=boat-oil` and `ready=gun` (seed 7). `before-*.png`.
2. The tags sit over their crates (a short stalk, at most about 40 px), stepping aside along the pier, never over
   a hull, a sail, the "Trade" chip or each other. The same in all three scenes and as the view zooms.
   `harbour.png`, `boat-oil.png`, `gun.png`, `zoomed.png`.
3. Targeted tests (`src/life/lights/sea`, `src/ui/lights` where touched), typecheck, eslint on your files, the Free
   line `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1` unchanged.

## Yours to touch
`src/life/lights/sea/start.ts` (the tags' placing, 16h's row) and `sea.css`, `src/ui/lights/shipyard.ts` and its
css, the "Trade" chip's placing only if it must move.

## Read
`docs/studio/HOW-TO-WORK.md`. 16h's Result (`docs/studio/areas/sea/orders/16h-after-leave.md`).

## Not in this order
What the tags say or cost. The ships' berths.

## Result   (the builder fills this in, then stops)
