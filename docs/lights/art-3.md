# Art director, chapters 4 and 5: not alone, and the town works

**Chapter 4: the trader and the towns pass with fixes; the raid is a redo.** The trader is the best
thing in the mode: a small cog with shields and crates coming in to the pier, a paper pill, a small still
card, a striped sail going away (`r1-04-card.png`, `sheet-r1-out.jpg`). The survivor town in its own
clearing is the prettiest object in the world (`r1-08-town-mid.png`). The raid is not yet a thing a
player can watch or play: in three raids the town's gun never fired, the gun I manned looked into my own
houses and could not hit, its bubble wandered and a missed click built a house, three raiders burnt half
the town, and no raid ended inside three and a half minutes.

**Chapter 5: pass with fixes.** The town at work is alive (baskets of apples on heads, sacks, a queue
at a door), the sawpit and the quarry read at once and sit at the right size, the yard's and the ship's
cards are the trader's card, the launch is smooth, and a cog parting the cloud at dusk is the picture
that says "sail into this" (`r4-r04-part-dusk.png`). What breaks it: ships lying through each other at
the pier, Esc throwing the view home, text lying on the town, and scenes that do not show what they
promise.

**The world's look: pass with fixes.** Clear weather by day, dusk, night and dawn, and all four
seasons, are warm, soft and cosy: Derek's bar is met there. Rain and storm turn the cloud grey, and snow
loses the border.

Looked at on the built preview of `lights/main` at 96f1b742 (port 5198), seed 7, 1440×900 at 1x on the
real graphics card, and once at 390×844 with touch. Seven runs (`run1.mjs` to `run7.mjs`), 644 pictures
in `.context/art-3/` (not committed); every file named below is in that folder. Reached with real
clicks, keys and touches; the camera and the sky were set through `window.__lc` (as `&at=` does), the
second raid's gun was taken once through `__lc.defence.man` when its bubble could not be caught. Frame
gaps were logged for every page. Judged only on what a player would see. Sheet frames are numbered from
0 as printed on them.

The five pictures that best show the state of things:

- `r4-r04-part-dusk.png`: a cog on her route at dusk, open blue water behind her, peach cloud, ruins
  under a warm veil. This is the game Derek asked for.
- `r6-s10-sail-11.png`: from the helm, a dark column of smoke over a town coming out of the cloud in
  colour, pencil roofs behind it, two cogs under sail. Chapter 4's promise, kept.
- `r1-04-card.png`: the trader at the pier, her pill and her card. Right.
- `r5-04-gun-view.png`: manning the gun in `ready=raid`. Find the longship.
- `r4-r07-unload-06.png`: the player's cog home from her route, berthed through the visiting trader:
  one knot of three masts under a "Trade" pill, and beside it the crew carrying crates down the plank,
  which is lovely.

## Did art-2's fixes land (those that can be seen from chapters 4 and 5)?

| art-2 fix | Landed? | What I saw |
|---|---|---|
| 1. The map | **Yes, with collisions** | Land in the game's colours, drawn marks about 20 px with names, the boat and the cog marked, a route dotted, a town's mark opens its card (`r4-r05-map.png`, `r1-10-map-town-card.png`). Names run under each other and under a white pill (fix 19 below). |
| 2. The helm by day | **Mostly** | The cloud takes the top 35% (was 50%), the eye is high, she no longer hides her way, the banks are warm and soft (`r6-s02-helm.png`). |
| 4. The boat's lamp | **Yes** | No ring round her anywhere; a lantern at her masthead (`r6-s04-drag-look.png`). |
| 6. The mouse at the helm | **Yes** | A drag looks all round and she holds her heading (32° before and after); the view eases back in about 3.5 s. |
| 8. A find's name at the helm | **Partly** | The paper tag, but from the bow's eye "Found! A wreck" hangs in the sky with nothing by it (`r6-s05-bow.png`). |
| 9. The bow's eye | **Half** | Mast, hull and sail no longer fill it; it is now empty sea under half a screen of cloud. |
| 10. Sea stacks are drums | **No** | Round green-topped drums on every islet (`r4-r04-part-dusk.png` at (700, 200); `r1-08-town-mid.png`, right), and a brown slab tower with no ink (`r6-s10-sail-11.png` at (254–318, 148–235)). |
| 11. M and the map's hitch | **Partly** | First change to the map: frames of 120 to 202 ms; back: 45 ms. |
| 12. Chest and mend bubbles | **Yes** | Paper pills 30 px. |
| 14. The sail's cloth | **Yes** | One canvas tone and a red band. |
| 15. The wake is rings | **For her only** | The skiff has a short V. Cogs, the trader, the longship and the launch still throw fat white rings (fix 14 below). |

