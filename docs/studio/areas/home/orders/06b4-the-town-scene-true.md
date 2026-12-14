# 06b4 the town scene true, and the Flag's last touches            (card, by eye)
Model: Opus   Branch: studio/home/06b4-the-town-scene-true   From: lights/main with 06b3 merged
Starts: after 06b3. Beside no other Home order. Browser: yes. About 50 turns: stop at 60, Result written.

## What the player gets
A town about to raise its Flag opens on the true next thing, and nothing else is on the screen while her
town gathers.

## Done when
Seen in the built game at 1440 × 900, pictures opened, in `.context/home-06b4/`. In this order.
1. **`ready=town` has its past behind it**: the scene does the first sale, the first chain and a wish
   through the rules, so no chapter 2 note replays and the card reads the true next thing from the first
   second; on seed 12 its orchard and field stand and the Flag is offered (`town.test.ts`). `town-7.png`,
   `town-12.png`, each at 2 s.
2. **The first minute's card** in `ready=first-sale` names one next thing, not "7 more people, and raise
   the flag". `first-sale-card.png`.
3. **The Flag's last touches**: a soft cream plate behind the name; the "Mend her" pill and the ripe
   bubbles gone from the tap that plants the Flag until the banner is up; the console readout in
   `flag.system.ts` removed. `flag-name-plate.png` on seeds 7 and 1.
4. `ready=chains` opens with its wishes in view. `chains-wishes.png`.
5. Targeted tests, `src/ui/lights/lights.e2e.test.ts` once, typecheck and eslint on your files, the Free
   build line unchanged.

