# Fighting 16 The Red Sails' teeth, sturdier towers, and home after a sinking      (core)
Branch: `studio/fighting/16-red-sails`   Worktree: `prague/.context/wt-studio-fighting16`   From: lights/main (latest)   Port 5398.
Model: Opus 5.5. No hard turn cap; high quality bar; commit as you go. Beside you: Platform 22 (highlands memory) and
World 10b (the world finished: it also enlarges the lookout towers' look in `lookout.place.ts`; keep out of that file).
Never touch their worktrees.

## Why
Derek, 2026-12-16: enemies must be formidable ("the longship is kind of a joke"), "you should always be on edge, fighting
and exploring", and the early game's progression everywhere. Fighting 15 (read its Result) built the Grey Court navy (tier
3) and left: the Red Sails (tier 2) "got no extra teeth"; a blank home view once after her helm ship sank; the patrol
mission sitting fourth and faint in the Missions ashore. World 11 (towers) found a two-gun tower fell to three ships in
about 6 s.

## What the player gets
1. **Red Sails raiders with teeth (tier 2)**: fast two-masted brigs in the Red Sails' red and stripes (the ship kit, Look
   01's billowing sails), hunting in pairs in the west and south waters and the lanes near home once she has a shipyard:
   they close fast, rake her stern, run when hurt, and come back; quicker than her early ships, weaker than the Grey
   Court. Damage stays (Fighting 15's persistence). First sight: a Mission and its hint (the helm's mission line), the
   pins' "!", a reward the first time a pair is beaten (your design: gold, Blocks, an upgrade). A Red Sails tower that sees
   her calls the nearest pair (`answerTowerCalls`, as the Grey Court towers call patrols).
2. **Sturdier towers**: far towers take clearly longer than near ones; a two-gun tower should take a fleet a real fight
   (tune by playing: aim for 30–60 s against three upgraded ships, a near one-gun tower quick for a first boat with guns).
3. **Home after a sinking**: find and fix the blank home view Fighting 15 saw once after her helm ship sank (reproduce:
   `ready=grey-patrol-lone`, let her sink).
4. **Fight missions lead ashore** while a patrol, pair or tower is in sight (Fighting 15's Ask 3): the Missions card's
   first line is the fight, not fourth and faint.

## Hard requirements
Free build unchanged (`78d81893…`), `tools/free-graph.test.ts` passes. Every line in nine languages. Prepared scenes:
`ready=red-pair`, `ready=red-pair-lone`, `ready=tower-strong`. Pictures from the built game at 1440 × 900 in
`.context/fighting-16/`, opened. Memory and frames no worse. Targeted tests; typecheck via
`tools/turn.sh heavy npm run -s typecheck`. Commit after each unit, no attribution. Write the Result with the tuning as
played.

## Result (2026-12-16, branch `studio/fighting/16-red-sails`, from d3b6a317)

**Done, but one part:** the blank home view after a sinking was not seen again in five tries, so it is not fixed (see
Not done). Everything else was played in the built game (`vite build`, preview on 5398, `tools/turn.sh gpu`, 1440 × 900
at 1x, seed 7). The scripts steer with A/D and aim by turning the view with the mouse, as Derek does
(`.context/fighting-16/fight.mjs`).

**What it does**
- **Red Sails brigs** (`foes/red-pair/`), drawn on the frigate's part in a new look (`rig.ts` `RED_LOOK.brig`,
  `paint.ts`, `frigate.part.ts`).
  - Long and low, with two raked masts carrying course and topsail each and a spanker.
  - Red sails striped cream, in the longships' own red and cream. Dark wood with red upper works over a cream band of
    black ports.
  - Sails billow (Look 01). At a quarter of its hull a brig's mainmast is shot away and drawn as a stump.
- **Four pairs on the chart:**
  - `west`: the West Shallows' channel.
  - `south`: round the Star Fortress's waters.
  - `deep`: the long southern lane.
  - `near`: the near sea's outer lanes. It is laid only once she has a shipyard.
  - The leader sails its route at 0.6 of its pace, with its mate on its quarter. A pair sees her at 30 columns.
- **Their teeth:**
  - They hunt her ship at the helm (else the nearest). Each brig takes a station 38° either side of dead astern, 10.5
    columns off, where her side guns do not bear. It runs along with her there, its side to her, firing 3-ball
    broadsides (reach 13).
  - Pace 3.0, above every early ship of hers. Her fastest are the first boat at 2.6 and the frigate at 2.4.
  - At half its hull a brig **runs** for 14 s, patches 2 hits, then **comes back** ("Their brig is coming back!").
  - At a quarter it loses its mainmast and **limps** to its cove at 0.6 of its pace, so she can catch it. There it mends
    a hit every 5 s and rejoins its mate.