Not tried: 3 (the repair, the relight, the lit beacon), 5, 7, 13, 16, 17.

## Scores

| Line | Score |
|---|---|
| Reads as Little City | **4** |
| Cosy and beautiful (the Sky bar) | **4** |
| The story told by what is seen | **3** |
| Motion and timing | **3** |
| The cloud, light and weather | **4** |
| The map | **3** |
| The town at work | **4** |
| The trader and the towns | **4** |
| The raid and the gun | **2** |
| Ships and the yard | **3** |
| The screen's plainness | **4** |
| The phone | **3** |

**Reads as Little City: 4.** The trader's cog, the longship (furled striped sail, shields, oars, a
dragon's head: `r2-ashore-close-0.png`), the sawpit, the quarry, the carriers and Haverstock are the
plain game's hand. Not the same hand: a container quay in a survivor town, with a yellow gantry crane, a
green shipping container and a concrete apron with yellow lines, in a world of cogs and longships
(`r1-08-town-mid.png`, bottom left); the gun's view, drawn in fly mode's big flat faces
(`r6-r02-aimed.png`); the drums.

**Cosy and beautiful: 4.** By day the cloud is cream with lavender shade and soft rounded banks; at
dusk peach over deep blue water (`r4-r04-part-dusk.png`); at night blue-violet with lit windows; at dawn
dusty rose over a periwinkle sea (`r5-00-dawn-wide.png`). Autumn turns the cloud amber and the trees
orange, spring turns it rosy (`sheet-r3-seasons.jpg`). Explored water is a clear blue road and ships open
it as they go (`sheet-r4-part.jpg`). I would sail into it. It falls to 2 in rain and storm (grey), and
the raid as it stands is harsh, not cosy: half the town burning for two minutes.

**The story told by what is seen: 3.** Told well: the trader, her going; a town out of the cloud with
its smoke, from the helm; ruins that stay, black and plain, until paid for (`r5-10-mend-price.png`); a
cog's road of open water on the map. Not told: smoke on the horizon from the town's own view (nothing on
the screen: `r6-s01-smoke-home-wide.png`); the raid's first minute (one faint line, the sail off screen);
the cannon's crew; a hit, a sinking, the end; shipwrights at a hull (not reached, fix 10).

**Motion and timing: 3.** Smooth where it flows: 16.6 ms median everywhere, nothing over 22 ms getting
under way at the helm, nothing over 21 ms in nine seconds of the launch, the card still to the pixel
over three seconds. Bad: one frozen frame of 1.6 to 1.8 s at a deal, three times (fix 3); the gun's
bubble sliding 130 px in a second and a half; a raid that is a minute of nothing and then more than two
minutes ashore; 0.24 to 0.6 s frozen ten seconds after a launch.

**The cloud, light and weather: 4.** Clear weather and the hours: 5. Seasons: 5. Fog: a creamy veil,
cosy. Rain and storm: the cloud goes flat grey-lavender and the strokes fall only in a disc round the
middle of the view (`r3-t04-wx-rain-wide.png`). Snow: white land in white cloud, the lit edge lost, the
town a few specks (`r3-t04-wx-snow-wide.png`). A pale ring lies on the grass inside the player's own
land (fix 15).

**The map: 3.** It is now the game's own drawing and it works: a town's card from its mark, a cog's
dotted route, the boat. The explored world is the middle 30% of the screen; the rest is cream and
lavender marbling at one even grain, a pleasant paper but not banks of cloud. Names collide.

**The town at work: 4.** `ready=chains` at zoom 4 has fifteen to twenty people about, and what they
carry can be read: red apples in a basket on the head, sacks, a queue of four at a door
(`r3-c03-cart-03.png`, `r3-c05-waiting.png`). The sawpit is an open shingled shed with the top-sawyer up
on the log (`r3-w-sawpit-02.png`); the quarry a cut face with shear-legs, a hanging stone and a sledge on
rails (`r3-w-quarry-02.png`). Weak: "Hands wanted" as bare words across a tree; a handcart that is on
screen two seconds because its lanes are one to three squares long; nothing shut in `chains`; the
woodcutter and a stump not in any scene I opened.

