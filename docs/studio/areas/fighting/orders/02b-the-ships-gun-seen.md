# 02b the ship's gun, seen            (core)
Model: Fable   Branch: studio/fighting/02b-the-ships-gun-seen   From: lights/main with 02a merged
Starts: when 02a has merged. Browser: yes (one of the studio's two). May run beside any order with none.

## What the player gets
She fits a gun at the pier, sails out, brings her side to a burnt longship adrift, watches the ring draw
tight on it, and clicks: smoke at her rail, a ball in the air, a hole in the hulk or a splash beside it.
Three hits and the hulk goes down and leaves its timber.

## Done when
- **`src/life/lights/sea/acts/gun.show.ts`** (a `defineSystem`) draws, from 02a's rules and nothing else:
  the gun on her deck, turned to the foe that wears the ring; at a shot a puff of warm smoke at her rail, the
  ball on a low arc for its 0.9 s, then a splash (a miss) or splinters and a hole in the foe (a hit); two of
  the crew reloading at the gun for the 3.6 s, standing clear when it is loaded. No bar, no number, no timer.
- **The ring** is Sea's own, drawn by Sea's code from the act's `r`: check in the built game that it is seen
  to draw tight in two seconds and to open on a hard turn. If Sea's ring cannot show a changing size, do the
  least that makes it so and say what in the Result (it is an Ask of Sea, not a new ring of ours).
- **The view at the helm stays Sea's**: behind and above her. Nothing looks along the barrel.
- **The gun is fitted at the pier**: one pill beside Sea's kit pills, "Gun · 250 gold", the shared pill, the
  same size as "Spyglass · 80 gold"; bought, it is gone and the gun stands on her deck. Lay the pills so
  none covers a ship or another pill at 1440 × 900 (today the kit pills lie over the ships at the pier).
- **`src/life/lights/fighting/foes/hulk/hulk.show.ts`**: the burnt longship adrift, black ribs and a stump
  of mast, told from a live longship and from Sea's wrecks at 20 columns; each hit shows on her (a hole, then
  a list, then she goes down by the bow in 3 s); her timber floats where she sank until it is taken aboard.
- **Words**: 02a's lines, shown the way Sea's acts show theirs. "A hit!" and "Short" are said once by the
  first shot of each kind in a voyage and then left to the splash and the splinters.
- **Pictures** from the built game, scene `gun` (1440 × 900, 1x), in `.context/02b/`: (1) the ring wide on
  the hulk as her side comes round; (2) the ring tight; (3) the ball in the air with smoke at her rail;
  (4) a hit showing on the hulk; (5) the pier with the "Gun · 250 gold" pill clear of the ships. Look at each
  before you list it.
- Targeted tests pass (`src/life/lights/sea/acts`, `src/life/lights/fighting`), typecheck and eslint clean
  on your files, the Free build line unchanged.

