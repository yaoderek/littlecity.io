# Fighting 29 Harder fights      (core)
It takes the place of Fighting 22 (never begun). Read that order, then Fighting 23, 24, 26 and 27's Results.

## Derek
His answers on the board, 2026-12-17: the fights are **too easy** (three upgraded ships beat a Grey Court patrol and lose one; far towers
fall in about 45 s). 2026-12-23: "Harder fights". Earlier: enemies must be fair, and scale with her fleet.

## What the player gets
Every enemy but the kraken (Fighting 28 has it): Red Sails and raiders, Harpooners, the Grey Court, the Iron Fleet, towers and forts, sea
beasts, the wonder fights already made. **Harder because they fight better, before they are given more hits**: they close, flank, turn
their side to her, fall back hurt, cover each other, lead their shots. Then sturdier, and more of them. No bullet sponges.
- A careless captain loses; a good one with the right ships and fittings wins. Each foe has one clear way to be beaten.
- Every tier wants a better fleet than the last. The first raider and the first tower near home stay fair for a first boat with its gun.
- Every blow is seen coming and can be sailed out of with W, S, A and D from the new view.
- Losing sets her back but never ends the game or takes the town.
Play each fight many times, in rules-only simulations and at the helm, with a weak, a fit and a strong fleet: give a table of wins,
losses and seconds, before and after.

Also from the same answers, small: the orchard in the Empire is 4 trees (the Free game keeps 6), and the reticle is bigger and bolder than
the gun's true spread. Check first whether either is done already.

## Yours
`src/life/lights/fighting/**` but `kraken/`, the foes' numbers, the towers. Name every number you changed. Scene `hard-fight`: her fit fleet
against the fight you are proudest of.

## Rules
Follow `docs/studio/WAVE-2026-12-22.md` (model Opus 5.6; the queue; pictures at full size; nine languages; the Free digest stays
`a3a8703fb59950ff03cc9336e7dadfab8110c48a`; `tools/free-graph.test.ts` passes; old saves load). Before you report, start the
Free game and the Empire through the dev server (`node tools/starts.mjs <a free port>`): no page errors. Five agents work side by side now:
stay in your own files as far as you can, and name in your Result every shared file you changed.
The helm's view is new since 2026-12-23 (`src/empire/jobs/helm.ts`): the eye about 52 degrees up, down to the horizon as the mouse goes up.
Judge everything at sea from that view. W sails, S backs, A/D steer; the mouse only looks and aims. Do not change that.
Speed was hard won: 60 frames a second at 2560x1440. No allocation every frame, far things sleep; measure your scene before and after.

## Result
Branch `yaoderek/empire-harder-fights`. Scene: **`?empire=new&ready=hard-fight`** (her galleon and two frigates, Hull and Guns 2, against a whole Grey Court patrol).

### What the player gets
- **The Grey Court, the Red Sails and the Iron Fleet fight as squadrons.** The first ship holds her in front and no longer backs away; the others
  sail wide round both her flanks; their broadsides fall one after another, never two on one ship within 1.8 s; when one limps
  away its mates turn on whoever is nearest it for 14 s.
- **The lazy ways no longer work.** Lying in one place (4 s) is loaded for faster and drawn on first; holding D down is led along
  its curve after 2 s. The answer is always the same: keep moving, and turn hard across a ring as it closes.
- **They come in the numbers her fleet asks for**: one ship more at each step of her fleet's strength, only while at peace and 80 columns off.
- **Far towers, guarded wonders and the Iron City's guns stand longer**, and what hits a wonder fight or the serpent grows with her fleet.
- First longship, first sloop and first tower near home: unchanged. The Harpooners too (retuned the day before by their own order).
- An orchard in the Empire is four trees in rows (Free keeps six). Her reticle is drawn 1.6 times as wide as her shot falls, with bolder strokes.

How each is beaten: Red Sails: turn your side, sink the hurt one before it runs. Grey Court: all your fleet on one frigate (T), come in close under the ship
of the line. Iron Fleet: five fitted ships, close in. Far tower: three ships, keep turning. Every tier wants more than the last: a pair a frigate and
two cogs, the Court a galleon and two frigates, the Iron Fleet five.

