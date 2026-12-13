# 09 the logbook            (core, by eye)
Model: Fable   Branch: studio/home/09-the-logbook   From: lights/main with 06b3 merged
Starts: after 06b3 has merged (the same files). Browser: yes. About 110 turns: stop at 120 whatever is left,
with the Result written.

## Why (Derek, 2026-12-13, playing the dev site)
"The mission organization could be better. You don't need to show the things you've already found: that's
what the almanac is for. Make it very obvious, maybe give it an icon: the logbook, the mission book, of the
things you need to do to get stuff… the mission logbook should be like: build this and this." "I don't know
why it doesn't have the new building unlocked animation, and it should also give you gold as well, not just
blocks." "It'd be better if it's more connected and more clear to the player what to do. Even I was a
little confused as to what's going on."

## What the player gets
One book that says what to do next, in plain orders: build this, then this, and what each pays. It has its
own button. It never lists what she has already found. Finding a new building is a moment: its name, its
Blocks and its gold.

## Done when
Seen in the built game at 1440 × 900, each picture opened, in `.context/home-09/`. A commit after each line.

1. **Its own button.** The logbook opens from a button of its own, with its own drawn icon, beside the
   almanac's and the same size (match the buttons that are there; nothing bigger). The ways in that exist
   (the count's goal line, the card at the bottom) open the same card. `button.png`.
2. **To do.** The card's first part is the story's next steps, in order, as short orders ("Build a Windmill
   by the field"), each with a small drawing of the thing, what it costs or needs, and what it pays. The
   first is the one to do now, in full ink; the next two are fainter. A step done is ticked, then leaves.
   One source: the first line is always what the guide's card says now (read the guide's steps, do not
   write a second list). Seen at `ready=first-sale`, `ready=wish` and `ready=town`: `todo-sale.png`,
   `todo-wish.png`, `todo-town.png`.
3. **To try, and nothing found.** Under it, up to three combinations not yet found, drawn with their
   pieces, each with what it pays: Blocks, and gold too once the town knows gold (`prizeNow` in the rules
   already says both). The "Found" part is gone: the almanac keeps what is found. `try.png`.
4. **A Discovery is an unlock.** When a combination is found the game plays Free build's own
   new-building-unlocked moment (find it and use it: the same card and motion, not a second design), with
   the building's name, its Blocks and its gold, and the coin rising to the count for the gold. Before the
   town knows gold: Blocks only, as the rules pay. `unlock-1.png`, `unlock-2.png` (two moments of it).
5. **A tap points.** A tap on a to-do line shows where it is done: the marked square, or the piece on the
   bar, as a wish's tap does. `tap.png`.
6. Every new line in nine languages. Targeted tests (`src/ui/lights/guide`, the files you touch),
   `src/ui/lights/lights.e2e.test.ts` once at the end, typecheck and eslint on your files, the Free build
   line unchanged.

Lines 1 to 4 are the order.

## Yours to touch
`src/ui/lights/guide/**`, `src/ui/lights/{wanted,index,count,cards}.ts` and their css, a new
`src/ui/lights/logbook*.ts` if it reads better, the lines beside them. Free build's unlock code is read and
called, never changed.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/home.md` (top). The Result and Director's notes of
`06b3-the-chain-played.md` (the guide as it now is). The two pictures `.context/director/goal-open-sale.png`
and `goal-open-drylamp.png` in the trunk's folder: the card as Derek saw it.

## Not in this order
The first boat's steps (a pier, the mend, the oil: Sea 16 adds them through your list, so leave the list
open to steps the guide does not own, and say in the Result how one is added). Rules and prices. The almanac.

## Result   (the builder fills this in, then stops)

## Director's notes (2026-12-13, before the start)
06b3 is merged: the guide's steps from the first sale to the Flag are mended and read the rules' own offers
(`guide/offer.ts`, `guide/answer.ts`); a "more hands" step no longer exists. Sea 16 (the first boat, step by
step) goes before you and adds the boat's four steps to the guide from `Empire.boatSteps()`: your "To do" lists
them like any other step, with their gold. If Sea 16 has not merged when you start, say so and list what the
guide has. Home 10 owns the coin and the gold a second: call what it left for the Discovery's coin.