**The trader and the towns: 4.** She is a 5 as a thing to watch. What takes the point: the frozen frame
when her blocks are bought; nobody carries her blocks ashore (six bubbles fly); a sold load takes 80 s to
reach her; she shares one berth with the player's cog; Haverstock's container quay; the smoke.

**The raid and the gun: 2.** Good: the longship; raiders with horned helmets and a red banner; the town
burning at night with lit windows, which is dramatic and legible (`r2-ashore-39.png`); the bought
Lightning, a small dark cloud and one bolt (`sheet-r2-bolt.jpg`); the ruins; Mend's pill. Everything else
is in fixes 1, 2, 4 and 6.

**Ships and the yard: 3.** Right: both cards, the hull's slide, the route, the unloading. Wrong: hulls
through hulls twice, Esc, ring wakes, the stock puff at the launch, a cheer too small to see.

**The screen's plainness: 4.** No two boxes overlapped and none left the screen in any scene at either
size (measured). Cards are 264 wide, the welcome card's size; pills 26 px; the Tools tray uses the Build
tray's tiles with a price under each power and a small badge when one is held
(`r5-10-mend-price.png`). Not plain: words lying on the town (fix 9).

**The phone: 3.** Everything fits and every button is 44 px or more: her card (264×206), the yard's
(264×273), the count. The gun on a phone is a cannon cut by the left edge with the stick drawn over it
and houses filling the view (`r7-r03-gun-view.png`); the helm's hint is a three-line card that covers the
stick's knob (`r7-v02-under-way.png`); chapter 5's goal is three lines, 8% of the screen.

## "Bullshit-ass moments", worst first

1. **Manning the gun, you look at your own houses and cannot hit.** (`r5-04-gun-view.png`,
   `r6-r02-aimed.png`, `r6-r-fire-05-b.png`, `r7-r03-gun-view.png`.) In `ready=raid` the Cannon stands on
   the stream side by the fire; the raid lands on the west beach, behind the houses. Taken, the gun is
   laid on the longship through a pink house and a brick house: no sea, no ship, no ring. Twelve shots by
   mouse from the lay it gave me, corrected by its own words: Short, Short, Short, Short, Short, Over,
   Over, Short, Short, Over, Short, Over. Four by finger: Short each time. Turned away from the ship,
   thirteen shots said nothing and showed nothing where they fell (`sheet-r5-shot.jpg`). I never saw a
   hit, a sinking or "Sunk!".
   *Right:* the scene's gun on the shore the raid lands on, with open water over an arc of 120° or more.
   The view never opens on a wall: if a building stands within 4 columns along the lay, the eye rises (up
   0.7 → 1.6) until the water shows. The ring where the ball will fall is always on screen (white, 2 px,
   one column across) and the ship sits in the middle third. Taken, the gun is laid ON a ship that is
   beached or slower than half a column a second, so the first press hits. A ball with no ship near
   still lands: a spout on water or a kick of sand on land, and "Wide". Three hits sink her in under 20 s.
   *Owner:* Defence (the gun, the lay, the view); the scene is Defence's too.

2. **The town's own gun and crew never fire.** (`sheet-r5-crew.jpg`: thirteen seconds at zoom 4.2 with
   the longship coming from 15.4 to 11.6 columns and beaching; `r2-02-gun-close.png`.) Nobody stands at
   the gun, there is no shot and no smoke. In three raids the longship's hull was never touched.
   *Right:* at the warning two crew walk to the gun (seen from the scene's zoom: 12 px figures, one with
   a rammer) and are at it within 5 s. With a ship inside 16 columns they fire every 6 s: a puff 40 px
   across at the muzzle, a spout or splinters where it lands, about one hit in three. If the gun cannot
   bear, the crew stand by it and point, so the player knows to move it.
   *Owner:* Defence.

