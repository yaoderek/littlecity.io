# 05b one ship against one ship, seen            (core)
Model: Fable   Branch: studio/fighting/05b-the-duel-seen   From: lights/main with 02b and 05a merged
Starts: when 02b and 05a have merged. Browser: yes (one of the studio's two).

## What the player gets
A black-sailed sloop comes out at her. She sees its ring close round her own ship and throws the helm over;
she brings her side round, waits for her ring to draw tight, and fires. Holes show in both ships. At the
sloop's fourth it drops its flag, and she lays alongside and takes it.

## Done when
- **`duel.show.ts`** draws, from 05a's rules only: the foe's ring round her ship on the water, in the
  foe's colour (her own ring keeps Sea's), wide to tight, opening when she turns hard; smoke at the foe's
  rail, its ball in the air, a splash or a hit on her; her hits as holes and a torn sail, one more at each;
  crippled: sail down, gun crew sitting, oars out.
- **`sloop.show.ts`**: the wreckers' sloop, black sail, a lantern at her stern, told at 20 columns from a
  longship, a cog and the hulk; her hits shown; struck: sail and flag down, lying still.
- **Grapnels**: lines in the air from the foe to her for the 6 s, and the paper line "Grapnels! Turn
  away." once; cut, they fall in the water.
- **Words** on the shared paper card, once each a fight: "She strikes her flag.", "No sail, no gun: home
  to be mended.", "They are aboard: {n} gold gone." The pill "Mend her · 2 blocks" at her own pier when
  she ties up crippled, the shared pill.
- **No raid while she fights**: `holdRaids('helm', …)` while a helm is taken, `holdRaids('fight', …)` from
  a foe's first shot to the fight's end.
- **Played by hand, and timed.** Scene `duel`, three times: fight it as a player would. Give for each: how
  long, hits given and taken, whether the turn spoiled a shot you saw coming. A fight should take 60 to 120 s
  and be winnable two times in three by someone who has read only the screen; if not, change `DUEL`'s
  `lay` or `wait` (nothing else) and say the numbers.
- **Pictures** (1440 × 900, 1x) in `.context/05b/`: (1) both rings on the water, hers on the sloop and
  the sloop's round her; (2) her hard turn with the sloop's ring opened; (3) a hit on the sloop; (4) grapnels
  in the air; (5) the sloop struck, her alongside, "Take her"; (6) scene `duel-lost`: crippled, oars out;
  (7) the pier with "Mend her · 2 blocks". Look at each before you list it.
- Targeted tests pass (`src/life/lights/fighting`, `src/life/lights/sea/acts`), typecheck and eslint clean
  on your files, the Free build line unchanged.

## Yours to touch
New: `src/life/lights/fighting/duel/duel.show.ts`, `src/life/lights/fighting/foes/sloop/sloop.show.ts`.
`DUEL`'s two numbers. One line in Sea's sailing for `craftPace` only if Sea's lead has said yes on the board.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/fighting.md` above the rule. Orders 02b's and 05a's Results.

## Not in this order
Fleets (06). The old sea fight in `src/life/lights/battle/` (06b deletes it). Wreckers' Rock.

## Result   (the builder fills this in, then stops)

Builder's result, 2026-12-13. Branch `studio/fighting/05b-the-duel-seen`. Everything below was looked at in the
built game on port 5319 at 1440 × 900, 1x; every picture named was opened. Pictures are in `.context/fighting-05b/`.

**Done when, line by line**

