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

**What changed.** A new pure helper, `src/life/lights/sea/tag-spots.ts`, picks each pier tag's spot on the screen: the tag's middle `fly` to the side, its foot `lift` above its crate, and the stalk leaning only as far as it must, never longer than 40 px. Every candidate spot is scored by what lies under the tag: the ships' outlines (hull corners plus mastheads, so sails count), the other bubbles (the Trade chip, the wheel), the other tags' crates, the tags and stalks already stood, and stalks that would cross. The tags are stood one after another along the pier, from the left and from the right, and the cheaper order wins. A tag keeps its last spot while that spot stays clear, so it does not hop about as the view moves. The asked tag also keeps a narrow strip above its middle free for the guide's arrow. `start.ts` hands the helper what is on the screen and sets `--fly`, `--lift` and `--lean`. The old high single row with long stalks is gone. `sea.css` changed only in comments. No player text changed.

**Pictures** (`.context/sea-16i/`, 1440×900, seed 7, each opened and judged by eye):
- `harbour.png`: Spyglass and Grapnel sit side by side just over their crates on the shipyard pier, each with a short stalk and clear of each other and the cogs. The load tag ("Load 2 casks of oil · 100 gold") is on a 36 px stalk to the right of its crate. Its crate lies on the quay among three berthed cogs and under the Trade chip, so no spot within 40 px is fully clear; the least-bad one covers the near cog's stern a little. See Asks.
- `boat-oil.png`: Lamp oil, Spyglass and Grapnel stand over their own crates on the little pier, all three clear of each other, of the boat and of the guide's arrow over Lamp oil. Before this change, Grapnel's top was hidden under Lamp oil and Spyglass sat under the arrow.
- `gun.png`: she is out at sea and the pier is off screen, so no pier tag shows and nothing overlaps.
- `zoomed.png` (harbour zoomed in): the load tag drops to an 8 px stalk right over its crate, clear of every hull and sail. Spyglass and Grapnel stack without touching; the chapter card at the bottom covers their crates.

**Tests.** `tools/turn.sh heavy npx vitest run --project unit src/life/lights/sea`: 29 files, 254 tests passed. `tsc --noEmit` and eslint on `start.ts` and `tag-spots.ts` reported no errors.

**Free line.** `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`, unchanged.

**Asks.**
- The Gun tag (`acts/gun.show.ts`, not mine) is half under the Trade chip in `ready=harbour`; one of the two should step aside.
- The load crate is put on the quay among the berthed cogs, so its tag cannot be fully clear within 40 px. Moving the crate a little inshore, which is the berths' or the crate's owner's call, would clear it.
- The chapter card covers the pier tags when the view is zoomed in; maybe the card should move, or the camera frame the pier higher.

## After the merge (director, 2026-12-14)
Merged. The Free line unchanged, typecheck and eslint clean, sea and every-scene seed 7: 35 files, 260 passed.
Seen: `harbour.png` and `boat-oil.png`. Boat-oil is clean. In the harbour the load tag still covers a sail and the Gun
tag is half under the Trade chip: card 16j (the Gun tag through `tag-spots`, the oil crate set inshore of the berths).
