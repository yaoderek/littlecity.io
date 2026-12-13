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
