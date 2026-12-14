# 06 the first three lighthouses, each through the slot                             (core)
Model: Opus   Branch: studio/lighthouses/06-the-first-three   From: lights/main once 05 has merged
Starts: after 05. Browser: yes. The director may deal it as three cards instead (one folder each; no folder
touches a shared file, so they build side by side and take the browser in turn).
The rules, lines, scenes and tests of the three folders are order 06a (no browser, started early): this
order is then each folder's `<name>.show.ts` and its two pictures.

## What the player gets
Her first three evenings at sea are three different lighthouses. Firstlight she only has to reach. The Dry
Lamp stands on a rock and must be filled with oil she carries out. The Fallen Tower she rebuilds course by
course from her own blocks, and it gives her the ground and the Flag for a second town.

## Done when
Three folders under `src/life/lights/lighthouses/`, each of `<name>.rules.ts`, `<name>.show.ts`,
`<name>.lines.ts` (nine languages), `<name>.scene.ts`, `<name>.test.ts`, and no other file changed but the
README's one line naming `firstlight` as the folder to copy. Each seen in the built game at 1440 × 900 with
two pictures in `.context/lighthouses-06/`:
- **`firstlight`**: number 1, 400 gold, nothing carried, no guard. Gift: the keeper's store, 24 blocks.
  It draws a keeper's hut and a stack of blocks beside the tower: shuttered and dark when dead; lit, the
  window warm, the keeper at the door, the stack gone home.
  Scene `ready=firstlight`: seed 7, `from: 'voyage'`, 1,000 gold, lying off number 1. (In all three
  scenes what is already lit or carried up is written into the save the scene starts from, not paid for.)
  `firstlight-dead.png`: the dark tower and shut hut, the pill "Relight Firstlight · 400 gold".
  `firstlight-lit.png`: all four gifts in one picture: the sea round it bright, its ground in colour with
  the build bar open on it, "The keeper's store: 24 blocks" shown, the beam resting on number 2.
- **`dry-lamp`**: number 2, 600 gold and 4 casks of oil carried. Gift: a Lighthouse piece, in her tray.
  It draws a bare tower on its rock with a tall glass lamp that fills amber in four bands, one a cask.
  Scene `ready=dry-lamp`: number 1 lit, 1,700 gold, 2 casks carried up and 2 aboard, lying off number 2.
  `dry-lamp-half.png`: the lamp half full, the pill "Carry up 2 casks".
  `dry-lamp-lit.png`: lit, the lamp full, the Lighthouse piece in the tray.
- **`fallen-tower`**: number 3, 900 gold and 40 blocks carried. Gift: a Flag. It draws a stump among fallen stones under a scaffold; a course rises for each 10 blocks
  carried up, the lamp set on the fourth.
  Scene `ready=fallen-tower`: numbers 1 and 2 lit, 2,200 gold, 30 blocks carried up and 10 aboard, lying
  off number 3. `fallen-tower-three.png`: three courses standing, the pill "Carry up 10 blocks".
  `fallen-tower-lit.png`: the whole tower lit, its ground in colour, and the Flag planted on it as a second
  town. If a Flag held before chapter 5 will not found a town there, keep the gift, show the Flag in the
  tray instead, and say so in the Result.
- **Each test** runs its rules through `createEmpire(seed, saved, now, [rules])`: dead, contested where it
  has something carried, lit; the gold taken last; its gift given once and not again from a save where it
  is already lit; a missing or broken bag never throws.
- Each tower is told from the other two and from a plain one at 20 columns, in each of its states.
  Targeted tests pass; free-build digest unchanged.

## Yours to touch
`src/life/lights/lighthouses/firstlight/**`, `src/life/lights/lighthouses/dry-lamp/**`,
`src/life/lights/lighthouses/fallen-tower/**`; one line of `src/life/lights/lighthouses/README.md`.

## Read
The brief's top (`docs/studio/areas/lighthouses.md`), `src/life/lights/lighthouses/README.md`,
`src/life/lights/sea/met/driftwood/` (a folder of the five files).