### Before and after, played by the rules (6 seeds each; `src/life/lights/fighting/sizing`)
Careless sails straight at them and stops. Good keeps her side to them, leads, turns across a ring, fires with her fleet on one mark. Wins of 6, ships lost (mean), seconds (mean).

| Fight | Her fleet | Careless before | Careless now | Good before | Good now |
|---|---|---|---|---|---|
| Red Sails pair | frigate, 2 cogs (fit) | 6, 0 lost, 32 s | **1, 2.7 lost, 73 s** | 6, 0 lost, 22 s | 6, 0.3 lost, 52 s |
| Red Sails pair | galleon, 2 frigates (strong) | 6, 0 lost, 12 s | 6, 0 lost, 18 s | 6, 0 lost, 12 s | 6, 0 lost, 17 s |
| Red Sails pair | first boat (weak) | 0 | 0 | 0 | 0 |
| Grey Court patrol | frigate, 2 cogs (weak) | 0, all lost | 0, all lost | 1, 2.8 lost, 105 s | 0, all lost |
| Grey Court patrol | galleon, 2 frigates (fit) | 6, 0.8 lost, 65 s | **0, all lost, 61 s** | 6, 0.3 lost, 52 s | 6, 0.2 lost, 59 s |
| Grey Court patrol | 5 fitted (strong) | 6, 0 lost, 26 s | 6, 0.2 lost, 41 s | 6, 0 lost, 23 s | 6, 0 lost, 44 s |
| Iron Fleet squadron | galleon, 2 frigates (weak) | 0, all lost | 0, all lost | 0, all lost | 0, all lost |
| Iron Fleet squadron | 5 fitted (fit) | 6, 1 lost, 52 s | **2, 4.2 lost, 97 s** | 6, 0 lost, 42 s | 5, 2.2 lost, 98 s |
| Far tower, two guns | 2 cogs (weak) | mostly 0 | 0 | mostly 0 | 0 |
| Far tower, two guns | galleon, 2 frigates (fit) | 6, 0 lost, about 20 s | 6, 0.8 lost, 48 s | 6, 0 lost, about 20 s | 6, 0.5 lost, 61 s |
| Far tower, two guns | 5 fitted (strong) | 6, 0 lost, about 13 s | 6, 0 lost, 25 s | 6, 0 lost, about 13 s | 6, 0 lost, 25 s |
| First longship / near tower | first boat | wins, 0 lost | the same | wins, 0 lost | the same (17 s / 20 s) |
| First sloop | first boat | loses | loses | wins | wins (63 s) |

Two plainer captains (one who only holds D, one who circles and never answers a ring) were played too: against the Court with the fit
fleet they went from 6 and 6 wins to 6 (1 ship lost) and 3 (1.8 lost). A plain captain is no longer safe.

### Played at the real helm (a script on W, A, S, D, the mouse and T, headless; one run each unless said)
- `hard-fight`, good: the whole patrol driven off in about 68 s, two of three ships lost. An earlier run, firing 12 shots in 100 s, lost with one frigate sunk and others hurt.
- `hard-fight` with a frigate at the helm instead of the galleon: careless lost two of three ships in 66 s for one frigate; good beat the three frigates and then lost to the ship of the line at 113 s, having run aground twice.
- `tower-strong`: won in 58 s, one of three ships lost. `red-pair` (a frigate and one cog): one brig sunk by 72 s, her cog lost and her frigate nearly down, not finished.
- `iron-fleet` (four ships): by 60 s none of the squadron sunk and her first ship lost, not finished. It wants the five.
The script fires about half as often as a person would, so these are the hard side of what a player will see.

