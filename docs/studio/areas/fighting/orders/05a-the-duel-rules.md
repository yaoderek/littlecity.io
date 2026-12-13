# 05a one ship against one ship, by the rules            (core)
Model: Opus   Branch: studio/fighting/05a-the-duel-rules   From: lights/main with 02a merged
Starts: when 02a has merged. May run beside 04a, 02b, 03b. Browser: no. Its seen half is 05b.

## What the player gets
A foe that fights back, fairly: its ring is drawn round her ship, so she sees the shot coming and spoils it
with a hard turn while she lays her own gun. Four hits beat either ship. Beaten, she is not sunk: she goes
home to be mended; a beaten sloop strikes her flag and is hers to take. Wreckers' Rock is won this way.

## Done when
- **An armed foe**, added to 02a's foe rule (`src/empire/lights/fighting/foes.ts`), so any content can
  declare one and Fighting's rules run it: `armed: { reach, lay, wait, reload }`, `boards` (yes or no),
  `moves`: `drift`, `hold` (keeps its place, turns its side) or `hunt` (closes to 2 columns inside its reach,
  then turns its side; never over land, never out of its home water, a circle the content gives).
- **`duel.rules.ts`** (`defineRules`, pure, numbers at its top as `DUEL`) in a new folder
  `src/life/lights/fighting/duel/`, which makes true:
  - **Its gun.** The foe's ring lies round her ship, 3.0 columns wide when its side first bears, 0.5 after
    `lay` seconds (a sloop: 3.0; hers takes 2.0). Her hard turn (over 20° in a second) takes a second of
    it back, as in 02a. It fires when its ring is tight, or `wait` seconds after it last fired whatever
    the ring (a sloop: 6.0), and reloads in `reload` (5.0). The ball falls inside the ring by the seed, 0.9 s
    in the air, and hits if within 0.9 of where she then is. The ring's centre and size are readable
    every tick for 05b.
  - **Hulls.** The first boat and a cog take 4 hits, a galleon 10, a sloop 4, a longship 3. Hits on her
    are kept in this content's bag and through a save.
  - **Beaten, she is not sunk.** At her last hit: `crippled`: no gun ("No gun" in 02a's act), a third of
    her speed (one new rule, `craftPace(craft)`, for Sea's sailing to read: an Ask of Sea; until Sea reads
    it, say so), and the foe turns away and fires no more. Nothing aboard is lost. Tied up at her own pier
    she is mended for 2 blocks (a galleon 6), `mendHull(craft)`; hits short of the last mend there free.
  - **Boarding.** A foe that boards, within 2.6 columns of her, throws grapnels: for 6.0 s they are
    "thrown" and she can get clear: open to over 2.6 columns, or hit the foe (a hit cuts them and the foe
    falls off for 10 s). Still within 2.6 at the end, she is boarded: crippled as above, and 10% of her
    gold, 50 at most, goes with them.
  - **Breaking off.** 20 columns apart, or outside the foe's home water, the fight is over; the foe keeps
    its hits for 300 s of play, then is whole.
  - **A beaten sloop strikes.** At its last hit a sloop does not sink: it lies still, flag down. Laid
    alongside (within 2.6 columns) and taken with the helm's act ("Take her"), it is the player's: a new
    ship of kind `cog` through Sea's own rule for a launched hull, free. Its owner is told `taken`. A
    longship or a hulk sinks instead.
- **The wreckers' sloop**, a new folder `src/life/lights/fighting/foes/sloop/` (rules, lines, test, scenes;
  no drawing): 4 hits, one gun a side, reach 10 (hers is 12: at 11 she fires and it cannot), `hunt`, boards,
  0.8 of the first boat's speed. `placeSloop(id, home, radius)` puts one; `beaten(id)` and `taken(id)` answer
  for it. Lighthouse 4's own folder (Lighthouses' order) will place `wreckers` and ask `beaten('wreckers')`
  in its claim's `ready()`: write those two lines in the Result for them.
