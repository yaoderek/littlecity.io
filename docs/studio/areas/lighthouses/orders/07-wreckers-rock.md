# 07 Wreckers' Rock: number 4, a false light and a ship to beat                (core)
Model: Opus   Branch: studio/lighthouses/07-wreckers-rock   From: lights/main at the 06c merge or later
Starts: now. Browser: yes, port 5353 (Fighting 10d runs beside on 5352: the helm's look and aim; do not touch
`src/life/lights/sea/eye.ts`, the look in `sea/start.ts`, `src/empire/jobs/`). About 110 turns: stop at 130, Result written.

## Why
Derek asked (2026-12-14) whether the campaign is built. It is not past the first hour: of the ten lesser lighthouses
only 1, 2, 3 and 5 have their own way of being won. The campaign is the chain, and each lighthouse must be won its
own way. Number 4 is next and its fight already exists: the duel (Fighting 05a to 05d, `ready=duel`).

## What the player gets
On an islet out past the first three, a dead lighthouse, and beside it on the rocks the wreckers' false light: a
lantern swung on a pole, low and red-orange, that a ship's eye mistakes for a harbour; a wrecked hull or two broken
on the rocks below it tell what it is for, without words. Their ship, a dark sloop with patched sails, lies in the
islet's lee. While their ship floats the lighthouse cannot be bought (its tag says why in a few words). Sail in, and
their ship comes out and fights: the duel as it is, ship against ship, her gun by the mouse. Beat it (sunk, or
struck and taken as a prize, which joins her ships as the duel already does), and the false light goes out, the
wreckers' huts stand empty, and the lighthouse is hers for its gold. Relit, its gift is their hoard: 1,500 gold,
carried down from the huts in chests to her deck, with the coin rising.