3. **The game freezes for more than a second and a half at a deal.** One frame of 1,617 ms a second
   and a half after "Buy 18 blocks" (`ready=trader`, between frames 0 and 1 of `sheet-r1-deal0.jpg`); one
   of 1,736 ms when a house block was placed while the sail lay off (`ready=raid`); one of 1,770 ms on
   the phone as a load was sold. Not there when her blocks were bought at a beach in a throwaway with no
   town (worst 25.9 ms), nor placing houses in `ready=town` (62 ms). Opening her card: 111 ms. Taking the
   gun: 107 to 175 ms.
   *Right:* no frame over 34 ms at a deal, a card or a job.
   *Owner:* Rules with Towns (whatever a deal or an edit makes again while she is moored or a raid is
   out).

4. **The gun's bubble wanders, and a miss builds a house.** With the camera still, ten readings 150 ms
   apart: (837, 456), (848, 462), (849, 462), (840, 457), (820, 446), (792, 431), (762, 415), (738, 402),
   (724, 394), (720, 392). In `sheet-r5-crew.jpg` it stands over the gun in some frames and a column away
   over the stream in others. My first real click, on where it had been a third of a second before, fell
   through to the town with Auto in hand and built a block (12 → 11, undo lit: `r2-03-gun-view.png`).
   *Right:* fixed over the breech, 0 px of movement with the camera still, the sea's paper pill at 26 px
   (it is 18 to 21 now). A press within 22 px of any pill never reaches the town.
   *Owner:* Defence (the bubble); Interface (the press).

5. **Ships lie and sail through each other.** The player's cog comes home and berths into the visiting
   trader: two hulls and three masts in one place (`r4-r07-unload-06.png`, `sheet-r4-home.jpg`). In
   `ready=launch` the trader casts off as the hull slides and passes through her at the slip's end
   (`sheet-r5-slide-b.jpg`, frames 8 and 9; `sheet-r4-launch-after.jpg`, 4 and 5). The raiders' longship
   waits "on the horizon" inside Haverstock's harbour, lying through a wreck's reef with her prow in its
   rocks, 60 px from the town that is warning of her (`r2-ship-close.png`; `sheet-r5-in.jpg`, 0 and 1).
   A cog leaving brushes the yard's seaward end (`r4-r01-leave-04.png`). The trader's plank at a beach
   crosses a palm's trunk (`r6-s08-beached-close.png`); in `ready=chains` she lies with her hull among the
   shore houses (`r3-c07-wide.png` at (262, 120)).
   *Right:* one hull to a berth: the trader at the pier's head, the player's ships along its side or the
   quay, a hull's width and a half apart; a ship that finds its berth taken lies off 2 columns until it
   is free. A ship under way keeps 2 columns from any other hull and 1.5 from a find's rocks. The raid
   holds in unexplored cloud at least 12 columns from any town or find. A landing with a building or a
   tree on it is not a landing.
   *Owner:* Ships (berths, ways); Towns (the trader's mooring); Defence (where the raid holds).

6. **The raid is a minute of nothing, then more than two minutes of burning, and no end.**
   (`r2-warn-09.png`, `sheet-r2-ashore.jpg`.) At the scene's view the warning is one line of bare 13 px
   text for five seconds and nothing else: the sail is 45 columns away and off the screen for 60 s. Three
   raiders, warned of, with a cannon standing, burnt four buildings in one raid and six in the other two
   (both stalls, the shop, the bakery, the mill, a house): people 28 → 20, happiness 68 → 38, the rate
   4.5 → 0.8. She beached at 76 s, was recalled at about 165 s and was still leaving at 207 s; no run of
   three reached the end line.
   *Right:* at the warning a small paper tag with a longship on it (26 px) sits at the screen's edge on
   her bearing until she is on screen; the bell. The first raid is a fright, not a loss: three raiders
   fire one building at most and are aboard within 60 s of beaching; later raids at most one building a
   raider. The end line comes within 5 s of the last raider aboard, on paper, and stays 6 s. A torch that
   reads from the scene's zoom: a warm point never under 6 px with a 1-column pool at night (it is 8 px at
   zoom 4 now: `r2-ashore-close-2.png`).
   *Owner:* Rules (what a raid may burn, how long); Defence (the pace ashore, torches); Interface (the
   tag, the lines).