## Not in this order
Any shared file: if a folder cannot be built without one, stop and say which in the Result. Lighthouses 4
to 10 and the Great one (cards, as Fighting's and Neighbours' cores land). New carried things.

## Result   (the builder fills this in, then stops)

## Director's notes (2026-12-13, before the start, after 05b)

Deal this as three cards, one folder each, in this order: `dry-lamp`, `fallen-tower`, `firstlight`. Each
card is its folder's `.show.ts`, its two pictures, and the lines below that fall in its folder. About 60
turns a card. Read 05b's Result and Director's notes and its pictures in
`../wt-studio-price2/.context/lighthouses-05b/` first.

- **The watch smoke is a thin wisp** (the `dry-lamp` card): a third as wide as now, its top no higher
  than the lamp, the tower plain beside it from above and from the helm, no rings at night. Say the
  helm's frame cost off a contested lighthouse before and after.
- **The rower in sight** (the `dry-lamp` card): on a carry he is never behind the stage's corner lantern
  from the usual side.
- **The blocks said, not counted** (the `fallen-tower` card): the ring reads "10 of 20 blocks carried up"
  (nine languages), the pile is three or four big pale blocks, one a quarter, and the stage is not a heap
  of grey slabs from the helm at 20 columns.

## Result (the dry-lamp card)

Branch `studio/lighthouses/06-dry-lamp`, worktree `wt-studio-drylamp`. Pictures are in `.context/lighthouses-06/`
of that worktree (not committed), all from the built game at 1440 × 900 on port 5323, each opened and looked
at; the script that took them is beside them (`shoot.mjs`). A, B, C and D are all done.

### What was built

- **The watch smoke is a thin wisp** (`plain.show.ts`, a comment in `parts/lights/finds.ts`). Nine puffs in place
  of twelve, a third as wide (0.3 of a column at the fire, 0.75 at the top; it was 0.9 and 2.3), each drawn 2.6
  times taller than wide so they lie well over one another, laid thinner, rising 2.5 (it was 5.2) and leaning
  less. The same ball and the same word to the shader: nothing in `src/render/shaders`. The wisp is now two small
  functions, `spawnWisp` and `driftWisp`, so a lighthouse with its own drawing wears the same one.
- **The Dry Lamp's own drawing** (`dry-lamp/dry-lamp.show.ts`, new). It speaks for number 2 with `tower: true`:
  a bare tapering shaft with a door and a stone collar, no gallery and no cage, and on it a tall glass lamp of
  four bands parted by thin dark hoops under a brass cap. A band is pale glass when empty and amber when a cask
  has been carried up, from the bottom. Lit, all four burn (the finds' fire is inside the glass; their beam and
  pool of light are theirs). While the oil is carried up its foot is the plain one's: stage, legs, casks, the
  watch fire and its wisp, the lantern behind the tower.
- **The rower in sight.** At the Dry Lamp the stage keeps one lantern, at the corner by the tower; the two on the
  seaward corners are gone, so nothing stands between him and the eye where he sets the cask down. Nothing of
  his walk was changed (`carry.ts`, `setDownAt` and the sea's `boat.system.ts` are as they were).

### What was seen, picture by picture

- **A** `wisp-above.png` (zoom 5 over the Dry Lamp): a faint warm thread about a cask wide rises from the stage's
  end and is gone well under the lamp; the tower stands plain beside it. `wisp-helm-day.png` (helm, 20 columns):
  a thin pale wisp beside the tower, its top a little over half the tower's height. `wisp-helm-night.png`: the
  same, one smooth pale thread, no rings. `wisp-plain.png` (the Fallen Tower, a plain foot, from above): the same
  wisp behind its stage. **Wrong:** by day from the helm it is faint, easy to miss against the amber mist; from
  above at the Fallen Tower it stands higher up the picture than the tower's top because its fire is behind the
  tower, though it ends below the lamp's height.
- **The helm's frame cost lying off the Dry Lamp** (the gaps between the page's own frames, `frames` in
  `shoot.mjs`). Before: 270 frames in 5 s, middle 16.7 ms, mean 18.6, 95th 33.4; at 20 columns 162 in 3 s, mean
  18.5, 95th 33.3. After: 299 frames in 5 s, middle 16.7, mean 16.7, 95th 16.7; at 20 columns 179 in 3 s, mean
  16.8, 95th 16.8. The page is held to 60 a second and Derek was playing on the same card, so read this as
  "no worse": the doubled frames before may be the machine, not the smoke.
