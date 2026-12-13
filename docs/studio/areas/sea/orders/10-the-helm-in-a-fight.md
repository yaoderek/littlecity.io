# 10 the helm in a fight            (core)
Model: Fable   Branch: studio/sea/10-the-helm-in-a-fight   From: lights/main with 03c and Fighting 02b merged
Starts: when a browser is free, after 03c. Not beside 03b (the same files). Before Fighting 05b. Browser: yes.

## What the player gets
When something wears her ring she can see it. The view from the helm opens to take in the foe and her own
ship together, and holds them both through a hard turn; the ring lies on the water round the foe, not
across her, so a hit is seen to land.

## What the director saw (the trunk's preview, `.context/director/gun-1-helm.png` and `gun-4-third.png` in
`wt-lights`; Fighting 02b's pictures in `wt-studio-gunseen/.context/fighting-02b/`)
- `ready=gun`: the helm is taken and the hulk, 9 columns off her beam, lies half off the right edge of the
  screen. She is sunk at the edge. Fighting 02b: "the largest thing wrong with how the gun plays today".
- `1-ring-wide.png`: the ring is a bright band lying across a hulk 160 px long; the hole a hit tears is
  under it.
- The keys line ("W and S: forward and back…") stands solid at the bottom of every helm picture, minutes in.
- The gun's smoke is a cloud as big as her bow, still there four seconds after the shot.

## Done when
Seen in the built game at 1440 × 900, and the first also at 1024 × 700, pictures in `.context/sea-10/`:
- **The view takes in the foe.** While anything wears the ring, her ship and the foe are both wholly on
  screen, each at least 120 px in from every edge and clear of "Leave" and the bottom line, on any heading:
  foe ahead, astern, on either beam, at 9 columns and at the gun's full reach, and through a hard turn held
  ten seconds. The view eases there over about a second and eases back when the ring is gone: no snap, no
  jump of angle (Derek hates a snapping view). Her own drag to look round still wins while she drags and for
  two seconds after. With nothing in the ring the helm's view is exactly as it is today.
  `10-ahead.png`, `-astern.png`, `-beam-port.png`, `-beam-starboard.png`, `-turn-1..3.png`, `-reach.png`.
- **The ring lies round her, not across her.** A thin pencil ring on the water, sized to the foe it is on
  (a hulk, a longship, a sloop, a galleon: the foe says its length), never drawn over the hull; a hole in a
  hulk at 9 columns is seen in a still picture. The ring takes a size that changes each frame (Fighting's
  rings draw tight and open on a hard turn). `10-ring-hulk.png`, `10-ring-sloop.png` (`ready=duel`).
- **Two foes.** In `ready=duel` with the sloop armed: the one the ring is on is the one the view holds; if
  the rules say a second foe is firing at her, it is on screen too or a mark at the screen's edge points to
  it. `10-duel.png`.
- **A show can speak.** A `*.show.ts` can say a line the way an act does (the sea's own pill over a place on
  the water, wholly on screen), and can ask whether the sea's pills are hidden. Fighting 02b's own stand-in
  for this is replaced by it. A show is told where the pier lies beside her berth (the seaward side), so
  the gun's tag need not guess.
