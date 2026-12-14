# 16 the first boat, step by step            (core, by eye)
Model: Opus   Branch: studio/sea/16-the-first-boat-step-by-step   From: lights/main with Sea 15 merged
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

Built by two agents: the first ran out of its model's limit mid-order (`db6061d1`, unchecked work in
progress); the second checked it, mended it and finished. Pictures in `.context/sea-16/` (not in git), all
at 1440 × 900 from the built game through `src/life/lights/sea/testing/first-boat.mjs`.

**The cut-off work.** Kept almost whole: it typechecked and its tests passed once put together. Kept: the
boat's steps in the guide (`guide/boat.ts`, `boatsteps.lines.ts`, the third marked square, the `pier`
target), the drawn pier on the wreck, the tow, the mend's tag, the mend done from the pier while she is
afloat (`drawMendAfloat`), `castOff('first', true)` at the first helm. Mended: the quieter tags (a class
toggled on the layer became `data-boat` on it, and they fade only; `scale` also scaled the transform
that puts a bubble in place, so the quiet tags slid toward the screen's corner and lay over the oil's
tag, which then could not be clicked); the tow (it found no way for a wreck in a narrow inlet and laid
her at the pier in one frame, a snap: now she goes down the sand to the nearest open water first).
Dropped: nothing.