- **Scenes.** `duel`: the first boat with a gun, midday, open water, a sloop 14 columns off her bow, the
  helm not taken. `duel-lost`: the same with three hits on her already.
- **Lines** in nine languages: "Take her", "Grapnels! Turn away.", "She strikes her flag.", "No sail, no
  gun: home to be mended.", "Mend her · {n} blocks", "They are aboard: {n} gold gone.".
- **Tests**: a ship held steady in reach is hit in 3 s and beaten in under 25 s; the same ship turning hard
  every 2 s is hit by fewer than one ball in three (300 seeds); her at 11 columns is never hit; the grapnels'
  two ways out; crippled keeps her hold and kit; mended at the pier; breaking off; a sloop taken becomes a
  ship; `hunt` never crosses land (a test map with an islet); saves load mid-fight.
- Targeted tests pass (`src/life/lights/fighting`, `src/life/lights/sea/acts`, `src/empire/lights/fighting`),
  typecheck and eslint clean on your files, the Free build line unchanged.

## Yours to touch
New: `src/life/lights/fighting/duel/**` (no `.show.ts`), `src/life/lights/fighting/foes/sloop/**` (no
`.show.ts`), `src/life/lights/sea/acts/take.act.ts`. `src/empire/lights/fighting/foes.ts`; `gun.rules.ts`
and `gun.act.ts` for "No gun" when crippled; the line for `craftPace` in `shared/context.ts`.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/fighting.md` above the rule. Order 02a's Result.
`docs/studio/areas/lighthouses.md`'s row for Wreckers' Rock.

## Not in this order
Anything drawn (05b). More than one ship a side (06a). The false light and Wreckers' Rock itself
(Lighthouses). Sea's bandit sloop and serpent (Sea's orders: they declare armed foes with this rule).

## Result   (the builder fills this in, then stops)
Say first: the armed foe's exact shape, and the two lines Lighthouse 4 writes.

**The armed foe.** A `FoeClaim` in `src/empire/lights/fighting/foes.ts` may now carry, all optional:
`armed: { reach, lay, wait, reload } | null`, `boards: boolean`, `moves: 'drift' | 'hold' | 'hunt'`,
`home: { x, z, r } | null` and `speed` (columns a second). A foe is armed only if all four gun numbers are
finite and above zero; a lying gun leaves it an ordinary foe. A content that wants the duel to move it, make it
whole and offer it as a prize passes a fourth argument to `claimFoes`: `{ moved(id, x, z, heading), whole(id),
prizes(): { id, x, z, heading }[], taken(id) }`. Without it the foe is never moved.

**Lighthouse 4's two lines**, in its rules (import from `../../fighting/foes/sloop/sloop.rules`), once the
place is known:
- `placeSloop(ctx, 'wreckers', { x: place.x, z: place.z }, 30);` (placed once; later calls do nothing; it waits
  for the water to be known, then lies on the open water nearest that point)
- `ready: () => beaten(ctx, 'wreckers'),`

**What holds now, and the test that proves each.**
- The foe's ring lies round her, 3.0 wide, tight to 0.5 after `lay`, fires at 3 s and hits; four hits beat her
  in under 25 s. Proven by `duel.test.ts` "a ship held steady in reach".
- Turning hard every 2 s, she is hit by fewer than one ball in three over 300 seeds; held steady, by every one.
  Proven by "turning hard every 2 s".
- At 11 columns she is never hit. Proven by "her at 11 columns".
- The grapnels' ways out: opening past 2.6, a hit cutting them (the foe falls off 10 s), or boarded at 6 s with
  10% of her gold, 50 at most, taken through the raid's own `stolenFrom`. Proven by the grapnels test.
- Crippled: no gun ("No gun" in 02a's act), `craftPace` a third, kit, gold and blocks kept, the foe turns away
  and fires no more. Proven by "crippled".
- Mended for 2 blocks (a galleon 6), hits short of the last free, never at the helm. Proven by "mended".
- Breaking off at 20 columns or out of its home; the foe whole after 300 s. Proven by "breaking off".
- A hunter goes round an islet by a water path, never on land, never out of its home, and stops 2 inside its
  reach. Proven by "a hunter closes".
- A beaten sloop strikes; "Take her" alongside makes it a new idle cog, free, and its owner is told. Proven by
  "a beaten sloop strikes" and "crippled, she cannot take" (duel.test.ts), and `sloop.test.ts`.
- Saves load mid-fight (her hits, its hits, the grapnels). Proven by "a boarder closes alongside".
- The sloop: placed by name, an armed foe of 4 hits, reach 10, hunt, boards, 0.8 × 2.6; beaten, taken and
  saved. The `duel` and `duel-lost` scenes open with it 14 columns off her bow. Proven by `sloop.test.ts`.

**How it is built, and what to know.**
- A foe fires and moves only while she is at a helm: it reads her from `herOf`, which 02a's gun act tells each
  tick at the helm and which goes stale after 0.5 s. Off the helm nothing fires.
- Her hits live in the duel's bag per craft (`first`, `cog-<id>`, …). The gun learns she is crippled through
  `crippledOf` in foes.ts: a one-line change in gun.rules.ts.
- A boarder closes alongside after each shot it fires (my choice, so it does throw grapnels).
- The ring's centre is where she will be when the ball lands (her way × 0.9 s).
- `mendHull` cannot see the pier from the rules: it refuses at the helm and mends otherwise. 05b offers the
  "Mend her · {n} blocks" pill only tied up at her pier.
- A taken sloop is pushed as Sea pushes a launched hull: `{ kind: 'cog', state: 'idle', yard: first yard or '' }`.
  The ships director already draws an idle ship it never launched lying at the quay, so it is never lost.
- The duel tells 05b `grapnels`, `strikes`, `crippled`, `boarded` (with the gold) and `taken` through `told`.

**Not done.**
- Sea's sailing does not yet read `craftPace`: until it does, a crippled ship sails at full speed (she still has
  no gun).
- Nothing drawn (05b).

**Asks.**
- Sea: read `ctx.craftPace?.(craft)` (or `contentOf(empire, duel).craftPace(craft)`) in sailing, as a factor on
  her top speed.
- Sea: confirm that a cog with no free berth (or `yard: ''`) lies at anchor off the home pier.
- Sea: the act's world names her craft (`voyage.craft`); both the gun's and the take act read it there.
- Lighthouses: the two lines above.

**Tests run.** `src/life/lights/fighting`, `src/life/lights/sea/acts`, `src/empire/lights/fighting`: 9 files,
90 tests passed. `src/app/ready/scene.test.ts`: 3 passed. `src/empire/lights/sim.test.ts`: 16 passed.
Typecheck and eslint clean. The Free build line is unchanged: 78d81893f0ac28b8e2fbbaa8dc179c134e945fb1.

## Director's notes (2026-12-13, before the start)
- Worktree `prague/.context/wt-studio-duel`, branch as above, from `lights/main` with 02a, 03a and 04a merged.
- `src/life/lights/sea/acts/acts.test.ts` keeps a hand-written list of the act files: add `'take'` to it.
- 02a's gun knows where she is only while its act tells it each tick at the helm (`tellHer`); the foe's ring
  round her ship needs the same, so read it from there and say in the Result if a foe can fire when she is
  not at a helm (it must not: a fight is only ever at a helm).
- A taken sloop joining as a cog needs a berth: use Sea's rule for a launched hull as it stands, and if she
  has no free berth say what happens (it should lie at anchor off the pier, never be lost).
- Gold taken by boarders goes through the same spend the raid's theft uses, so the purse line reads the same.
- Before finishing, run `src/empire/lights/sim.test.ts` once (about three minutes): 03a broke the pacing
  there without knowing. Under load the scene tests in `src/app/ready/` time out at 60 s: rerun those alone
  before believing a failure.
- Others at work: keep out of `src/life/lights/lighthouses/**`, `src/ui/lights/**`, `src/app/**`.
