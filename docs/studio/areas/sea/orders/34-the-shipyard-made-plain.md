# Sea 34 The start view closer; the shipyard and buying ships made plain      (core)
Branch: your Conductor workspace's branch, reset to lights/main first.   Port 5420.
Model: Opus 5.5. No turn cap; the highest quality bar. Commit after each unit, no attribution lines.

## Derek, 2026-12-19 (his words)
"The default zoom when you start the game is a little bit too zoomed out. It should be a little bit closer because it's
like unclear where to build the house. It's kind of blocked sometimes." And: "restructure the boat buying menus and like
the clicking on shipyard mechanic to be more intuitive and just better."

## 0. The start view (do this first, small)
`?empire=new&seed=7`, 25 s in, at 1440×900 ×1: the first house's pale square sits low on the screen, small, just above the
"Place a house by the fire." card and the tray, partly hidden behind them (`.context/director/start83.png` in the
director's worktree, `prague/.context/wt-lights`). The camera comes from `homeCamera()` in `src/app/main.ts` (the
landfall branch, `zoom: 2.7`), possibly changed later by the intro (Home 16) or the guide; find where the view really
settles. Make it about 1.4× closer, centred so the fire, the wreck and the pale square all sit in the middle third of the
screen with the square clearly above the hint card and tray. No card may ever cover a pale square the guide points at:
if the hint card would, it moves. Check at 1440×900, 1280×720 and a phone held upright. Keep the move gentle: no snap
(Derek hates snapping).

## 1. First, see what a player sees (pictures, no code)
Play the shipyard path at full size (`ready=harbour-full`, `ready=ship-shop`, and from a yard of four Docks): hover and
click the yard with and without a building piece chosen in the tray; open its card; build a skiff; grow the yard; open a
ship's card (hover, left-click, right-click); buy and fit a piece in the Shop. Picture every step into
`.context/sea-34/before/` and open them. Write in the Result the list of everything confusing, slow or hidden (for
example: a click on the yard that places a block instead of opening it; right-click as the only way to a ship's card;
a long tier ladder; the card closing after Build; what a locked ship needs being unclear).

## 2. The design (the director's; build it, keep Sea 29's ship card and the rule that the shipyard only builds)
**Clicking the shipyard.** In the builder's view, hovering any part of the yard (the slip's Docks, the small house,
the quay, the tall house, the hull on the slip) outlines the whole yard and shows the hand and a small "Shipyard" tag.
One left click opens its card, even while a building piece is chosen in the tray. The exception is a click on a pale
square of the yard's next part, which builds that part. Pieces placed next to the yard still go down as before. The card
stands beside the yard and never covers it. Esc closes it.

**The shipyard's card, top to bottom** (same frame, fonts and sizes as the existing cards in `src/ui/lights`; never
bigger):
- **Title:** "Shipyard · level 2 of 5" and ✕.
- **The slip, always shown first:**
  - idle: "The slip is free";
  - building: the ship's picture, her name, a progress bar and the seconds left (the yard shows keel, ribs, planks, mast
    as now);
  - launched: "Gull is launched", with "Take the helm" and "Her card".
  The card stays open after Build, so the player watches the bar fill.
- **Ships, one grid of picture tiles** (two or three a row): a big hull picture, her name, a two- or three-word role
  ("Fast scout", "Trader", "Warship"), Speed / Guns / Sight as three small bars, and one price button.
  - What the yard can build comes first, in full colour.
  - What it cannot build yet follows: faded, with a lock, the one thing it needs in plain words ("Needs a small house at
    the yard") and "Show me".
  - Short of gold: the price shakes and says how much more ("62 more gold").
- **Grow your shipyard:** one strip at the foot with only the next step, what it opens and "Show me". The five-rung ladder
  goes: what each level opens is already said on the locked tiles.
- **Your fleet (3):** a button at the foot that opens Sea 29's ship card on its Fleet tab.

**Ships.** Right-click must not be the only way to a ship's card: her hover card's "Her card" button works with a left
click, and Fleet rows open it. Keep left-click on a ship = take the helm (Sea 27). The Shop tab stays on the ship's card,
and the shipyard's foot also has "Shop" (her card's Shop tab on the newest ship).

## Hard requirements
- Every new line goes through `t()` with all nine languages in the same change. Saves keep working (never lose towns).
- The Free build is unchanged: `node tools/digest.mjs | grep -v '^empire\.' | shasum` stays `78d81893…`.
- Targeted tests only (the shipyard, dock, guide and half-hour tests, plus new ones for the click rule and the card's
  rows); typecheck through `tools/turn.sh heavy npm run -s typecheck`. Browser only through `tools/turn.sh gpu`.
- Before/after pictures of every step from §1 go into `.context/sea-34/after/`. Open them at full size beside the other
  cards and check overlaps at 1x (Derek: "Match existing UI").