- **Damage stays** (as for the Grey Court). A sunk brig leaves 2 × (60 gold + 5 Blocks).
- **A pair beaten** (both sunk):
  - Its prize chest floats out: 150 gold and 12 Blocks.
  - The first pair she beats teaches her **the Red Sails' canvas**: "New: Red Sails canvas. +1 Sails for every ship
    that fought".
  - The cove fits out a new pair 20 minutes of play later.
- **Progression and the helm:**
  - First sight brings the caption "Red Sails raiders!", pins with the one-time "!" and the pair's card. The card is the
    patrol's card, with each brig's hull bar and "running", "limping home" or "mending" under it.
  - Her mission is "Red Sails raiders: sink the pair (n of 2)". Its hint is "They rake your stern, where your guns
    can't bear. Turn your side to them, and sink a hurt one before it gets away".
  - A Red Sails lookout that sees her calls the nearest free pair within 320 columns (`answerTowerCalls`; also
    `callPair`). The caption is "A lookout has called the Red Sails!".
  - All lines are in nine languages (`red-pair.lines.ts`).
- **Sturdier towers** (`wonder-guns.rules.ts` `ARMOUR`, `armourOf`; `blast.show.ts`):
  - A lookout's guns are armoured: they take a number of strikes before the one that brings them down.
  - A strike short of that is a **chip**: a 0.55-power blast on the tower's face, 2 cells under and 1.6 columns before
    the gun, toward her. It cracks and crumbles masonry but never the gun or the storey it stands on.
  - Her own ball coming down within 2.8 columns of an armoured gun is that chip too (`shield`).
  - The last strike is a 0.9 blast at the cannon itself. It takes that gun and not its neighbour (before, a gun's last
    blast took both guns at once).
  - The strikes are saved in the `wonder-guns` bag. Wonders' and places' guns work as before.
- **The Missions lead with the fight in sight** (`TodoLine.lead`, `todoRows`):
  - A Grey Court patrol, a Red Sails pair or a standing lookout that has seen her becomes the first line ashore, with
    the card's line after it.
  - "In sight" is measured from where she looks: her ship at the helm, else the middle of the view (`fighting/sight.ts`).
    It is never measured from where her ship was left or sank.
- **Shared steering:** the Grey Court's warships and the brigs steer by one helmsman (`foes/helmsman.ts`, taken out of
  `grey-navy.rules.ts` unchanged; its tests pass).

**Tuning as played**
- **`red-pair`** (her frigate and a cog, Hull 1 and Guns 1):
  - Lying still, her frigate (12 hits) sank about 15 s after first contact. These were the first numbers (20 hits,
    lay 1.6, reload 6.5), and the rake was too deadly.
  - Fighting on the same numbers, with her side turned and the view-aimed gun, she had taken 7 hits after 66 s. She hit
    one brig to half, it ran, patched and came back.
  - Final brig: 16 hits, broadside 3 balls, lay 2.0, wait 8, reload 7.5, run at half, patch 2, limp at a quarter.
- **Two limping brigs** chased by the same fleet were both sunk in about 6 s. Then came "Red Sails brig sunk", the
  pair beaten, its chest and the canvas line.
- **`red-pair-lone`:** her first boat, manoeuvring, sank at about 38 s, landing one hit. She cannot outrun them (3.0
  against her 2.6). Tier 2 is a fight for a shipyard fleet, which is why the near pair waits for her yard.
- **`tower-strong`:** the Needle, two guns. Her frigate, galleon and frigate (Hull 2, Guns 2, Sails 1) lay to at 12
  columns.
  - With 60 strikes a gun, her fleet spent gun 0 in about 35 s and had gun 1 at 24 when her helm frigate sank, at about
    57 s.
  - I eased the far towers to 30 strikes a gun nearest home, +5 every 70 columns, at most 60 (the Needle has 50). That
    is about 45 s for both guns lying to; manoeuvring spoils the guns' aim.
  - Before any armour, the same fleet took a two-gun tower in about 6 s.
- **Near one-gun towers:** 2 strikes of armour, so a gun falls at the third strike. With the long gun's 3.6 s reload,
  that is about 20 s. In `tower-near` the script's first strike was a chip, but the script then put her bow on the
  tower or ran her into the shore, so this one is not tuned by play.

**Scenes** (each opens at the helm by day and is tested as the shell opens it)
- `?empire=new&ready=red-pair`: her frigate and a cog in the West Shallows' channel, the pair coming up it 36 columns
  off her bow.