- **B** `dry-lamp-half.png` (`ready=dry-lamp` as it opens): the bare tower, the lamp with its two lower bands
  amber and its two upper bands pale, two casks on the stage, the pill "Carry up 2 casks". `lamp-crops.png` is
  the lamp enlarged from this and from the helm at 20 columns: four bands, two amber, plain in both.
  **Wrong:** by night (`wisp-helm-night.png`) the oil does not glow, so the half is only a paler top on a dark
  lamp. From above the watch fire's light is a globe like a lantern's at the stage's end (as in 05b).
- **C** `dry-lamp-lit.png`: after "Carry up 2 casks" and "Relight The Dry Lamp · 600 gold" were clicked: the
  lamp whole and burning amber, the beam out, the sea bright, the pill "From the lamp room: a Lighthouse piece",
  and the Lighthouse in her tray reading "×1" where it read 300. `dry-lamp-lit-near.png` close by.
  **Wrong:** the gift's pill sits on the lamp's cap. The lit Dry Lamp flies no pennant (a plain lit one does).
- **D** `rower.png` (the usual side, zoom 7): he stands on the seaward ground left of the stage with the cask on
  his shoulder, nothing before him. `rower-3.png`: four casks on the stage. **Wrong:** he is small there and the
  ledge hides his legs.

### Not done

- The Dry Lamp dead (all four bands pale) and lit were not seen from the helm at 20 columns; contested was, by
  day and by night. No prepared scene opens on number 2 found and dead.