- Scenes: `ready=shipyard` (a yard of four Docks, gold for a skiff, nothing else open) and `ready=shipyard-built` (the
  yard at level 3 with two ships).
- Write the Result: the confusions found, what changed for each, the pictures, the tests run.

## Result (2026-12-19, this workspace's branch, from lights/main `08a869a2`)

**Done**: §0, §1 and §2. The start view is closer and centred. The shipyard opens with one click on any of its pieces,
whatever is in hand, and glows under the pointer. Its card is now the slip, one grid of ship tiles, one strip saying how
to grow, and Fleet and Shop at the foot. Every picture is from the built game (`vite build`, then `vite preview` on
5420, through `tools/turn.sh gpu`, 1440 × 900 at 1x, seed 7). The pictures are in this worktree's `.context/sea-34/`:
`before/`, `after/`, and the scripts `start.mjs`, `yard-walk.mjs`, `built-walk.mjs`, `ship-walk.mjs`, `small.mjs` and
`lib.mjs`. The Free digest is `78d81893…` before and after.

### §0 The start view (commit `4ffbb0ec`)
- **Why it was far out.** `homeCamera()` asks for zoom 2.7 on the landfall. An Empire world always counts as tall, so
  `fitTops` drew the view back to 1.5. It also lifted the target to y 11.7, which pushed the fire and the square low on
  the screen. That is the view in `start83.png`.
- **What changed.** The landfall view no longer fits tall tops. It opens at zoom 2.1 (1.4 × the 1.5 that was really
  seen). It is centred on the wreck, its cargo, the fire and the guide's first roof square: `openingFocus` takes extra
  points, and main.ts asks `roofSpot` through `lights-main`. On a phone held upright it is also 1.4 × closer
  (`2.17 × aspect`, was `1.55 × aspect`).