## Yours to touch
New: `src/life/lights/sea/acts/gun.show.ts`, `src/life/lights/fighting/foes/hulk/hulk.show.ts`, a css file
beside either if needed. `gun.rules.ts` and `gun.act.ts` only to give the drawing what it lacks.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/fighting.md` above the rule. Order 02a's Result.
`src/life/lights/sea/acts/net.show.ts` and `src/life/lights/sea/kit.show.ts` (an act's drawing; the pier's pills).

## Not in this order
The town's Cannon and its view (04b). A foe that fires back (05b). Sound beyond one shot and one splash.

## Director's notes (2026-12-13, after 02a merged at `14a39691`)
- Read 02a's Result first: the names, and two traps (the gun knows where she is only while the act tells
  it; a hulk appears only once the rules have been told where she is).
- `fit()` does not check where she lies: offer "Gun · 250 gold" only at the home pier.
- Yours to draw: the balls, the falls ("A hit!", "Short"), the hulk and her "Sunk" line. Scene `ready=gun`
  opens today with nothing of the hulk drawn.
- The act casts to read which craft is at the helm: add `craft` to `ActWorld['voyage']` (one line of
  Sea's, yours for this order) and drop the cast.

## Result   (the builder fills this in, then stops)
Built on `studio/fighting/02b-the-ships-gun-seen` in four commits: `d45ec061` (the gun seen), `0ee499ab` (the hulk
seen), `e6909f61` (the gun fitted at the home pier), and one small one after the pictures (a word over the sea
stays on the screen). Every picture is from the built game at 1440 × 900, in `.context/fighting-02b/` of the
worktree (the brief's folder, not `.context/02b/`), and I looked at each. Pictures 0 to 9 were taken on
`e6909f61`; `0b-name.png` on the commit after it, which changes nothing else.

**Point by point**

- *The gun, the shot, the reload: done.* `0-open.png` and `4c-loaded.png`: the gun is a short dark barrel on a
  wooden bed across her deck, turned to the hulk, with the crew standing clear. `3-ball.png`: 0.28 s after the
  shot a warm cream puff stands at her starboard rail and the ball is a dark dot with a short pencil trail a
  third of the way to the hulk, on a low arc. `4a-hit-splinters.png`: at the fall, pale splinters fly from the
  hulk's waist and "A hit!" stands over her. `4-hit.png`: two of the crew bend to the gun. No bar, number or
  timer is drawn; the dashed "Loading" pill over the foe in that picture is the act's own word from 02a, shown
  by Sea. Weak: the smoke is a large cloud, as big as her bow, and still stands at her rail two seconds after
  the shot (`7-sinking-1.png`), which may be too much for one small gun; the gun is small (about 40 px) from the helm's height and reads as a dark bar more than
  a gun; the two at the gun bend and straighten, they do not carry a ball or a rammer; a miss ("Short" and its
  splash) is in no picture, because every shot at the hulk from 9 columns hits once the ring is tight (the
  splash itself is seen at the sinking, `7-sinking-1.png`).
- *The ring: Sea's own, unchanged, and it does show a changing size.* Measured on the page: 221 px wide as her
  side comes round on a hard turn (`1-ring-wide.png`), 119 px after 0.6 s held steady, 55 px from 1.2 s on
  (`2-ring-tight.png`); on a hard turn back 58, 87, 179, 318, 684 px over 2 s (`2b-ring-opening.png`). Weak: on
  the hard turn the hulk slides to the right edge of the screen and the opened ring runs off it; the tight
  ring, cream and dashed, lies across the hulk's waist exactly where a hit shows.
- *The view at the helm: Sea's, untouched.* Every picture is from behind and above. Nothing looks along the barrel.
- *The gun at the pier: done.* `5-pier.png` (scene `fitout`): "Gun · 250 gold" in the kit's own pill, 26 px
  high like "Spyglass · 80 gold", stands off her seaward rail over open water; the three kit pills fly from
  their stalks to the side away from her. Boxes measured: Lamp oil x 496–630 y 406–432, Spyglass x 532–670
  y 459–485, Grapnel x 579–709 y 512–538, Gun x 754–868 y 401–427: none over her, none over another. It is
  offered only while she lies at her home berth, mended, nobody at the helm, no gun yet. `5b-gun-bought.png`:
  pressed, gold 404 → 155, the pill is gone and the gun stands on her deck. Pressed without the gold it
  shakes (the kit's own shake) and "Not enough gold" stands over her for 2 s: seen in a working picture, not
  in the final set. Weak: the Grapnel pill's top edge comes within about 2 px of the line of her stern; the
  gun's pill does not hide when the host hides the sea's pills (a show cannot ask); in a session where no
  crate was ever seen it flies away from where the wreck lay, which may not be the seaward side.
- *The hulk: done, with one weak part.* `1-ring-wide.png`, `2-ring-tight.png`: a long low black hull, bare
  ribs standing above the rail, a stump of mast, no sail, no crew, thin wisps of smoke: not mistaken for a
  live longship or for Sea's wrecks (which lie on a beach). `6-hole-1.png`: the first hit tears a pale hole
  with broken planks in her side and breaks a rib short. `6-hole-2.png`: the second lists her. `6-hit-3.png`,
  `7-sinking-1.png`, `7-sinking-2.png`: the third sends her down by the bow in 3 s with a splash, and "Sunk:
  4 blocks of her timber" stands over the place. `8-timber.png`: three timbers float there.
  `9-to-the-timber-2.png`: she sails up beside them. Weak: at 9 columns the hulk is about 160 px long, so the
  hole is small, and in `4-hit.png` the pale hole and Sea's pale ring blur into each other; the wisps read a
  little as blobs; **the timber being taken aboard is in no picture** (in `-3` it is at the screen's edge, in
  `-4` and `-5` it is gone, and I did not catch the moment between); the blocks are 16 from the sinking on,
  because 02a's rules pay at the sinking, so taking the timber aboard changes nothing but the drawing. I did
  not take a picture at 20 columns: the telling-apart is judged at 9.
- *Words: done.* 02a's lines through `gun.lines.ts` and `hulk.lines.ts`, nine languages. "A hit!" and "Short"
  once each a voyage (`4a-hit-splinters.png`), then left to the splinters and the splash. The hulk's name, "A
  burnt longship, adrift", is said once for 4 s when she first comes in reach (`0b-name.png`); it ran off the
  right edge of the screen until the last commit, which keeps any word over the sea wholly on the screen.
  Sea's acts say their lines through the host's `tell`, which a show cannot reach, so these stand in Sea's
  pill over the place on the water instead. The price line `gun.price` is new, in nine languages.
- *Checks.* `npx vitest run --project unit src/life/lights/sea/acts src/life/lights/fighting`: 3 files, 24
  tests passed (run again after the last change). `src/life/lights/sea/scenes.test.ts`: 1 file, 4 passed.
  Typecheck clean; eslint clean on `gun.show.ts`, `hulk.show.ts`, `start.ts`. The Free build line prints
  78d81893f0ac28b8e2fbbaa8dc179c134e945fb1.

**Frame cost at the helm with the gun firing** (`__lc.costs()`, 240 frames, built copy, a loaded Mac): through
the first shot and its fall, life mean 1.22 ms and worst 2.6 ms, drawing mean 0.58 ms and worst 1.5 ms; through
the reload, life mean 1.04 and worst 3.9, drawing mean 0.49 and worst 0.9. Everything a shot or a hit draws is
made when the gun is first drawn on deck, so no first shot costs a long frame (it cost 135 ms before). **One
long frame remains at the sinking**: 47 to 84 ms of life, once, in each run. My drawings are all made ahead by
then; I did not find the cause (the rules paying the blocks, or something of the world's drawn for the first
time). It is one hitch at the moment she goes under, not a stutter.

**What I changed outside my two new files**

- `gun.rules.ts`: nothing.
- `gun.act.ts`: one line. `craftOf` reads `w.voyage.craft` without the cast (the director's note).
- Sea's `acts/act.ts`: one line. `'craft'` added to `ActWorld['voyage']` (the director's note).
- Sea's `start.ts`, in the kit tags' loop only: each tag now flies from its stalk to the side away from the
  boat (`--fly`), and the test for standing over another tag uses the flown place.
- Sea's `sea.css`: `.lc-sea-tag` takes `margin-left: var(--fly)`, and its tail and stalk stay on the crate.
- `gun.show.ts` exports `Fx`, `splashAt`, `splintersAt` and `SeaWord`, which `hulk.show.ts` uses. 05b and
  04b can draw their shot from the same.

**Asks**

- Sea: the helm's view should take in the foe that wears the ring. A foe abeam at 9 columns sits at the right
  edge of a 1440 screen (`0b-name.png`), and on a hard turn leaves it. This is the largest thing wrong with
  how the gun plays today.
- Sea: the ring over a small foe hides what a hit shows. A thinner ring, or one drawn on the water round her
  and not across her, would let the hole be seen.
- Sea: a way for a show to say a line the way the acts do (`tell`), and to know the sea's pills are hidden.
- Sea: where the pier lies beside her berth (`SeaShow` has no such thing), so the gun's pill need not guess
  the seaward side from the crates.
- Fighting rules: `fit()` still does not check where she lies; only the show keeps it to the home pier.
- Fighting rules: say whether the timber's blocks are paid at the sinking (today) or when taken aboard.

**Not done, said plainly**

- No sound: not the one shot, not the one splash.
- No picture of a miss, of the timber being taken aboard, of "Not enough gold", or of the hulk at 20 columns.
- The long frame at the sinking.

**Traps for the next builder**

- A drawing's first use (a new mesh in the pool) costs a long frame. Spawn it hidden ahead (`Fx.warm`).
- Keys pressed in the first 2.5 s after `__lc.sea.takeHelm()` do not all register in a script.
- `__lc.lights.gold` cannot be set from a script; to test "not the gold" buy the three kit crates first.
- The marks on the sea in the pictures are not the gun's: the white ones are the world's gulls, and the thin
  dark strokes tapering at both ends are Sea's wind streaks (`boat.system.ts`). A streak near the ball's path
  can be taken for the ball's trail (`4a-hit-splinters.png`, `7-sinking-1.png`).

## Director's notes (2026-12-13, after the merge)
- Seen by me in the built preview on the new landing (`.context/director/gun-*.png`, `trunk-fitout.png` in
  `wt-lights`): "Fire" on the hulk, the shot, "A hit!", three hits, "Sunk: 4 blocks of her timber", no page
  errors. At the pier "Gun · 250 gold" stands off her rail over open water, clear of the kit's three tags.
- **Not sent to Derek yet.** On the trunk's `ready=gun` the hulk lies half off the right edge of the screen
  from the moment the helm is taken (`gun-1-helm.png`), and the sinking happens at the edge. The gun cannot
  be judged until the helm's view takes in the foe: Sea order 10, the helm in a fight, which also takes the
  ring that lies across a small foe, a show's own line, and where the pier lies.
- The smoke is as big as her bow and still there four seconds on (`gun-4-third.png`): half the size and gone
  in a second and a half. Sea 10 takes it (one place in `gun.show.ts`).
- Ruled: her timber is paid when it is taken aboard, not at the sinking. The line at the sinking says the
  timber floats; the Blocks fly when she comes alongside. Left alone it sinks after two minutes. Fighting
  fix 02c, with `fit()` and `mendHull` refusing anywhere but her own pier.
- The long frame at the sinking (47 to 84 ms) goes on Platform's list of stalls. Sound is Phase 5.