## Done when
Seen in the built game at 1440 × 900, every picture opened, in `.context/lighthouses-07/`. A commit after each line.
1. **The folder** `src/life/lights/lighthouses/wreckers-rock/`, by the slot's README (`src/life/lights/lighthouses/
   README.md`; `mole/` is the model for a lighthouse with a guard, `fallen-tower/` for a drawing of its own). Its
   claim: number 4, `CHAIN.gold[3]` (1,200), its guard: the wreckers' ship beaten. Its gift: 1,500 gold, once, by the
   chain (read how `claim.ts` calls a gift; add the number to `tuning.ts` if there is no slot for it).
2. **The guard.** The wreckers' ship is an armed foe through `src/empire/lights/fighting/foes.ts` (how the duel's
   sloop is made in its scene: read `ready=duel`'s scene), with `moves: 'hold'` in the islet's lee until she comes
   within its reach, then `hunt`, its home circle round the islet. Beaten (sunk, or a prize taken) is saved in the
   folder's bag; an old save reads it whole and the lighthouse dead and untouched. It never comes back once beaten.
   While she is crippled it turns away as the duel already does; she mends at her pier and comes back. Never lost.
3. **Drawn.** The false light (lit at night and at dusk most of all; out once the ship is beaten), the broken hulls
   on the rocks, two or three wreckers' huts. Guard and trick read without words from 20 columns. The tag on the
   lighthouse while the ship floats: a few words in nine languages (`wreckers-rock.lines.ts`), and its gift line.
4. **Scenes.** `ready=wreckers-rock`: lying off it at dusk, armed, the ship in the lee and the false light swinging.
   `ready=wreckers-rock-won`: the ship beaten, gold aboard, the price ready to pay. Pictures: `false-light.png`
   (from 20 columns at the helm at dusk), `the-fight.png` (the duel under way by the rock), `beaten.png` (the light
   out, huts empty), `gift.png` (relit, the chests coming down, the gold named). Judge `false-light.png` beside a plain
   dead lighthouse from the same distance: the two must not be confused.
5. Fight it through once in the built game by script (pointer moves and clicks), and say how it felt, honestly.
6. Its line under "The ten" in `docs/studio/areas/lighthouses.md` says it is built. Targeted tests (the folder,
   `src/life/lights/lighthouses`, `src/empire/lights/lighthouses`, `src/life/lights/fighting/duel`), every-scene for
   your scenes by seed, typecheck, eslint on your files, the Free line `78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`.

## Yours to touch
The folder, `src/empire/lights/lighthouses/tuning.ts` (its gift's number only), its line in the brief. The duel's and
foes' rules are read: a change they need is an Ask, unless it is one added option nothing else uses.

## Not in this order
The helm's look and aim (Fighting 10d). Lighthouses 6 to 10. The Great one.

## Result   (the builder fills this in, then stops)

Built on `studio/lighthouses/07-wreckers-rock`, five commits from 013a8202 to the last.

- **The claim** (`wreckers-rock.rules.ts`): number 4 costs 1,200 gold and is guarded while their ship floats. Their
  ship is the sloop (`foes.ts`, armed), laid in the rock's lee (`leeOf`), home circle 24. It holds there
  (`moves: 'hold'`, through a new `holds` option on the sloop, used by nothing else) until she comes within its gun's
  reach, then hunts. Beaten, whether sunk or struck, `beaten` is saved in the folder's bag and the ship is never laid
  again. Old saves load with the lighthouse dead and untouched (tested). Relit, the gift is the hoard: 1,500 gold
  (`tuning.ts` `hoard`), given once.
- **Drawn** (`wreckers-rock.show.ts`):
  - The false light is a red-orange lantern swinging from a gallows pole on a shore cell beside the tower, out of the
    landing lane, its arm over the water. It is lit at dusk (brightest), dimmer at night and out by day. It has a red
    halo, a red wash on the water and a faint shaft out to sea.
  - Two broken hulls (ribs, strakes, fallen mast) lie half sunk in open water within 4.5 of the light.
  - Two or three huts stand behind the tower with their doors to it, windows lit and smoke from one chimney.
  - Beaten: the light is out and hangs still, the doors are off and the windows dark, with no smoke.
  - The tag "Their ship guards it" (nine languages, `wreckers-rock.lines.ts`) shows at sea within 24 of the tower while
    the ship floats.
  - Relit: "Their hoard: 1,500 gold". Three chests arc from the huts to her deck, each raising a coin as it lands. The
    tower's own earned coin is suppressed.
- **Scenes:** `ready=wreckers-rock` (open with `&at=dusk`) puts her 16 to 20 columns off on home's side, gun fitted,
  2,000 gold, helm taken, and their ship holding in the lee. `ready=wreckers-rock-won` has their ship struck, the light
  out, the huts empty and "Relight Wreckers' Rock · 1,200 gold" showing. Both pass every-scene (seeds 7, 1, 23, 12).
- **Pictures** in `.context/lighthouses-07/`:
  - `false-light.png`: at the helm at dusk, 16 columns off.
  - `plain-dead.png`: the same boat the same 16 columns off a plain dead tower (number 7) for comparison.
  - `the-fight.png`, `beaten.png` (from the won scene) and `gift.png` / `gift-2.png`.
- **Judgement of false-light against plain-dead:** Wreckers' Rock reads as a different, inhabited, dangerous place
  without a word. You see the gallows with a red lantern, the lit huts, the hulls by the light's foot and the dark sails
  in the lee behind the tower, where the plain one is a bare dark tower. But at 16 columns in the dusk mist the lantern
  reads as a small red lamp, not a blazing lure. Its halo, wash and shaft hardly show through the mist; only the
  lantern's own glow reads. The wrecks read as dark ribs and posts rather than clear hulls.
- **Line 5, fought by script** (pointer moves and clicks, W/A/D held; `fight.mjs`): the fight did not finish.
  - Run 1: 160 s, 34 clicks, 7 of her balls, 5 of their 6 hits given and 1 taken. Then she ran aground on the islet with
    their ship on its far side, and the script could not work her off.
  - Run 2, with a look-ahead for rocks: crippled after 62 s with nothing given. Her clicks landed on the tower and
    opened its find card instead of firing (see `the-fight.png`).
  - How it felt: their ship coming out of the lee as she closes is a clear, good moment. But the fight happens in a
    cramped lane round a small rock, and the tower and islet keep getting between the two ships. A hand would cope
    better than my script, but it is fiddly.
- **Checks:** typecheck clean, and eslint clean on my files. Tests pass for the folder, `src/life/lights/lighthouses`,
  `src/empire/lights/lighthouses`, `src/life/lights/fighting/duel` and every-scene seed 7 (25 files, 123 tests). The
  Free line is 78d81893f0ac28b8e2fbbaa8dc179c134e945fb1. The preview server is stopped.
- **Not done:**
  - The scripted fight to their ship striking (see above).
  - The hoard's chests are dark at dusk and small from the default view. The coin reads; the chests barely do.

**Asks**
- Fighting: `sloop.rules.ts` gained one option, `holds` (a ship waits in its home circle until she is within its
  reach), used only by Wreckers' Rock.
- Helm/Fighting: at the helm a click that lands on a lighthouse opens its find card mid-fight instead of firing.
- Sea show: two sea pills drew over each other in one spot during the fight, making the text unreadable
  (`the-fight.png`, mid screen).
- Look: MIST and `PATTERN.beam` parts vanish in the dusk mist band at 16 columns; only `PATTERN.glow` reads. A far
  light can't carry a halo there.


## After the merge (director, 2026-12-14)
Merged into lights/main: the Free line held, typecheck and lint clean, 270 tests in lighthouses and fighting passed.
Seen: the false light reads, the lantern small. Wrong, to 07b: the card offers "Relight: 1,200 gold" while their ship
guards it; two sea pills drawn over each other; the fight pinned against the rock with her aground and their sloop
over the broken hulls; the scripted fight never won; the lure lost in the dusk mist; the chests small and dark.