### Every number changed (before → now)
- **Grey Court** frigate: hits 60 → 80, balls 4 → 5, wait 11 → 9.5, reload 10 → 9. Ship of the line: hits 140 → 180, balls 6 → 7, wait 13 → 12, reload 12 → 11. Leaves at .4 → .25 of its hull. Fan 0, -32, 32, 62 → 0, -72, 72, 34, -34, 108 degrees. Cover 14 s (new).
- **Iron Fleet** ironclad: hits 200 → 260. Turret ship: 140 → 190. Leaves at .35 → .25. Fan 0, -34, 34, 64 → 0, -76, 76, 36, -36. Cover 14 s (new).
- **Red Sails brig**: hits 16 → 28, balls 3 → 4, wait 8 → 7, reload 7.5 → 6.5. Runs to patch itself once, not again and again.
- **More of them** (`foes/muster.ts`, new), a ship more at fleet strength: Court 24, 31, 38; Iron Fleet 30, 38; a raiders' camp 8, 14, 20 longships.
- **The duel** (new, only for foes marked `drilled`): a steady turn is led after 2 s; 1.8 s between two crews' shots on one ship; in one place 4 s, their load takes .6 of the time.
- **Far towers' guns**: wait 4, reload 6 → 4, balls 1 → 4, lay 2.4 → 2; armour from 30 → 95, a step 5 → 8, at most 60 → 143. **Guarded wonders' guns**: balls 1 → 2, reload 6 → 5, wait 4 → 5; armour 0 → 10.
- **Iron City guns' armour**: gate 6 → 14, wall 4 → 8, inner 6 → 14.
- **Wonder fights**: health at most, colossus 120 → 270, floating isles 120 → 270, cathedral 90 → 200; a blow takes 1 or 2 hits → a fifth of the ship's hull, never less than before. **Serpent**: at most 90 → 200, the same blow. Against a small fleet they are as they were.
- **Reticle** drawn 1 → 1.6 of the true spread. **Orchard** 6 → 4 trees in the Empire.

### Speed (2560×1440 on the Mac's card, 12 s at the helm)
| Scene | Frame median, p95 | JS a frame (own) | Card |
|---|---|---|---|
| `grey-patrol` before, two runs | 16.7, 16.8 ms | 6.6, 6.6 ms | 9.7, 9.1 ms |
| `grey-patrol` now, two runs | 16.7, 16.8 ms | 5.3, 7.3 ms | 8.5, 9.0 ms |
| `hard-fight` now | 16.7, 16.8 ms | 8.3 ms | 8.9 ms |

60 frames a second before and now; the difference is inside the noise of two runs. A few late frames in each (1 to 10 of about 900), as before.

### Checks
Types and lint clean. Free digest `a3a8703f…`. `free-graph`, `lines`, `tap-words` pass. The fighting folders I touched, places, and the orchard's
tests pass; the Court's, Iron Fleet's, Red Sails' and the first sale's also at the full level (`LC_FULL=1`). `starts.mjs`: Free, a new Empire, a kept town and the
helm open with no page errors. The whole suite was not run (the wave's rule).

### Shared files changed
`src/empire/lights/fighting/foes.ts` (`drilled`), `src/life/lights/places/guarded.rules.ts` (more longships at a camp), `src/life/lights/sea/start.ts` and `sea.css` (the reticle);
for the orchard: `src/rules/urban/orchards.fact.ts`, `U18.orchard.rule.ts`, `src/life/lights/shore/pencil*.ts`, `src/life/lights/home/first-shape/first-shape.rules.ts` (a comment), `src/life/lights/home/scenes/first-sale.scene.ts` (the prepared towns
plant four trees, only where all four can stand), `src/guide/entries.ts`, `src/ui/guide.ts`, `src/ui/lights/words.ts`, `src/ui/lights/guide/orchard.lines.ts` and `index.ts`, the eight locale files, `tools/translate/lines.ts`.

### Not done, and to try by hand
- The Iron Fleet with the five ships it wants was played only by the rules, not at the real helm. The wonder fights and the serpent were not played
  through again at strength: only their tests ran. Their new health is my judgement.
- The larger squadrons (a sixth or seventh ship) were not pictured.
- Is the Grey Court now too hard for him with three ships? The first numbers to ease are the frigate's 80 hits and 5 balls.