`src/life/lights/landfall.system.ts` (not Sea's), 14 lines: the wreck's mesh belongs to landfall and
nothing else can move it, so landfall now moves it to the pose `seaOf(stage).wreck` gives, before the
mend. Nothing else in it changed.

**Outside the order's files, in its own commit (`eb0dd74a`), `src/empire/lights/sea/steps.ts`:** Docks
laid in the game by clicking toward the sea never counted as her pier. `homePier` took the pier's head
from the producer's `at`, which is the structure's last cell (`home/gold.ts` `pierHead`), so a pier
stored the other way round had its frame facing the land. It now tries both ends and keeps the one whose
land end touches land. With a test. See Asks.

**Done when, line by line.**
1. Done (by the first agent; its lines here from its `before-*` pictures). With 265 gold and no pier the
   wreck offers "Mend her · 150 gold" and the note says "Tap the wreck on the beach to repair the boat."
   A click says "Not enough gold" with 271 gold: it was really refused for want of a pier, so the words
   lied. The goal card says "Repair the boat and relight a dead beacon". Nothing anywhere said a pier.
2. Done, `14c02a34`: `boat-pier`, `boat-mend`, `boat-oil`, tested in `sea/scenes.test.ts`.
3. Done, `pier-asked.png`. The wreck wears the drawn pier tag "Needs a pier", the note says "Your boat
   needs a pier: three Docks in a row, out from the shore.", three dashed squares are marked in the
   water and Dock is ringed in the tray; no hammer. Wrong: the squares are a fair way from the wreck,
   across the sand spit (the nearest run that counts); the toast on a click (`pier-click.png`) nearly
   repeats the note.
4. Done, `to-the-pier-1..4.png`, `at-the-pier.png`. After the third Dock she slides off the beach into
   the inlet, is towed along it behind the houses and round the point, and comes in off the pier's end:
   about 5.5 s, the view does not move. The way is over open water only (`seaPath`), and she waits while
   another hull lies on it. A save opened with her pier standing finds her there (`mend-asked.png`, scene
   `boat-mend`). Wrong: the note already says "She lies at your pier" while she is still on the way; she
   lies at anchor about four columns off the end of a three-Dock pier (the berths' rule for a short pier),
   which reads as off it rather than at it; see Asks.
5. Done, `mend-asked.png`, `mend-short.png`, `mend-short-click.png`. "Mend 150" on a tag over her with the
   hand pointing at it. Short of gold: "Mend 150 · 80 short", the gold count ringed, the note "Mending her
   costs 150 gold. Earn 80 more: the town brings it in." A click says "The mend costs 150 gold. Earn 80
   more." (which repeats the note).
6. Done, `oil-asked.png`. The oil's tag is the marked one (the warm tint, full ink, pointed at); the
   spyglass's, the grapnel's and the gun's are faded.
7. Done, `helm-asked.png`. Oil aboard, the wheel over her is pointed at and the note says "She is ready.
   Tap the wheel over her to take the helm." After the click `boatSteps()` is `[]`: `castOff('first',
   true)` was called. Tested in `guide/boat.test.ts` and `empire/lights/sea/steps.test.ts`.
8. Done: the game fills the guide's facts from `Empire.boatSteps()` (`guide/index.ts`); the steps read
   nothing else of the boat. Test: "the steps are read from the rules' list alone" in `guide/boat.test.ts`
   (the boat's facts said otherwise change nothing).
9. Done, `play.log`, `play-mended.png`, `play-under-way.png`: from `ready=boat-pier`, clicking Dock and
   three squares, the hammer, the oil's crate and the wheel, to under way in third person with the keys
   line; `boatSteps()` is `[]` at the end, no page errors. The command:
   `tools/turn.sh gpu node src/life/lights/sea/testing/first-boat.mjs --ready boat-pier --do 'wait:6000;said;click:[data-item="dock"];wait:300;at:624,531;wait:350;at:590,511;wait:350;at:555,492;wait:8500;said;click:[data-ui="sea-repair"];wait:9000;said;wait:6000;shot:play-mended;click:[data-ui="sea-kit-oil"];wait:4500;said;click:[data-ui="sea-helm"];wait:3000;shot:play-under-way;said'`
10. Done. Old saves: tested in `empire/lights/sea/steps.test.ts` ("no town is stranded": mended before
    this order, mended with no oil, not yet mended) and in `guide/boat.test.ts`. Tests: `src/ui/lights/guide`
    73 passed (3 files); `sea/scenes.test.ts` with `src/empire/lights/sea` 43 passed (4 files);
    `sea/landfall.test.ts` 4 passed; `src/ui/lights/lights.e2e.test.ts` 2 passed. Typecheck clean. eslint
    on the order's files clean. Free build: `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1  -`.

**Not done.** Nothing of the ten lines. The wrongs said above are left: the early "She lies at your pier",
the toasts that repeat the note, the marked squares far from the wreck.

**Found, not mended.** A bubble's pop (`.lc-sea-pop` in `sea.css`) animates `scale` from 0.6, and for the
same reason as the quiet tags it scales the transform that places it too: for its 0.28 s every sea bubble
swoops in from toward the screen's top-left corner. The mend is to place the bubbles by `left`/`top` (or
pop by opacity alone); it touches every bubble in the sea's layer and the gun's in `acts/`, so it was not
done at the end of this order.

**Asks.**
- `src/empire/lights/sea/steps.ts` (`eb0dd74a`) is outside the order's files: is it right that a pier's
  head is the end away from the land, rather than `pierHead`'s last cell? The truer mend may be in
  `home/gold.ts` `pierHead` itself (Home's), so every reader of `at` gets the seaward end.
- A three-Dock pier puts her at anchor off its end, not alongside (`berths.ts`: alongside wants about
  4.5 columns). The guide asks for three Docks. Either ask for five, or let a three-Dock pier berth her
  alongside its end.

## Director's notes (after the merge, 2026-12-13)
Merged at 1076eb8c (the Fable run's `db6061d1` finished on Opus). Seen on the trunk's preview and on the dev
site: `ready=boat-pier` (the drawn pier on the wreck, three squares marked, Dock ringed), `boat-mend` ("Mend
150" pointed at, she floats off the pier), `boat-oil` (the oil's tag marked, the others faded). Typecheck,
eslint, the guide's and the sea's tests and the Free build line clean.
- Asks, decided: a pier's head is read in one place, Home's `pierHead` in `home/gold.ts`, which takes the
  end that leads away from land; `sea/steps.ts` calls it. A three-Dock pier berths her **alongside** its
  head, so "She lies at your pier" is true; no fifth Dock asked. Both go in 16b.
- Left wrongs go in 16b: the note says she lies at the pier while she is towed; a click's toast repeats the
  note (say what the note does not, or nothing); the marked squares far from the wreck (the nearest run to
  her that counts); every sea bubble swoops in from the top-left corner for 0.28 s.