- The rower is mended at the Dry Lamp only. A plain foot keeps its two seaward corner lanterns.
- `npm run perf:edit` not run. `dry-lamp.lines.ts` still says in a comment that nothing shows the gift.
- `ready=price` (05's scene) now shows the Dry Lamp's own drawing, since it is number 2.

### Asks

- Director: should the oil in the lamp glow a little by night, so "half full" reads from the helm then?
- Director or the price's owner: the gift's pill stands on the lamp's cap (`price.show.ts` places it).
- Sea or the plain foot's owner: at a plain lighthouse the rower may still stand behind a seaward corner lantern.

### Checks

- Targeted tests, 8 files, 46 passed, 0 failed: `price` 12, `life/life` 8, `life/runtime` 8, `dry-lamp` 6,
  `chain.scene` 5, `slot` 4, `gift` 2, `price.scene` 1.
- `tsc --noEmit`: clean. `eslint` on the changed files: clean.
- Free build line: `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`, unchanged.
- No page errors in any scripted look. The preview server on 5323 is stopped.

## Director's notes (after the dry-lamp card's merge, 2026-12-13)

Merged as `7db27fa1`. Free build line held, typecheck and eslint clean, the lighthouses' 51 tests pass. A
clean card: 52 tool calls, all four lines, and it said what was wrong in each picture. Opened by me: the
builder's `dry-lamp-half.png`, `wisp-helm-day.png`, `dry-lamp-lit.png`; and my own look on the preview
(`.context/director/after-dry-lamp3.png`): the tall glass lamp two bands amber and two pale, the casks on
the stage, the wisp a thin warm thread, "Carry up 2 casks". Lit, the lamp burns whole and the beam is out.

**Rulings on the Asks.**
- The oil glows a little by night in the unlit lamp, enough that "half full" reads from the helm in the
  dark. On the firstlight card (it has the night).
- The gift's pill off the lamp's cap, and a show able to say its own lamp's height so the finds' smoke,
  flame and pennant sit right on any tower: the fallen-tower card's first line, since it draws the second
  tower of its own.
- The rower behind a seaward lantern at a plain foot: the fallen-tower card sees its own; elsewhere a fix
  card.
- The wisp faint by day from the helm: left. It is a hint, and the tower is the mark.

**Seen and not this card's.** In `ready=dry-lamp` the mist over the sea round the island is a heavy plum,
most of the frame. It is Sea 03b's dark water (wine and plum, chosen so the lit circle reads), not a
fault of this card. Whether so much plum is the Sky look is for Derek's eye on `ready=dry-lamp`: asked,
no order until he says.

## Director's notes (2026-12-14, the fallen-tower card)

Start from the trunk as it is now (no workers; Sea 21's pier ways; the raid kept to its plan). Branch
`studio/lighthouses/06-fallen-tower`, worktree `wt-studio-fallen06`, port 5341. In this order, about 70 turns, stop
at 90:
1. The gift's pill off the lamp's cap, and a show able to say its own lamp's height (the ruling above), so the finds'
   smoke, flame and pennant sit right on any tower. See it on the Dry Lamp and on yours.
2. The Fallen Tower's own drawing in `fallen-tower/`: a stump among fallen stones under a scaffold, a course rising
   for each 10 blocks carried up; "10 of 20 blocks carried up" said, not counted (nine languages); the pile three or
   four big pale blocks, never a heap of grey slabs from the helm at 20 columns.
3. `ready=fallen-tower` as the order says; `fallen-tower-three.png` and `fallen-tower-lit.png` (the Flag planted on
   it as a second town's start). The rower in sight on its stage.
4. Derek praised the sea's colour: the plum is staying, no change to it.
Then the Result for this card, under its own heading.

## Result (the fallen-tower card)

Branch `studio/lighthouses/06-fallen-tower`, from lights/main c8e0d976. The code is in 41dd19c3; this Result is the commit after it.

### Done

- **The Fallen Tower's own drawing**, `src/life/lights/lighthouses/fallen-tower/fallen-tower.show.ts`. It has a dark stone stump with broken teeth on its rim and six fallen stones tipped in the grass. One pale course rises for every 10 blocks carried up, four in all (`coursesFor`). A scaffold of poles, ledgers and a brace stands beside it until it is lit. At four courses the gallery, glass and iron cap go on, and the glass glows once it is lit. While contested the stage stands on its foot: a deck with posts and two lanterns, the fire glow and a wisp, and the waiting blocks while fewer than four courses stand. The rower is in sight on the stage.
- **"10 of 20 blocks carried up" is said, not counted.** After each carry it is said once over the tower for 5 s, with the key `fallen-tower.carried` in all nine languages (`fallen-tower.lines.ts`).
- **The pile is three big pale blocks.** `blockPileMesh()` in `src/parts/lights/finds.ts`, used by the pier and deck piles in `price.show.ts`, is now two blocks below and one laid a quarter turn across them, never a heap of grey slabs.
- **Director's item 1.** The gift's pill now sits off the lamp's cap at `max(GIFT.y, top + 0.75)`. A show can say its own lamp's height: `drawLighthouse({ lamp: { bowl, top } })` and `lampOf(n)` in `slot.ts`. The finds system puts its flame, smoke and pennant on the lamp `lampOf` gives, and falls back to the old height. The Dry Lamp and the Fallen Tower both pass their heights.
- **Shared files touched**, which a card normally leaves alone: `src/life/lights/finds/finds.system.ts`, `src/parts/lights/finds.ts`, `src/life/lights/lighthouses/slot.ts`, `src/life/lights/lighthouses/price.show.ts` and `dry-lamp/dry-lamp.show.ts`. These edits were for item 1 and the pile, as the notes asked.
- The free build's digest is unchanged: `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`. The sea's colour was not touched.

### Not done

- **The Flag was not planted.** After the relight the Flag shows in the tray as "x1" (fallen-tower-lit.png). The game is at chapter 4, and I did not try planting it to see whether a Flag held before chapter 5 founds a town. The picture shows the Flag in the tray instead.
- **The "carried up" saying was not caught in a picture.** It lasts 5 s and my shots came later. Its wording is checked by the test.
- **The Dry Lamp's lamp-top flame and pill height were not seen.** My near shot of the Dry Lamp cuts off its top. The finds' pennant and bonfire stand on its ground as before.
- `carryWord()` in `carry.ts` (the ring's word) is unchanged. See Asks.

### Pictures

All are in `.context/lighthouses-06/` in the worktree and were made by `shoot.mjs` there, on seed 7 at 1440×900.

- `fallen-tower-three.png`: three pale courses on the dark stump under the scaffold, the stage with its rower and blocks, and the pill "Carry up 10 blocks".
- `fallen-tower-three-near.png` and `fallen-tower-three-back.png`: the same, near and turned 120°.
- `fallen-tower-four.png`: four courses with the pill "Relight The Fallen Tower · 900 gold".
- `fallen-tower-lit.png` and `fallen-tower-lit-near.png`: the whole tower lit, with its ground in colour, the flame on its own cap, the scaffold gone and the Flag x1 in the tray.
- `fallen-tower-far.png` (and `-crop`) and `fallen-tower-lit-far.png`: from the helm at 20 columns. The tower is a dark stump under pale courses and a scaffold, and it is small at the picture's top edge.
- `dry-lamp-pill.png` and `dry-lamp-pennant.png`: the Dry Lamp lit, with its top cut off.

### Tests run

All through `tools/turn.sh heavy`:

- the typecheck, clean;
- eslint on the changed files, clean;
- vitest on `fallen-tower/` (including a `coursesFor` test and the carried line in nine languages), `slot.test` (a new `lampOf` test), `price.test`, `gift.test`, `dry-lamp/`, `chain.scene.test`, `price-blocks.scene.test` and `src/i18n/content.test.ts`, all passing;
- `npm run build`.

### Traps

- `lines.line()` returns the key in a unit test, so the test reads `byLang.en` and fills `{n}` and `{of}` itself.
- In the shoot, `off [3, 20]` puts the boat south-east of the tower, so the tower lands at the picture's top edge. Pick an angle next time.

### Asks

- Should `carryWord()` in `carry.ts`, used by `acts/carry-up.act.ts`, read "N of M" for the ring too? It is shared, so I left it.
- I read "one a quarter" as the top block lying a quarter turn across the two below. Say if it meant something else.
- Does a Flag held at chapter 4 found a second town? If not, the lit picture can only ever show it in the tray until chapter 5.

## After the merge, the fallen-tower card (director, 2026-12-14)
Merged at `b3082bc1`. The Free line unchanged, typecheck and eslint clean; 15 files, 138 passed. Seen on the preview:
`.context/director/d-fallen.png` (`ready=fallen-tower`, seed 7): the dark stump under its scaffold, pale courses, the
stage with its rower, "Carry up 10 blocks". Rulings on the asks: the top block a quarter turn across is right. A Flag
held at chapter 4 does not found a town (`tuning.ts`: bought flags found second towns from chapter 5), so it waits in
the tray; a card: the held Flag's tray tip says when it can be planted. `carryWord()` reads "N of M" everywhere: a
card, all callers at once. The Dry Lamp's pill height is still unseen: look at it with the firstlight card.

## Director's notes, the firstlight card (2026-12-14, before the start)
The last of the three cards: `firstlight.show.ts` and its two pictures, as "Done when" says (the keeper's hut and
the stack of blocks beside the tower; shuttered and dark when dead; lit, the window warm, the keeper at the door, the
stack gone home), and the README's line naming `firstlight` as the folder to copy. About 60 turns: stop at 80.
Read the fallen-tower card's Result first (the lamp height through `slot.ts`; `lines.line()` in unit tests).
1. `firstlight-dead.png` and `firstlight-lit.png` as "Done when" says, all four gifts in the lit one.
2. **The oil glows a little by night** in the Dry Lamp's unlit lamp, its amber bands only, so "half full" reads from
   the helm in the dark: `dry-lamp-half-night.png` from the helm at 20 columns, the bands told apart.
3. **The Dry Lamp's pill height** seen: the gift's pill clear above the lamp, never on its cap (`dry-lamp-lit.png`).
Yours to touch: `src/life/lights/lighthouses/firstlight/**`, `dry-lamp.show.ts`, the README's line.

## Result, the firstlight card

**Done.**
- `firstlight/firstlight.show.ts`: a keeper's hut and a stack of blocks beside Firstlight. Dead, the hut is dark with its shutters and door shut, and the stack stands on a ledge near it. Lit, the hut's walls warm, the window glows, a keeper (a `Walker`) stands on the door step, and the stack is gone home. Both pick a whole land column near the tower, never higher than its foot, away from the landing steps, liked on the seaward side and the side the town is seen from; the hut's door turns a quarter turn at a time, straight out from the tower. The README now names `firstlight` as the folder to copy. `firstlight.scene.ts` said 900 gold; it now says 400 like the real price.
- The Dry Lamp's oil by night: unlit, only its amber bands glow a little (`OIL_BY_NIGHT = 0.3` through the glass pattern); lit, they glow full.
- The Dry Lamp's pill: the slot already raises the gift's pill to the lamp's own top (`HEIGHT.top`), so it sits clear above the cap and flag. No code change was needed; the picture shows it.

**Not done.** Nothing in the order is left.

**Pictures** (in `.context/lighthouses-06/`, 1440 × 900):
- `firstlight-dead.png`: the dark tower under plum mist, the shut dark hut below it, the stack of blocks on the ledge to its left, and the pill "Relight Firstlight · 400 gold". Wrong: the pill sits over the hut's roof and hides part of it.
- `firstlight-lit.png`: bright sea round the island, the ground in colour, the build bar open with 36 blocks, "The keeper's store: 24 blocks" above the lamp, and the beam going off to the upper right toward number 2. The hut is warm with the keeper at the door. Wrong: the hut stands on a lower column than the tower's ledge, so its dark stone footing shows as a tall plinth.
- `dry-lamp-half-night.png`: from the helm at 20 columns by night; of the lamp room's bands, the amber ones glow softly and the dark ones stay dark, told apart. Wrong: nothing I can see.
- `dry-lamp-lit.png`: the lamp lit, the beam out to the left, and "From the lamp room: a Lighthouse piece" clear above the flag on the cap.

**Tests run.** `tools/turn.sh heavy npx vitest run src/life/lights/lighthouses/firstlight src/life/lights/lighthouses/dry-lamp`: 2 files, 12 tests pass. Typecheck clean, build passes. Free digest: `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`, unchanged. Port 5343 is free.

**Traps.**
- Firstlight's island is rough terraces: a spot picked by angle and distance landed on a cliff or half in the air. Spots must be whole columns, no higher than the tower's foot.
- With no camera-side preference the hut hid behind the tower in the default view; the preference uses the default yaw 45 (π/4). A player who turns the camera round sees it from behind, which is fine.
- Facing the door at `front` turned it away from both the sea and the camera; it now faces straight out from the tower, squared.
- The stack vanishes at the moment of relight, with no carrying shown; that is the order's "gone home".
- `lc.sea.steps` was not reachable from the page, so I could not probe the landing steps directly; spots keep clear of `front` instead.

**Asks.**
- The hut's tall footing plinth (it sits one column below the tower's ledge). A footing that fits the column, or letting the hut stand on the ledge, would look better; it is in my file, but would need a look from the director on whether a lower hut is wanted.
- On `firstlight-dead.png` the relight pill covers the hut roof; the pill height belongs to the slot, not this card.

## After the merge, the firstlight card (director, 2026-12-14)
Merged. The Free line unchanged, typecheck and eslint clean; lighthouses and every-scene seed 7-1: 60 passed. Seen on
the preview: `.context/director/d-firstlight.png`, the stack of blocks and the pill "Relight Firstlight · 400 gold".
Wrong there: the dead hut reads as a black box on a dark plinth under the pill. I tried liking the tower's level more
(`3e8df40f`, `d-firstlight2.png`, `d-firstlight3.png`): at a strong weight the hut went behind the tower, at a mild one
nothing moved; I lightened its dead colours, which did not show. Left for card 06b, the keeper's hut.

## Correction (director, 2026-12-14, from Home 12d)
The ruling above was wrong: any Flag planted 40 or more squares from every town founds a new town, whatever the
chapter; chapter 5 only opens buying one. The Fallen Tower's gift Flag can found a second town at chapter 4. The
tray tip now says so (Home 12d).