- **The move.** The opening film still ends on this pose by its own glide, so nothing snaps.
- **Measured** (the pale square's box; the hint card stays above the tray):
  - 1440 × 900: the square was at y 685–708, just above the card at 743. It is now at 827–883 × 484–516, in the
    middle third.
  - 1280 × 720: now 726–770 × 387–413. The card is at 563.
  - 390 × 844 phone: now 243–268 × 437–452.
- **The hint card.** It already stepped above the House's square. It now also steps above every pale square the guide
  draws, a part's squares too (the yard's, the orchard's): `guide/index.ts`.
- **Pictures:** `before/start-{desk,small,phone}.png` and `after/start-{desk,small,phone}.png`.

### §1 What a player met (pictures in `before/`)
1. **Nothing showed the yard could be clicked.** Hovering it gave no hand, no outline and no tag (`yard-03`, `yard-04`,
   `ship-02`).
2. **A click with a piece in hand built on the yard.** A House went down on the slip and made a stilt house (`yard-07`).
   A Dock was refused with "A dock goes on open water…" (`yard-08`). The opening keeps a House in hand most of the time,
   so the player had to know to put the piece down first.
3. **Only the slip's middle opened the yard.** The click target was a sphere there. The small house, the quay and the
   tall house opened nothing.
4. **After Build, the card shrank to one line.** It said "On the slip: Skiff · ribs going up · 11 s": no bar, no other
   ships, no way to grow the yard. "Show me" was gone while a ship was building. The card also jumped to the yard's
   other side (`yard-10`, `yard-11`, `yard-13`).
5. **"Take the helm" came too early.** The guide said "Take the helm. Your fleet follows you." while the skiff was
   still on the slip, and its arrow pointed at the first boat (`yard-11`).
6. **The grown card was long and said everything twice.** It was about 640 px: two rows of ships (Explore / Fight),
   then a five-rung ladder naming the same ships again (`ship-03`).
7. **What a locked ship needed was hidden.** It was only on the ladder at the foot, never beside the ship.
8. **No launch moment on the card.** Once she was out, the card said nothing of her.
9. **Fleet and Shop were hard to reach.** Fleet was a small "Your fleet" link at the foot. The Shop could only be
   reached through a ship's card. The hover card's "Her card" button did work with a left click (`ship-05`), and the
   Fleet rows had "Her card" (`ship-07`).
10. **The same ship had two names.** Her launch plate (and the fleet's orders) called her "Little Tern", while her card
    and the Fleet tab called her "Heron". Found while taking the after pictures.

### §2 What changed, for each
**1–3: clicking the shipyard** (commit `19cacd2d`)
- New file `src/life/lights/ships/yard-hover.ts`. The yard is met on its own pieces, as boxes in the world: each Dock of
  the slip and the quay; over the slip, room for the hull on it; each house with its storeys and roof. Nothing beside
  the yard counts.
- The click opens the card whatever is in hand. This is a new `always` flag on the town's taps (`taps.ts`, 2 lines).
- The exception: a ray that lands on a pale square of the yard's next part misses the yard, so that click builds the
  part.
- Pieces put down beside the yard go down as before.
- **Under the pointer in the builder's view:**
  - The whole yard glows with the ship's own glow (`pier-helm.css`).
  - The pointer is a hand.
  - A small "Shipyard" tag stands over the highest house, or over the slip if there is no house. It uses the sea's name
    label, a size smaller (`yard-hover.css`).
  - The House's preview is not drawn over the yard.
  - If a ship of hers is under the pointer, she glows instead.
- Before/after pictures: `yard-03/06/07/08` (1 and 2), `built-02/03` (the small house of a grown yard with a House in
  hand: the card opens and nothing is built).

**4, 6, 7, 8: the card** (`src/ui/lights/shipyard.ts` and `.css`; the rows are the pure `yardCardOf`)
- **Title:** "Shipyard · level 3 of 5".
- **The slip comes first**, in one of three states:
  - "The slip is free".
  - Her picture, name and kind, a bar that fills every frame, and "ribs going up · 9 s".
  - For 90 s after her launch: "Heron is launched" with "Take the helm" and "Her card".
- **The card stays open after Build** (`built-08/09/10`).
- **One grid of tiles, two a row.** Each tile has her hull at 52 px, her name, a two-word role (Fast scout, Trader, Far
  explorer, Warship, Flagship), Speed / Guns / Sight bars and a coin price button. The ships the yard builds come
  first, in the order of the tier each needs.
- **Locked tiles** follow: faded, the hull pencilled, a padlock. The next tier's ship says its part ("Needs a dock along
  the shore") with "Show me". Later ones say "Needs shipyard level 5". A yard missing a slip Dock says "Needs its
  missing Dock back".
- **Too dear:** the price shakes and reads "588 more gold" in the refusal red for 1.8 s, and the gold count shakes
  (`built-04`).
- **A slip already busy:** "The slip is busy: one ship at a time".
- **Grow your shipyard:** one strip with only the next step and "Show me". It now works while a ship is building, and
  the pale squares show then too. At the top it says "Your shipyard is as big as it grows: it builds every ship." The
  ladder is gone; `ladderOf` is kept as a pure helper.
- **The foot:** "Your fleet (4)" (her card on Fleet) and "Shop" (her card's Shop on her newest ship).
- **Where it stands:** beside the whole yard and its next part's pale squares. It takes the side with room, else above
  or below (new `yardRect`).
- **Size:** the tier-5 card is now about 590 px (was 640). The yard-small card is about 615 px (was 430), because it
  shows all five ships.

**5: the guide.** New fact `afloat` (her ships launched). "Take the helm" now waits for one
(`guide/steps.ts`, `index.ts`, `half-hour.ts`).

**9: Fleet and Shop.** "Your fleet (n)" and "Shop" are at the card's foot. Her hover card's "Her card" works with a left
click, and the Fleet rows open her card; both already did and are unchanged. Left click on a ship still takes her helm.

**10: one name everywhere** (commit `dfc2c520`).
- Her name now lives in `src/life/lights/ships/names.ts` and `names.lines.ts`: the twelve sea birds, moved out of
  `dock.lines.ts`.
- Her card, her hover card, Fleet, the slip row, her launch plate and Fighting's fleet orders (`nameOf`) all use it.
- Built and checked: the plate says "Heron" and so does her card (`built-10/11`).
- The plate's old four-a-kind names in `launch.lines.ts` are now unused and left in place.

**Scenes** (commit `68de797b`)
- New `?empire=new&ready=shipyard`: four Docks, 250 gold, nothing open.
- New `?empire=new&ready=shipyard-built`: level 3, a skiff and a cog of hers afloat, 1,200 gold, nothing open.
- **Changed address:** the old listed `ready=shipyard` (a chapter 5 town) is now `ready=shipyard-town`. `yard-launch`
  and `yard` start from it. This touches `src/app/ready/ships.ts` and one case label in `src/app/lights-ready.ts`.

**Lines:** 13 new keys in `yard.lines.ts`, all nine languages: `level`, `free`, `launched`, `busy`, `more-gold`,
`fleet-n`, `why-slip`, `why-level`, and `role-{skiff,cog,pathfinder,frigate,galleon}`. The 12 names moved into
`names.lines.ts`.

### Pictures, best to look at
- Before / after: `start-desk.png`; `yard-03` (hover) and `yard-07` (a click with a House in hand); `ship-03` (the grown
  card).
- After only:
  - `yard-09`: the first yard's card.
  - `yard-11`: building, with the bar.
  - `built-04`: too dear.
  - `built-05`: a locked tile's Show me.
  - `built-10`: launched.
  - `built-07`: the foot's Shop.
  - `small-1280x720-card.png`.

### Tests run (targeted, `tools/turn.sh heavy`)
- **New:**
  - `ships/yard-hover.test.ts`: the boxes; met on its pieces from above and from the builder's slant; not beside them;
    a pale square of the next part is the builder's; the taps with a piece in hand (yard taken, another building's card
    not); the hand and no preview over the yard.
  - `ships/scenes/shipyard-scenes.test.ts`: both scenes opened as the shell opens them, and the built yard's card rows.
  - `shipyard.test.ts`: the card's rows (order, shortfall, needs, Show me, slip states, tier 0, cramped, top, names,
    roles).
  - `half-hour.test.ts`: "Take the helm" waits for a ship afloat.
- **Passing:** the above, plus `taps`, `ui/lights/guide/*`, `ui/lights/dock*`, `ships/dock`, `ships/director`,
  `ships/yard`, `ships/scenes/orders` and `tiers`, `fighting/command`, `sea/shop/*`, `app/ready/scene`,
  `app/ready/half-hour/start-fixed`, `empire/lights/stage4`, `beach`, `src/i18n`, `tools/free-graph`.
- Typecheck is clean. eslint is clean on every changed and new `.ts` file.
- **Failing, not mine:** `app/ready/ships.test.ts` route, walled and quay. They fail the same on a clean `lights/main`
  checkout ("Cannot read properties of null (reading 'open')").
- **Not run:** `perf:edit`. Nothing new runs on an edit. Per frame, the yard hover does one `elementFromPoint` (as
  `PierHelms` already does), one ray against each yard's boxes and a few dozen projections. The card checks the slips
  every 12 frames.

### Not done / judgement calls
- **At 1280 × 720 the grown card scrolls.** Its body already has a max-height: "Show me" and the foot are below the
  fold until scrolled. At 1440 × 900 everything fits.
- **The guide note can overlap the card's foot.** The tier-5 card can stand over the right end of the guide's note at
  the bottom by about 35 px (`ship-03`). The same overlap is in the before picture: the card's floor (`bounds.ts`
  `cardBandIn`) does not know the note.