- `ready=red-pair-lone`: her first boat alone there, its long gun fitted.
- `ready=tower-strong`: her upgraded frigate, galleon and frigate off the Needle.
- `ready=tower-near` (added): her first boat off the Drowned Reach's east tower (one gun).

**Pictures** in `.context/fighting-16/` of this worktree. I opened each one.
- `red-pair.png`: first sight, with "Red Sails raiders!", pins and "!", the card, and the Missions and hint at the helm.
- `red-pair-rake.png`: the brigs at her quarters firing, rings on them.
- `red-pair-lone.png`: the brigs bow-on, their red-and-cream sails clear.
- `brig-close.png`: a brig close up beside her frigate and cog.
- `red-pair-limping.png`: both dismasted, "Their brig limps home, its mainmast gone".
- `red-pair-brig-sunk.png`: "Red Sails brig sunk", the card struck out, 1 of 2.
- `red-pair-beaten.png`: the wreckage and "New: Red Sails canvas…".
- `missions-ashore.png`: off the helm mid-fight, the pair's row first in the Missions.
- `tower-strong.png`: chips' dust on the Needle's bastions. Honest reading: the tower is high on its stack and small at
  this zoom, so the chips read as puffs on the bastion.
- `sheet-home*.png`: the home view after sinking, four ways, all drawn.
- The scripts: `shoot.mjs`, `fight.mjs` (STYLE, FOES, CLOSE, STEER), `beat.mjs`, `sink*.mjs`, `frames.mjs`,
  `ascii.mjs` (the chart's water as text).

**Checks**
- vitest passed:
  - `foes/red-pair` (8 tests).
  - `foes/grey-navy` (14, after the helmsman refactor).
  - `towers` (12: armour values; chips toward her; shield; the last blast; strikes saved and read back; both new tower
    scenes).
  - `wonder-guns`, `blast`, `pins`, `wreckage`, `duel`, `helm-missions`.
  - `parts/actors/ships` (the brig whole and dismasted, its sails).
  - `ui/lights/guide/todo.test.ts` (lead), `app/ready/scene.test.ts`, `src/i18n` and `tools/free-graph.test.ts`.
- Typecheck is clean, and eslint is clean on every changed file.
- The Free digest is `78d81893…` before and after every commit.
- Memory at ×2 (`page-memory.mjs`, 40 s), base d3b6a317 against now:
  - `grey-patrol`: graphics peak 618 and 618 MB, live heap 172 and 174 MB.
  - `tower`: graphics 666 and 661 MB, live heap 155 and 156 MB.
  - `red-pair` itself: 587 MB graphics, 207 MB live. It is new water with nothing to compare against.
- Frames at the helm, 15 s:
  - `grey-patrol`: base 12 frames over 25 ms and 0 over 50; now 12 and 1. The median is 16.7 ms everywhere.
  - `red-pair`: 18 over 25 ms and 1 over 50, at first sight.
  - `tower-strong`: 20 over 25 ms and 1 over 50.

**Not done**
- **Home after a sinking.** I could not reproduce it. I tried:
  - `grey-patrol-lone` and `grey-patrol` lying still till sunk;
  - zoomed out with the wheel and the view swung with the mouse;
  - W pressed once home (it takes her first boat's helm, at home);
  - a 150 s fleet fight.

  Every time the town was drawn as the fade lifted. In the code, the helm's glide out ends before the view is eased to
  her berth, under the dark.

  What I found and fixed nearby: after a sinking, her sunk ship's place (`voyage.boat`) stays at sea, and anything
  keyed to it thinks she is still there. The Missions' lead now reads the view instead. My guess at the blank screen
  is a view left at an unlit spot (the mist is the sandy colour) or slow streaming on a loaded Mac. See Ask 2.
- `tower-near` is not tuned by play (see Tuning).
- A tower's call answered by a pair is tested through `callPair`, not through a live tower in the browser.
- Her own frigate's red-banded or crossed sails can read near the brigs' at a distance. The rings and pins tell them
  apart.

**Asks**
1. **Director, for Derek:**
   - Tier 2 rakes from astern and is faster than all her early ships, so a lone first boat cannot run from a pair.
     Is that the edge he wants? The near pair waits for her shipyard.
   - A far tower now takes three upgraded ships about 45 s lying to. Is that right?
2. **Sea/Platform** (`sea/start.ts`): when the shell carries her home after a sinking, lay `voyage.boat` at her berth
   for every craft, not only the first boat. And if the blank view is seen again, note the scene and what was pressed.
3. **Fleet:** `fleet.scene.test.ts` `fleet-fort` fails on the base too (the fort band has 3 longships, the test wants 5).
4. **World 10b:** the lookout towers are small from the helm. A bigger tower (your order) will make the chips read.