- The foe's ring, smoke, ball, her hits, crippled: **partly.** Done and seen: the sloop's ring round her on the
  water in red (hers round the sloop stays Sea's pencil ring), wide to tight, opened by her hard turn
  (`1-both-rings.png`, `2-hard-turn.png`); smoke at the sloop's rail and splinters on a hit (`3-hit.png`); her
  holes, one more at each hit (`7-mend-pill.png`); crippled with four oars out and "No gun" (`6a-crippled-line.png`,
  `6-crippled-oars.png`). Drawn but in no picture I opened: the sloop's ball in the air and its splash beside
  her; the gun crew sitting (too small to tell at this zoom). **Not done: her torn sail, and her sail down when
  crippled.** Her rig is Sea's own (private in `boat.system.ts`); in pictures 6a and 6 her sail is still set
  while the oars are out. See Asks.
  The red ring is drawn round her hull, not round the spot 0.9 s ahead where the rules lay it: drawn at the
  rules' spot it sailed a length ahead of her and read as aimed at empty water. It is a world mesh, so it is
  not a constant width on the screen.
- `sloop.show.ts`: **done, one part weak.** Black gaff sail and jib, a red pennant, a lantern at her stern; rents
  and raw-wood holes at each hit; struck with sail and flag down, lying still (`5-struck-take-her.png`,
  `sloop-a/b/c.png`). Weak: `sloop-far.png` shows her at distance as a dark two-sailed boat, but I did not set
  her beside a longship, a cog and the hulk at 20 columns in one picture.
- Grapnels: **done, weak to the eye.** Lines from the sloop to her for the 6 s, "Grapnels! Turn away." once,
  parted lines falling (`4-grapnels.png`, `4b-grapnels-parted.png`). The ropes are mostly hidden behind the
  sloop's jib, because the rules bring the sloop to 2.0 columns middle to middle while the hulls are drawn 4.0
  and about 3.1 long, so they overlap. The paper line is said ahead on her course because a said line stays
  where it was said; at speed she sails through it.
- Words and the pill: **partly.** Seen: "She strikes her flag." (`p2-end.png`), "No sail, no gun: home to be
  mended." (`6a-crippled-line.png`), "Mend her · 2 blocks" at her own pier on the shared tag
  (`7-mend-pill.png`). **Not seen: "They are aboard: {n} gold gone."** In every play the grapnels were cut or she
  got clear, so the line never came up. The pill was not pressed in the built game; without blocks it says
  `duel.no-blocks` (new, nine languages), by the code only.
- No raid while she fights: **done by test, not seen.** `holdRaids('helm', …)` and `holdRaids('fight', …)` in
  `duel.show.ts`, four tests in `duel.show.test.ts`. The fight's hold runs from a foe's first shot until 10 s
  (`FIGHT_OVER`) with no ring, ball or grapnel, since the duel's api has no word for "engaged". No raid came
  during a fight in the built game, so the hold itself was not watched.
- Played and timed: **done by a script, not by a person, and the fights are too short.** Numbers below.
  `SLOOP.armed`'s `lay: 3, wait: 6` are unchanged.
- Pictures 1 to 7: **all taken and opened**, with the weak points said above.
- Tests, typecheck, eslint, Free build: see the last lines.

**The three plays** (scene `duel`, built game). The hand is `play.mjs`: turn her side to the sloop, lie to, fire
after 2.2 s steady, one hard turn 3.4 s after the sloop's last shot unless her own gun is nearly laid, on
grapnels fire if she can and else sail away. It cannot see the ring (no page handle gives it), so its turns are
timed from the sloop's last shot.

- Play 1: won in 35.8 s. 4 hits given in 4 shots, 3 taken from 3 sloop shots, 4 hard turns, 0 of 3 shots
  spoiled, grapnels thrown 3 times.
- Play 2: won in 34.6 s. 4 given, 2 taken of 3, 4 hard turns, 1 spoiled, grapnels 3 times.
- Play 3: won in 34.6 s. 4 given, 2 taken of 3, 1 spoiled, grapnels 3 times. (Nearly play 2 again: the world is
  seeded and the hand is a script.)

So: won three of three, in about 35 s against the 60 to 120 s asked, and close each time (2 or 3 of her 4 hits
taken). I did not change `lay` or `wait`, because they cannot lengthen the fight: its length is the sloop's 4
hits times her gun's 2.0 s lay and 3.6 s reload. Two earlier, worse hands should be told too: one that kept
the sloop abeam at full sail and ran when it closed drew for 150 to 170 s with 0 to 3 hits given and 1 to 2
taken, and the sloop fired only 2 to 4 times, because chasing bow-on its side never bears and its `wait`
starts over each time. "Winnable by someone who has read only the screen" is not shown by a script; that wants
Derek at the helm.

`duel-lost`, watched: after the fourth hit she limped at 0.9 columns a second (a third of 2.6) all the way
home, about 30 columns, under oars; the sloop turned away to 20 columns and fired no more.

**Also done.** The Gun tag in `ready=price` now stands off her stern over the water and the whole boat shows
(`price.png`); the mend pill uses the same place. `hulk.show.ts` and the gun say their words through
`sayAtSea`; the `SeaWord` class is gone. Rings and smoke hold for the bow chaser and the swivel
(`gun-chase.png`, `gun-swivel.png`).

**Touched outside the list.** `src/empire/lights/fighting/foes.ts` (`long?` on `FoeClaim` and `Foe`, passed
through), needed for a foe to say its drawn long. One line of `sloop.test.ts` for the same.

**Asks**

1. Sea: her sail torn at her hits, and lowered when crippled. Her rig is private to `boat.system.ts`.
2. Sea: a said line that can follow its ship. A `SeaLine` is fixed where it is said.
3. Director: a fight of 60 to 120 s needs more hits on the sloop's hull or a slower gun of hers. Neither is
   mine to change, and `lay` and `wait` do not do it.
4. Fighting's rules: a foe chasing bow-on never bears, so a stern chase stalls its gun for minutes.
5. Fighting's rules: the boarding distance (2.0 middle to middle) is shorter than the drawn hulls, so the
   grapnel lines hide behind the sloop's sails.
6. Sea or the scene: in `duel` and `duel-lost` the hulk and a find lie in reach of home, so leaving the helm
   near home does not moor her; the mend pill shows only once she lies within 0.5 of her berth.
7. A page handle for a foe's ring, so a scripted hand can play to what the screen shows.
8. Not shown and wanting a look: "They are aboard", the mend pill pressed, a raid held during a fight.

**Checks at the end.** `npx vitest run --project unit src/life/lights/fighting src/life/lights/sea/acts`: 40
files, 180 of 180 tests pass. `npx tsc --noEmit -p .`: clean. eslint on the nine files changed: clean. Free
build: `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`, unchanged. The preview server on port 5319 is stopped.
A slip of mine, mended: a scratch script read an environment name `HOME`, so two picture runs made Playwright
fetch its browser into two stray folders in this worktree (`1.0/`, `6.5/`); both are deleted and nothing of
them is committed.


## Director's notes (2026-12-13, before the start)
- Much has merged since this was written. Read the Results of Sea 10 (`areas/sea/orders/10-the-helm-in-a-fight.md`),
  02c, 08a and 09a as well as 02b's and 05a's.
- **Sea 10 did part of this.** Her own ring is now a thin pencil ring round the foe's hull, and the helm's
  view already eases to hold her ship and the foe (and a second foe within 16 columns, else an arrow at
  the edge; scene `duel-two`). Leave `fight-view.ts` alone. The ring is sized by `FOE_LONG` in
  `gun.act.ts` because no foe says a length: **let a foe say its drawn `long` (in columns)**, the sloop
  first, and look at the ring on the drawn sloop (Sea 10's `10-ring-sloop.png`, kept in
  `wt-lights/.context/director/sea-10/`, shows it round empty water). `gun.act.ts` passes `long` on already.
- **The limp is wired and unseen.** A crippled ship's pace reaches the sea through `boat.pace` from the
  duel's `craftPace` (`limp.test.ts`): the line in Sea's sailing is done, do not add one. Scene
  `duel-lost` must show her limping home under oars; say in the Result that you watched it.
- **A show can speak**: `show.say` / `sayAtSea`, `show.hidden()`, `show.pier` (the acts' README). Use them
  for the paper lines, and move `hulk.show.ts` off its own `SeaWord` so the class can go.
- **Trap:** `host.hidden()` is true at a helm. Nothing shown in a fight may be gated on it.
- Guns are found by name since 08a (`src/life/lights/fighting/guns/`): the rings and smoke must hold for
  the bow chaser and the swivel too (scenes `gun-chase`, `gun-swivel`).
- Also yours now: `src/life/lights/fighting/foes/**` for `long`, and `hulk.show.ts`. Not yours:
  `src/life/lights/sea/**` outside `acts/`.
- (later the same day) Lighthouses 05 has merged: `src/life/lights/sea/start.ts` now also offers "Carry up"
  beside the relight; leave that alone. One small thing of Fighting's from its pictures: in `ready=price`
  the "Gun · 250 gold" tag sits over the boat at her berth. Move the tag so the boat shows (`gun-tag.png`).
- Never run a test command without naming files. Pictures go in `.context/fighting-05b/`.

## Director's notes (after the merge, 2026-12-13)

Merged as `e1fe92d8`. Free build line held, typecheck and eslint clean.

**Seen by me on the preview (1440 × 900).** `ready=duel` from the helm: the sloop, black sails and red
pennant, her red ring round my boat, the pencil ring and "Turn her side" over the sloop
(`.context/director/after-duel.png`). `ready=duel-lost`: "No sail, no gun: home to be mended.", four oars
out, the yard bare, "No gun" over the sloop (`after-duel-lost.png`). `ready=price`: the Gun tag stands off
her bow and the whole boat shows (`after-duel-price.png`). It reads as a fight at a glance; the sloop is the
best-drawn ship in the game so far.

**Seen wrong by me.** In `after-duel.png` the sloop lies half over my boat, bow through her side: the
boarding distance is shorter than the hulls (the builder's Ask 5). That is the first thing a player sees
when the sloop closes, so it is in 05c.

**Rulings.**
- The fight's length (Ask 3): 35 s is a scuffle, not a duel. The sloop strikes her flag at **6** hits (from
  4) and her own gun waits **8 s** (from 6). She fires about every 11 s, so in a 70 s fight a player who
  never turns takes six shots and loses; one who reads the red ring and turns hard at about half of them
  wins. The dodge is the game; the numbers are tuned by a seeded hand in a unit test. Order 05c.
- A foe chasing bow-on (Ask 4): after 4 s astern with no bearing it bears away to bring its side round,
  fires, and takes up the chase again; its wait does not start over when the bearing is lost. 05c.
- Boarding (Ask 5): grapnels are thrown from alongside, beam to beam, the two drawn hulls never
  overlapping. 05c.
- The duel's scenes: nothing a hand can take lies within reach of home's berth, so leaving the helm at
  home moors her. 05c. A page handle for the foe's ring (so a script, and a test, can read it): 05c.
- Her sail torn at her hits and lowered when crippled, and a said line that follows its ship (Asks 1, 2):
  Sea's, written as Sea 11 (a card with a browser; it waits its turn).
- `foes.ts` gaining `long?`: accepted, it is what a ring sized to the hull needs.

**Not seen by anyone, carried forward.** "They are aboard: {n} gold gone."; the mend pill pressed (and
`duel.no-blocks`); a raid held while she fights; the sloop beside a longship, a cog and the hulk at 20
columns in one picture. These open Fighting 03b (the raid seen), which is the next Fighting order with a
browser. A duel won by a person who has only read the screen is Derek's to try, after 05c.