- **Missions' "Take the helm" row** still appears as soon as a ship is ordered (`todo.ts` counts every ship). Only the
  guide's note waits for her launch.
- **The hover card's lines** still say "Click: take the helm · Right-click: her card", with its "Her card" button
  below.
- **Phones:** no hover, so no glow or tag there. A tap opens the card as before.

### Asks
1. **Interface owner:** please look over the `always` flag in `src/life/lights/taps.ts` (a tap target taken with a piece
   in hand, which shows the hand and hides the preview) and the yard card's new placement (`yardRect`).
2. **Platform:** the listed scene `shipyard` is renamed `shipyard-town` in `src/app/lights-ready.ts` (one case label)
   and `src/app/ready/ships.ts`, so that the order's `ready=shipyard` could be the new first yard.
3. **Fighting:** `command.show.ts` names ships through `nameOf`, which now gives her card's name, so the fleet's orders
   say "Heron" where they said "Little Tern". `launch.lines.ts`'s per-kind names could be deleted.
4. **Shared files touched**, each change small:
   - `src/app/main.ts`: `LANDFALL_ZOOM`, the landfall focus with the roof square, no tall-top fit on the landfall, and
     the yard card's `yardRect`, `shipCard`, `shop` and `fleetSize`.
   - `src/app/lights-main.ts`: exports `roofSpot`.
   - `src/life/lights/beach.ts`: `openingFocus` takes extra points.

### Follow-up 34b (2026-12-19): where ships are upgraded
Derek could not find where ships are upgraded. The fixes, on lights/main with Platform 32 merged in:
- **"Upgrade" replaces "Her card"** on every button that opens a ship's card: her hover card, the slip row after a
  launch, and the Fleet rows. This is `dock.upgrade`, already in nine languages; the old `dock.her-card` key is gone.
- **The hover card's hint** now reads "Click: take the helm · Right-click: upgrade" (`dock.hover`, nine languages).
- **"Upgrade ships"** is a new button at the foot of the shipyard's card, first in the row, beside "Your fleet (n)" and
  "Shop" (new line `yard.upgrade-ships`, nine languages). It opens her newest ship's card on its Ship tab. The foot row
  can wrap onto two lines for longer languages.
- **Missions' "Take the helm"** is listed only once a ship is afloat (`todo.ts`, with the `afloat` fact).
- **Pictures** (built game, 1440 × 900): `.context/sea-34b/yard-card.png`, `upgrade-ships-opens.png`,
  `hover-card.png`.
- **Tests:** `ui/lights/guide/*` (a new case in `todo.test.ts`), `shipyard`, `ui/lights/dock*`, `ships/dock`,
  `ships/yard-hover`, `ships/scenes/shipyard-scenes` and `src/i18n` pass. Typecheck and eslint are clean. The Free
  digest is `78d81893…`.