7. **Rain and storm turn the cloud grey; snow loses the border.** (`r3-t04-wx-rain-wide.png`,
   `sheet-r3-weather.jpg` frames 0 to 5, `sheet-r6-helm-sky.jpg` 0 to 2.) In rain the cloud is a flat
   grey-lavender (about #b9b9c9), darker in a storm: the grey Derek called aggressive. The strokes are
   dense and dark and fall in a disc round the view's middle: at zoom 1.1 the corners are dry. In snow
   the land is white in white cloud; the edge of what is yours cannot be found; the flakes are 6 px ringed
   dots, like static.
   *Right:* rain keeps the cloud's warmth: lit #e9dfd6, shade #c3bfd6, never more than 12% darker than
   clear. A storm is deep violet-blue (#8f8ab8) with the warm rim kept. Strokes at 60% of today's ink,
   over the whole screen. In snow the cloud stays a step darker and cooler than the snow (#dcd6ea against
   #f6f4f0) and the lit edge keeps a warm rim 2 px wide (#f3d9b0); flakes 3 px, no ring, half as many.
   *Owner:* Look.

8. **Smoke on the horizon cannot be seen from the town.** At the landing's view by day there is none on
   the screen (`r6-s01-smoke-home-wide.png`); half way to the town it is a ghost 40 by 90 px at about 6%
   contrast (`r6-s01-smoke-between.png` at (385, 510)); over the town itself a pale blob at about 8%
   (`r6-s01-smoke-at-town.png`). From the helm the same smoke is a dark twisting column and perfect.
   *Right:* from the builder's view the column is drawn above the cloud, not under it: warm grey-violet
   (#9a8fa6) at 45%, 30 px wide and 120 tall at zoom 1.8, leaning with the wind. While the town is off
   screen and unmet, a 30 px wisp at the screen's edge on its bearing. Gone once the town is met.
   *Owner:* Towns (the smoke); Look (above the cloud).

9. **Words lying on the town.** The raid's warning, bare 13 px ink across grass and tufts
   (`r2-warn-09.png` at (1184, 102)). "Hands wanted", bare 11 px ink across the tree behind each board at
   zoom 4.2 (`r3-t02-mill-0.png` at (674, 377) and (786, 441)), still there with four people round the
   boards five seconds after the hives were staffed (`r3-t02-mill-open.png`). The letters "RA" drawn in
   the world by the longship's prow (`r2-ashore-close-0.png` at (655, 360)). "Repair the boat · 20 blocks"
   as a long pill over a wreck in chapter 5's scenes, cut by the screen's top in `ready=works`
   (`r3-c07-wide.png`, `r3-w00-open.png`). "Found! A wreck" in the sky from the bow.
   *Right:* every word on paper: the passing line is the goal line's card at one line (13 px on #fdfaf3,
   ink border), never bare. No lettering over a board at any zoom: the board's own hand says it, and the
   board comes down as the worker reaches the door. No letters in the world. A pill is an icon and at
   most two words, 26 px high.
   *Owner:* Interface (the line, the lettering); Work (the board's going); Defence (the letters); Voyage
   (the repair pill, the tag).

10. **Esc closes a card and throws the view home.** With the yard's card open at zoom 3.2, one Esc
    closed it and reset the camera to the town (`sheet-r4-keel.jpg`, frame 0 against 1), so the keel
    just laid was lost from view. It is why the shipwrights are unjudged.
    *Right:* Esc closes the top card and nothing else; with no card open it resets the view.
    *Owner:* Interface.

11. **Mend charges for a ruin under the cloud.** With Mend in hand over blank night cloud, 38 columns
    from the fire, the pill read "1 block" and a click paid it (11 → 10): an old-empire ruin nobody can
    see (`r2-10-mend-price.png`).
    *Right:* no price and no payment where the land is not clear.
    *Owner:* Defence.

12. **A container port in a survivor town.** (`r1-08-town-mid.png`, bottom left.)
    *Right:* survivor towns are grown without the crane, the containers and the concrete apron: timber
    quays, sheds, at most a wooden treadwheel crane 2 columns high.
    *Owner:* Towns.

13. **Nothing is carried when her blocks are bought, and a sold load takes 80 s.** Buying: six white
    bubbles fly from her deck to the Blocks tile in two seconds; nobody steps ashore
    (`sheet-r1-deal0.jpg`, frame 1). Selling: in 25 s of watching the pier nobody came
    (`sheet-r1-deal1.jpg`); on the phone the gold came 80 s after the tap (`sheet-r7-pier.jpg`, frame 28).
    At the pier she has no plank (`r1-02-moored-close.png`).
    *Right:* a plank at every mooring. Bought: two of her crew carry three crates down it to the pier's
    foot in 6 s and the block cards leave the stack as each crate is set down, half a second apart. Sold:
    the first carrier is at her plank within 20 s of the tap (from the nearest staffed producer, or her
    crew go to fetch by handcart), and the crates are seen going aboard.
    *Owner:* Towns (the carrying); Interface (when the cards fly).

14. **Fat white rings for a wake; needles for the wind.** Cogs, the trader, the longship and the
    launched hull throw rings 5 to 8 px thick and 150 px across (`r4-r01-leave-04.png`,
    `r2-ashore-13.png`, `sheet-r1-out.jpg`). The wind's streaks are hard outlined white needles 80 to
    430 px long lying on the water like poles (`r6-s05-bow.png`, `r6-s10-sail-11.png`).
    *Right:* every ship has the skiff's wake: a short V and a trail, strokes 3 px, gone in 2 s, 40% at
    night. Streaks 30 to 60 px, 1.5 px, white at 35%, no outline.
    *Owner:* Ships and Towns (wakes); Voyage (streaks).

15. **A pale ring on the grass inside your own land.** A soft cream arc about 20 px wide, centred on
    the fire, with clear grass on both sides (`r2-warn-09.png` across (500–1100, 130–200);
    `r6-s01-smoke-home-wide.png`, two arcs; `r3-t01-boat-06.png`). Derek had the pencil ring taken out
    for not being the real border; this one is not the border either.
    *Right:* the cloud's rim only where clear land meets land that is not.
    *Owner:* Look.

16. **The launch: a stock puff, a cheer nobody can see, the trader in the way.** The staging comes
    down in four white puff blobs, the effect used for dust everywhere (`sheet-r4-launch.jpg`, frame 3);
    the hats and the cheer cannot be made out at the scene's zoom 3.4; one frozen frame of 244 ms (607
    with other pages open) about ten seconds after.
    *Right:* her own effects: the props knocked away and falling, a rope dropped, shavings; three hats 6
    px across thrown a column high; her splash a sheet of spray, not rings. No frame over 34 ms.
    *Owner:* Ships.

17. **Scenes that do not show what they promise.** `ready=chains` has nothing shut, so no "Hands
    wanted"; its cart lanes are one to three squares long; it has no stump. `ready=raid` looks at the gun
    while the raid lands on the other side of the town a minute later. `ready=launch` times the trader's
    leaving to the slide. Chapter 5's scenes show the boat still a wreck.
    *Right:* `chains` with one producer shut beside its open twin, one paved lane of 10 squares or more
    with a cart on it, and a tree coming down in the first 15 s; `raid` opening on the landing shore with
    the sail on screen within 10 s; `launch` with the pier empty; the boat mended in every scene from
    chapter 4 on.
    *Owner:* Work, Defence, Ships, Pieces (each its scene).

18. **The yard's card.** "Needs a slip of 8" runs to the card's edge, on the phone too
    (`r4-s01-card.png`, `r7-y01-card.png`); the rules counted this slip of six as 8 (since mended on the
    trunk, 717e7e10). On the slip it carries a thin bar
    (`r4-s02-building-card-crop.png`): the hull itself is the bar.
    *Right:* the reason on its own line inside 12 px of padding; no bar: "On the slip: Cog" and the
    hull.
    *Owner:* Ships.

19. **The map's names collide, and a pill sits on it.** "A wr…" under a white square pill at (801,
    541) and under "Old ruins"; "Haversto…" under the cog's mark; a town's card over the beacon's name
    (`r4-r05-map.png`, `r1-10-map-town-card.png`). The cloud is one even marbling.
    *Right:* a name is drawn only when its box is free (nearest the middle wins), else on hover or tap;
    no pills on the map; the cloud on the map in banks three to five times larger than today's grain,
    with the same rounded edge as in the world.
    *Owner:* Look (names, cloud); Interface (the pill).

20. **Drums and boxes.** Art-2's fix 10 as written, and the slab tower.
    *Owner:* the generator's owner (Voyage); Look (no fill without a line).

21. **The phone's gun and helm.** As scored. *Right:* in portrait the gun's eye sits on the barrel's
    line with the gun in the bottom middle and the stick clear of it; the helm's hint is one line (26 px)
    and goes after the first push of the stick; chapter 5's goal in two lines at most.
    *Owner:* Defence, Voyage, Interface.

22. **Small things.** "Sell a load of apples: 39 gold" breaks with "gold" alone on a second line
    (`r1-04-card.png`): keep the button one line (shorten to "Sell apples: 39 gold"). The player's own
    boat lies beside the trader as big as she is, hull 110 by 250 px against 100 by 270
    (`r1-02-moored-close.png`): a skiff should be two thirds of a cog. E beside a find's pill was not seen
    to do anything while "She sails there by herself" was up. The ship's card touches the wheel pill above it
    (`r4-r03-ship-card.png`). The bow's eye is empty: take it out.

Not seen, so not judged: a hit, a sinking, "Seen off." or any end line; a town's banner changing; the
town being met; shipwrights at a hull close up; the woodcutter; a settler opening a shop close up (the
people came and the count rose 24 → 28); a galleon; the skiff at her own helm; Mend finished; sound.

## What is right and must not be changed

- **The trader**: her cog (shields, crates, two crew, the red and white flag), her coming in over a
  quarter of a minute, the "Trade" paper pill 75 by 26, the card (264 wide, a flag and "Haverstock's
  trader", two rows, two buttons, no timer, still to the pixel), "✓ Bought", her striped sail going away.
- **A town's card on the map**: name, stance and five pips, "Makes" and "Wants" as two small pictures,
  one line, "Give 50 gold" and "Sail there" (`r1-10-map-town-card.png`).
- **Haverstock**, but for its port: terraces, the red and white lighthouse, the white banner on its
  rock, long timber piers, rowboats, a fisherman.
- **The cloud in clear weather**: cream and lavender by day, peach at dusk, blue-violet at night, rose at
  dawn; the soft rounded banks; the seasons' casts. And fog.
- **Explored water as an open blue road**, ships opening it as they go, the pencil ghosts of ships and
  roofs inside the cloud.
- **A town out of the cloud from the helm**, with its smoke (`r6-s10-sail-11.png`).
- **The helm**: W to full way in about three seconds, drag to look, the wheel, the view easing back;
  "Leave" and one line; the lantern; her V wake.
- **The town at work**: baskets on heads, sacks, the queue at a door, the loads by the stall's counter,
  the handcart by the mill; no coins for any of it.
- **The sawpit and the quarry**, as drawn and at their size.
- **Bubbles**: one size (36 px), white, one look.
- **The longship and the raiders**; **the town burning at night**; **the ruins**, charred and plain;
  **Mend's pill** at the cursor ("2 blocks", 80 by 22, the fire pill's manner); **the Lightning** (a
  small cloud, one bolt, a badge on the tile while one is held).
- **The Tools tray**: the Build tray's tiles, prices under the powers, red when short.
- **The yard's card and a ship's card**, in the trader's manner; the keel laid within two seconds of
  Build; the hull's slide stern first; the cog setting her sail and coming back alongside.
- **Unloading**: the plank, the crew, the crates stacked at the pier's foot, and one coin for a load
  sold (one-time).
- **The frame pacing** outside the freezes: 16.6 ms median, a placed house at 26 ms.

## Five small cosy things to add

1. **Her crew come ashore.** While the trader waits her two hands step down the plank: one sits on a
   crate at the pier's foot and fishes, the other walks to the stall and back with a loaf. Two children
   come to look at the ship and are waved at. When she casts off, whoever is on the pier waves.
2. **The light that answers.** The first dusk after a town is met, when the landing's fire is fed, a warm
   point shows in the cloud on that town's bearing, winks three times and stays: their lighthouse. Every
   dusk after, it is there. No words.
3. **Birds out of the cloud.** When a ship's bow opens cloud that has never been opened, six or eight
   white birds lift out of the bank ahead of her, wheel once and settle back further on. Only on new
   water, so a first voyage is full of them and a trade route is quiet.
4. **The night watch.** After dark one watchman with a lantern walks the shore path, climbs to the
   Cannon, leans on it and looks out to sea, then walks back. When a raid is coming it is he who swings
   the lantern and runs for the bell, so the warning is something seen.
5. **Noon at the yard.** While a hull is on the slip, at midday the shipwrights put down their tools and
   sit in a row along the slip's edge with their legs over the water; a child brings a basket from the
   bakery; gulls gather. A quarter of a minute, then back to work.
