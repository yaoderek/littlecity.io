# 16 the first boat, step by step            (core, by eye)
Model: Fable   Branch: studio/sea/16-the-first-boat-step-by-step   From: lights/main with Sea 15 merged
Starts: when a browser is free. Before Home 09 (the logbook lists the guide's steps: add yours first).
Browser: yes. About 110 turns: stop at 120 whatever is left, with the Result written.

## Why (Derek, 2026-12-13, playing the dev site)
"It's really unclear when you're playing the initial boat. You repair the boat, and then you're really
confused as to what to do. You should have to build a pier first to repair the boat, and it should be a
very obvious quest. And then buying the lamp oil should also be very obvious. These things aren't
obvious immediately, which is a problem. It should be more connected and clear to the player what to
do. Even I was a little confused: I'd repair the ship and then just start sailing around. It should
just sit in the dock until you repair it, and then it can go do its own thing."

The director's reading of the last line: the wreck lies at her pier, broken, until she mends it; then it
is hers to sail. It never sails by itself.

## What the rules give you (Sea 15, merged; read its Result)
`Empire.boatSteps()`: the four steps in order (`pier`, `mend`, `oil`, `cast-off`), each done or not, its
gold, what stops it now (`no-pier`, `unmended`, `no-oil`, `gold` and how much is short). Empty before
chapter 3 and once she has cast off. `repairBoat()` is refused with no pier. `castOff('first', true)`
marks her as cast off: nothing calls it yet. The rules judge a pier only once they know where the sea is
(`setWater`): the game tells them at boot, a prepared scene must tell them before its first look.

## What the player gets
From the Flag to her first voyage she is never unsure of the next thing. One step is asked at a time, it
is marked in the world where she must click, and doing it shows the next.

## Done when
Seen in the built game at 1440 × 900, each picture opened, in `.context/sea-16/`. A commit after each line.

1. **Before any change, look.** A chapter 3 town with no pier and 250 gold: what the wreck offers, what a
   click on it says, what the note says. `before-*.png`, and a line each in the Result on what is unclear.
2. **Three prepared scenes**, each telling the rules the sea before its first look: `ready=boat-pier`
   (chapter 3, no pier of hers, 250 gold, Blocks for a pier), `ready=boat-mend` (her pier built, the wreck
   lying at it, 250 gold), `ready=boat-oil` (mended, at her pier, 100 gold, no oil). Listed with the others.
3. **Step one, a pier.** With no pier the wreck on the beach wears a small drawn pier (not the hammer),
   and the note says, in one or two short lines, that her boat needs a pier: three Docks in a row out
   from the shore. Three squares are marked in the water where a pier would pass the rules' test
   (`homePier`: try the squares before you mark them), the nearest such run to the wreck, never under the
   tray or a card; Dock is ringed in the tray. The hammer and "Mend" are not offered. `pier-asked.png`.
4. **The wreck comes to the pier.** When her pier stands, the wreck is floated round to lie at it (where
   `homeBerth` berths the first boat), still broken, low in the water: a short watched move, no snap of
   the view, at most 6 s, and she never passes through land or a hull. A save opened with a pier and an
   unmended boat finds her already lying there. `to-the-pier-1.png` to `-4.png`, `at-the-pier.png`.
5. **Step two, the mend.** Lying at the pier she wears the hammer with its price on a tag, as a kit
   crate's tag: "Mend 150". Short of gold, the tag says how much is short and the note says to earn it;
   never "Not enough gold" alone. The mend is watched as now. `mend-asked.png`, `mend-short.png`.
6. **Step three, the lamp oil.** Mended, the oil's crate is the one thing marked: its tag, its price,
   the note's line that she cannot leave the light without lamp oil. The spyglass and the grapnel keep
   their tags, quieter, and are not asked for. A click on her with no oil hops the oil's crate, as now.
   `oil-asked.png`.
7. **Step four, cast off.** Oil aboard, the wheel is the one thing marked and the note says to take the
   helm. The first time she takes the helm `castOff('first', true)` is called; after it no boat step is
   asked again (the lighthouse to chase is said by others). `helm-asked.png`.
8. **The steps are the guide's steps**: read from `boatSteps()` alone (no second copy of the rules'
   stops), in `src/ui/lights/guide/`, so the goal's card shows the one now and the logbook (Home 09) will
   list all four. Every line in nine languages. The chapter's goal line still reads true.
9. **Played through once by a script** from `ready=boat-pier` to under way, clicking only what is
   marked: seconds from the scene's opening to each step done, and any stretch over 30 s with nothing to
   do but wait for gold. `play.log`.
10. Old saves: a boat already mended is asked nothing and lies where it lay. Targeted tests
    (`src/ui/lights/guide`, the sea's scene tests, `src/empire/lights/sea`), `src/ui/lights/lights.e2e.test.ts`
    once at the end, typecheck and eslint on your files, the Free build line unchanged.

Lines 3 to 7 are the order.

## Yours to touch
`src/life/lights/sea/start.ts` (the mend's bubble, the crates' tags, the wheel; not the helm's view or
keys: Fighting 10b will be in those), `src/life/lights/sea/scenes.ts` and new scene files,
`src/ui/lights/guide/**` (new steps in their own file, with their lines), the wreck's drawing where it
lies, css beside them. Not `src/empire/**` (ask if a rule is wrong), not `acts/**`, not
`src/ui/lights/{wanted,almanac,count}.ts`.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/sea.md` (top). The Results and Director's notes of
`15-a-pier-before-the-mend.md`, `12-she-moors-at-her-berth.md` and `04-fit-out-act-landfall.md`. In
`docs/studio/areas/home/orders/06b3-the-chain-played.md`, the Result: how the guide's steps mark a
square with a test first, and its trap (a step counted another town's piece as hers).

## Not in this order
The logbook itself (Home 09). The helm's view and the gun (Fighting 10b). Prices. The pacing sim's pier.

## Result   (the builder fills this in, then stops)