- **A crippled ship limps.** Sailing reads `ctx.craftPace?.(craft)`: a ship with "No gun" makes a third of
  her pace under any helm (Fighting 05a's ask). A test.
- **The keys line is said once.** It shows at her first helm of a session and goes after her first ten
  seconds under way; never again that session. `10-keys-gone.png`.
- **The smoke is a puff.** Half today's size, gone in a second and a half, warm cream as now. `10-smoke.png`.
- Frame cost at the helm in `ready=gun` through three shots no worse than 02b's (life mean 1.2 ms).
- Targeted tests (`src/life/lights/sea`, `src/life/lights/fighting`), typecheck and eslint on your files,
  the Free build line unchanged.

## Yours to touch
`src/life/lights/sea/**` (the helm's view, the ring, the pills, `acts/act.ts`; in `acts/gun.show.ts` only
the smoke and the stand-in for a show's line), the one read of `craftPace` in `src/empire/voyage/sailing.ts`.
Not the gun's or the duel's rules, not `src/life/lights/fighting/**` beyond reading a foe's length.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/sea.md` above its Log. Fighting 02b's Result and Asks
(`docs/studio/areas/fighting/orders/02b-the-ships-gun-seen.md`), Fighting 05a's Result (armed foes, the
crippled ship), Platform 07's Result (`atHelm()`, nothing over the sea at the helm).

## Not in this order
The duel's drawing (Fighting 05b). The dark water, whitecaps and mist (03b). A taken ship's berth (06b).
Sound. If at turn 110 the foe is not on screen on all four bearings in pictures, stop the rest and finish that.

## Result   (the builder fills this in, then stops)
Built 2026-12-13 on `studio/sea/10-the-helm-in-a-fight`. Pictures are in `.context/sea-10/` of the worktree
`wt-studio-helm`, taken from the built game on the last code commit by `.context/sea-10/shoot.mjs`.

**Done**
- **The view takes in the foe.** `fight-view.ts`: while a foe wears the ring at the helm the eye keeps the
  helm's own turn and lens, tilts no flatter than 40 degrees down and stands back just far enough for her and
  the foe to lie 120 px inside the screen less "Leave" and the bottom line; never nearer than the helm's own
  eye. It eases there over about 1.1 s and back, holds 1.2 s after the ring goes, and gives way to her drag
  while she drags and for two seconds after. Measured in the built game at 1440 × 900 and 1024 × 700: the
  least either was inside the screen, on four bearings at 9 columns, at full reach on the beam, ahead and
  astern, and over a ten-second hard turn, was 140 px on both screens. `10-ahead.png`, `10-astern.png`,
  `10-beam-port.png`, `10-beam-starboard.png`, `10-reach.png`, `10-reach-ahead.png`, `10-reach-astern.png`,
  `10-turn-1.png` to `10-turn-3.png`, each also as `-1024.png`; the easing in `10-ease-1.png` to `-3.png`.
  Tests in `fight-view.test.ts`: nothing held hands the helm's eye back untouched; 120 px on every bearing on
  both screens; no frame of the easing moves the eye far or turns it; her drag wins; the ten-second turn.
- **The ring lies round the foe.** A thin pencil line on the water, an oval as long as the foe and clear of
  its ends, hidden where the hull stands before it, still drawing tight and opening with the gun.
  `10-ring-wide.png`, `10-ring-tight.png`, `10-ring-hulk.png` (the hole in the hulk is seen, with "A hit!"),
  `10-ring-opening.png`, `10-ring-sloop.png` (`ready=duel`), `10-ring-gun-chase.png`, `10-ring-gun-swivel.png`.
- **Two foes.** The ringed foe is the one held. A second foe whose aim is on her (the duel's `ring(id)`) is
  taken into the view while it is within 16 columns, kept to 18 and through 4 s of not bearing so the view
  does not pump; one that fires from out of the view gets a small arrow at the screen's edge. `10-duel.png`
  (one sloop), `10-duel-two.png` (a new prepared scene of Sea's, `ready=duel-two`: her 182 px inside, the
  sloops 140 and 214), `10-duel-mark.png` (she drags to look round, the arrow points astern). Tests: the
  "two foes" group in `fight-view.test.ts`, and `duel-two` in `scenes.test.ts`.
- **A show can speak.** `show.say(line)` and `sayAtSea(line)` put a line in the sea's own pill over a place
  on the water, kept wholly on screen and clear of "Leave" and the bottom line; `show.hidden()` says whether
  the sea's pills are away; `show.pier` gives the pier by her berth and its seaward side. The gun's own
  stand-in (`SeaWord`'s element and placing) is gone: the class is now three lines that call `sayAtSea`, kept
  only because `hulk.show.ts` constructs it. The gun's price tag stands on the seaward side
  (`10-pier-tag.png`, `ready=fitout`). "A hit!" over the hulk at the helm: `10-smoke-1s.png`.
- **A crippled ship limps.** `Boat.pace` is read once in sailing's `tick`; the sea's shell sets it each frame
  from the duel's `craftPace(craft)`. `limp.test.ts` (3 tests): a third of her pace, a shipyard ship's too,
  and four hits on her hull give "No gun" and a third.
- **The keys line is said once.** Shown at her first helm of a session, gone after ten seconds under way (or
  when that first helm is left), never again that session. Measured: on at the first helm and at 6 s under
  way, off past ten seconds and at the second helm. `10-keys-shown.png`, `10-keys-gone.png`,
  `10-keys-second-helm.png`.
- **The smoke is a puff.** Half the size, gone in 1.5 s, the same warm cream. `10-smoke.png` (a third of a
  second after the shot), `10-smoke-1s.png`, `10-smoke-gone.png`.
- **Frame cost** at the helm in `ready=gun`, the 240 frames round each of three shots (`__lc.costs()`): life
  mean 1.03, 1.04 and 1.04 ms (02b's: 1.2), worst 1.9, 2.8 and 4.5 ms; drawing mean 0.52 to 0.55 ms.
- The gun's section of `acts/README.md` is brought up to 08a, with what a target may say and what a show may ask.

**Not done, or not as the order words it**
- The sloop is not drawn yet (Fighting 05b), so in `duel`, `duel-two`, `gun-chase` and `gun-swivel` the ring
  lies round empty water. The view and the ring are right for where the sloop is; they have not been seen
  against its hull.
- No foe says a length today (`Foe` has `r` only), so the ring's length is the foe's radius × 4.3 (`FOE_LONG`
  in `gun.act.ts`), which fits the hulk. A longship or a galleon will want its own number.
- Sailing has no `ctx` (voyage calls `stepBoat` with the boat alone), so the read is `boat.pace`, filled by
  the sea's shell from `craftPace`, not `ctx.craftPace?.(craft)` inside sailing. It is not saved.
- The crippled pace is proven by test only; it was not seen in the browser (nothing in a prepared scene
  wounds her four times).
- The pier's rules (`pier.ts`, `offPier`) hold her berth and a distance, not a side, so the seaward side is
  worked out in the sea's shell from the dock or shore column nearest her berth.
- In `gun.show.ts` I touched, beyond the smoke and the stand-in, the price tag's side and its hiding (two
  reads of the show), since the order asks that the tag need not guess.
- A firing sloop is nearly always inside the view (it fires within 10 columns, the view takes in 16), so the
  arrow shows mostly while she drags to look round or while the view eases.

**Tests run**: `src/life/lights/sea` and `src/life/lights/fighting`, 49 files, 315 passed and 1 todo;
`src/empire/voyage`, 2 files, 37 passed. Typecheck clean; eslint clean on `src/life/lights/sea` and
`src/empire/voyage/sailing.ts`. Free build line: `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.

**Traps**
- `host.hidden()` is true at the helm (the bar is put away during a job). Anything the sea shows at the helm
  must not be hidden by it; the first build of the show's lines and the arrow never appeared for this reason.
- The fight view is set after the helm's own eye each frame (`sea.frame`), before the shows; a show that
  projects with the sea's eye gets the fight view.
- The saved `seaKeys` field is no longer read or written; the keys line is a thing of the session.
- A test that wants `contentOf(e, sloop)` must `await loadContentRules()` first.
- `shoot.mjs` wants the built game on port 5318; the server is stopped.

**Asks**
- Fighting: let a foe say its drawn length (`long`, in columns; a beam and a height would let the ring hide
  better behind a tall hull). `gun.act.ts` already passes `long` on when it is there.
- Fighting 05b: when the sloop is drawn, look at `10-ring-sloop.png` again; `FOE_LONG` may want changing.
- Fighting: `hulk.show.ts` still constructs `SeaWord`; it can call `sayAtSea` and the class can go.
- Platform or Fighting: if the pier's rules come to hold the seaward side, `show.pier` should read it from
  there and the shell's own search (`layPier` in `start.ts`) can go.
- Fighting: a prepared scene that leaves her with "No gun" would let the limp be seen.

## Director's notes (2026-12-13, before the start)
- Merged since this was written: Sea 03d (her berth is on open water, `homeBerth(st, seed)`), Fighting 02c
  (`offPier`: the pier's seaward side is already known to the rules; a show is told it from there), 06a
  (fleet command), 08a (weapons found by name in `src/life/lights/fighting/guns/`; `gun.rules.ts` exports
  the same names; the act uses the word of the gun that fires). The ring must take any fitted gun's reach
  and arc (the bow chaser bears ahead, the swivel all round to 5): scenes `gun-chase`, `gun-swivel`.
- The gun's section of `src/life/lights/sea/acts/README.md` is out of date after 08a: bring it up.
- A foe says its length: `src/life/lights/fighting/foes/` (05a) and the raiders' folders (07a: a red
  longship, a skiff). Read it, do not write it.
- Pictures of the gun today: `.context/director/gun-*.png` in `wt-lights`.
- Home 04b has merged: the storm film is a second caller of `setAtHelm` (true from its start to the
  hand-over, never while a helm is held). Leave `at-helm.ts` a plain switch.
- Platform 08 runs beside you in the bar, `src/app/ready/**` (`chains`, `town`) and four lines of
  `main.ts`; Fighting 09a in `src/empire/lights/fighting/**`. Neither is yours.

## Director's notes (after the merge)
- Merged as it stands (`b7669816`). Seen by me on the preview at the helm in `ready=gun`: her ship and the
  burnt longship both well inside the screen, the thin ring round the hulk's hull, the "Fire" chip on it,
  the keys' line once. The agent's own pictures of the four bearings, the turn and the reach were opened too.
- Not seen by anyone: the limp (no scene leaves her with "No gun"), and the ring round a sloop (no sloop
  is drawn, so in `duel`, `duel-two`, `gun-chase` and `gun-swivel` the ring lies round empty water).
  Both go to Fighting 05b, which draws the sloop: it looks at `FOE_LONG` again on the drawn hull, lets a
  foe say its `long`, moves `hulk.show.ts` to `sayAtSea`, and makes a scene that ends in "No gun".
- `show.pier` reading the seaward side from the rules is not ordered: the shell's own search stays until
  something else needs it.
- For whoever shows a thing at a helm: `host.hidden()` is true there. Nothing the sea shows at a helm may
  be gated on it.
- No link to Derek for `duel-two` until the sloop is drawn. `ready=gun` may go to him now.