## Yours to touch
`src/ui/lights/guide/**`, `src/ui/lights/{wanted,flag-moment,index,count}.ts` and their css,
`src/life/lights/flag.system.ts`, `src/life/lights/home/scenes/**` (not the sweep), the `town` and
`chains` scenes in `src/app/lights-ready.ts`.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/home.md` (top). The Results and Director's notes of 06b2
and 06b3.

## Not in this order
The moment's view (it stays). Rules. Goods at a glance (06c).

## Result   (the builder fills this in, then stops)

**Done.**
- Line 1: `ready=town` now has its past behind it. The scene buys a block, teaches the wish, and writes the guide's memory through `pastMarks` with `PAST_CHAIN` + 'wish', so no chapter 2 note replays (src/app/lights-ready.ts). The wheat field with its mill, and the orchard's six trees, each go up as one group. When a landing has no room where seed 7's group stands, the group shifts, all of it together, onto one level of land (`nudge`, `Stage.fitsAll`). On seed 12 the orchard and the wheat field now stand and the Flag is offered. town.test.ts checks this, plus the taught list on seeds 7 and 12.
- Line 3 (part): the town name sits on a soft cream plate (guide/guide.css `.lc-flag-name`). The flag's console readout (`why`/`who`, `whoNow`) is gone from flag.system.ts and from `flagOn`. The boat's "Mend her" pill is hidden from the planting tap until the banner is up: flag-moment.ts toggles `lc-flag-hush` while the phase is gather or raise.

**Not done (out of turns).**
- No pictures were taken. town-7, town-12, first-sale-card, flag-name-plate on seeds 7 and 1, and chains-wishes are all still owed. The plate and the hidden pill are not yet seen in the built game.
- Line 2: the first-sale card still names two things.
- Line 4: chainsScene's opening look does not yet frame the wishes.
- The ripe bubbles are not hidden during the planting. They are 3D meshes in src/life/lights/ripe.system.ts (Town's file, not mine). This needs a small hook there, e.g. ripe reads `flagOn(stage)?.phase` and skips drawing while it is gather or raise.
- lights.e2e.test.ts was not run.

**Tests run.** Through turn.sh heavy: `vitest --project unit` on town.test.ts, guide-kept.test.ts and flag.test.ts, 16 passed. tsc --noEmit was clean. eslint on lights-ready.ts, flag.system.ts, flag-moment.ts and the two tests was clean. The Free line is unchanged at 78d81893….

**Traps.**
- An orchard needs six lattice trees on one level (orchards.fact.ts). `fits` lets a tree stand on any level, so a shifted orchard can fail silently. That is why groups now also check for one level.
- A field must stand within 2 of its mill to make wheat. Shifting only the field leaves it too far away.
- guide-kept's "sets none" test now uses `ready=away`, because `ready=town` writes the past on purpose.

**Asks.**
- Town: the ripe-bubble hook described above.
- A follow-up card for lines 2 and 4 and all the pictures.

## Director, for the second run (2026-12-14)
Finish on this branch: line 2 (the first-sale card names one thing), line 4 (`ready=chains` with its wishes in view),
the ripe bubbles hidden while the Flag is planted (leave to touch `src/life/lights/ripe.system.ts` for that one check),
every picture, and `src/ui/lights/lights.e2e.test.ts` once. Look at line 1 and line 3 in the built game too: nothing
of the first run is seen yet. Then add a short "Second run" part to the Result.

## Second run (2026-12-14)

**Done.** Every line was checked in the built game at 1440 × 900, and every picture was opened. The pictures are in `.context/home-06b4/`.
- Line 1: `town-7.png` and `town-12.png`, both at 2 s. The card reads "Next: raise the Flag" and the note says to plant the Flag. No chapter 2 note replays. On seed 12 the wheat field, the mill and the orchard stand, and the Flag ×1 is in the tray.
- Line 2: before the Stall's first sale, the card names that one sale: "Next: the Stall's first sale". This is in guide/steps.ts (`cardStop` 'sale') and chain.lines.ts, in all nine languages. The picture is `first-sale-card.png`.
- Line 3: on seed 1 the name "Marrow" sits on the cream plate (`flag-name-plate-1.png`, at 16 s).
  - The boat's pills are put away while the town gathers and the banner runs up.
  - On seed 1 the boat's pill read "Needs a pier", not "Mend her". So the hush in guide.css now covers every sea bubble (`.lc-sea-bubble`), not only the mend pill.
  - The ripe bubbles are skipped in ripe.system.ts while the Flag is in its gather or raise phase.
- Line 4: `ready=chains` now frames the works together with up to three homes' wishes, one wish per home. This is in lights-ready.ts. The picture is `chains-wishes.png`: three wish bubbles in view.

**Tests.**
- Through turn.sh heavy:
  - tsc was clean.
  - eslint on the changed files was clean.
  - vitest on chain, steps, todo, first-sale, town and guide-kept: 95 passed. ripe.test: 8 passed.
- `lights.e2e.test.ts` ran once through turn.sh gpu: 2 passed.
- The Free line is unchanged at 78d81893….

**Left.**
- Seed 7 never shows the plate. `flag-name-plate-7.png` (16 s) shows the hush and no boat pill, but the view stays on the boat at the far pier. The moment's view never comes to the Flag, so by 16 s there is no name. The moment's view was not in this order.
- `ready=flag` has no past behind it, unlike `ready=town`:
  - Its note says "Chapter 2: Staying. People must eat."
  - Its card reads "Repair the boat and relight a dead beacon" while the town gathers.
  - The flag scene was not mine. The same `pastMarks` as town would fix it.

## After the merge (director, 2026-12-14)
Merged. The Free line unchanged, typecheck and eslint clean. One break found and mended on the trunk: `nudge` put
seed 1's field where it walled a home off (`every-scene/seed-1-1`: "works: 1 homes nobody reaches"); it now gives a
place back that leaves a home unreached and tries the next. Every-scene (25 files) and the landing sweep alone pass.
Seen on the preview: `.context/director/d-town7.png` ("Next: raise the Flag", the Flag in the tray), `d-chains.png`
(the homes' wishes in view). Left for a card, 06b8: seed 7's moment never brings the view to the Flag, so its name
plate is unseen; `ready=flag` with its past behind it (its note says chapter 2 and its card the boat and beacon).
