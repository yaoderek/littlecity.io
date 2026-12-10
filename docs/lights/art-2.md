# Art director, Stage 2: into the mist

**Verdict: redo.** Seven of the nine lines are below 4. The world of chapter 3 is right and parts of it
are lovely: a wreck drawn in pencil in the mist, the dead beacon on its headland with ruins behind it, a
whole shore coming up in colour (`r2-10-lying-off.png`, `r2-11-beacon-lit-close.png`). What joins those
pictures together is not yet a game. The repair is a cut, the relight is a six-pixel dot and then a
pop, half the screen at the helm by day is blank paper with the sail over the thing being sailed to,
two of the finds are names with nothing drawn, and the map is a pixel chart with web-map pins that
cannot be clicked. The redo is of the map, the helm's view by day and the three set pieces (repair
and launch, the find's moment, the relight). The world, the finds' drawings, the cards and the bubbles
stay.

Looked at on `lights/main` from f2a71f49 to e599372f, seeds 3, 7 and 11, at 1440×900 at 1x on the real
graphics card, and once at 390×844 with touch. Six runs (`run1.mjs` to `run6.mjs`), about 730 pictures
in `.context/art-2/` (not committed); every file named below is in that folder. Reached with real
clicks, keys and touches; 95 seconds of the sailing steered by hand with real keys (A and D held as a
player holds them); the long legs otherwise stepped quickly by the boat's own rule through "Sail there".
The sixth run (the whole voyage in real time) was cut 58 seconds into the sailing when
`lights/x-walkers` was merged under the dev server and the page reloaded. Judged only on what a player
would see. Frame numbers are the ones printed on each sheet, from 0.

The three pictures that best show the state of things:

- `r2-10-lying-off.png`: the dead beacon on its headland, ruins in pencil behind it, the boat at the
  sand, "Relight · 900 gold". This one is right.
- `r1-found1-03.png`: the helm by day at the moment a wreck is found. Find the wreck.
- `r3-03-map.png`: the map.

## Did art-1's fixes that touch chapter 3 land?

| art-1 fix | Landed? | What I saw |
|---|---|---|
| 1. The opening does not show a boat run aground | **Yes** | At chapter 3 the wreck is a hull 90 pixels long on open sand with a snapped mast, a torn sail and timbers round it, on seeds 3 and 7 (`r1-00-open.png`, `r2-00-open.png`). |
| 3. Things flying to the interface go grey in the mist | **Yes** | The wreck's block cards and coin keep their colour all the way over the mist and the Blocks count bumps (`sheet-r1-chest-crop.jpg`, last four; `sheet-r2-chest.jpg`). |
| 4. The hands are clutter | **Yes for the sea's bubbles, no for the finds'** | Repair, wheel and Relight are paper pills 26 pixels high (`tile-misc-b.jpg`). The chest and the mend bubbles are white discs 75 to 80 pixels across (fix 12). |
| 6. From the player's eyes the mist is a blank cream band | **No** | At the helm by day the top 45 to 50% of the screen is flat mist (#e3e0d9) with nothing in it (`r1-06-sailing.png`, `r1-07-eyes.png`). Fix 2. |
| 11. Every house hitches | **Yes, here** | The beacon's light spreading: no frame over 31 ms on seed 11, one of 53 ms on seed 7. But 73 ms as she is launched, and 80 to 119 ms every time the map goes back to 3D (fix 11). |
| 12. Stage 1's interface sits on the map | **Yes** | No tray and no hands on the map (`r3-03-map.png`). |
| 14. "Discovered!" cannot be read | **Yes** | "Found!" is ink on a paper tag, 145 by 85 (`tile-misc-b.jpg`). |
| 15. Phone: the home view cuts the island | **Yes** | The island fits the width (`ph-00-open.png` in `tile-ph-a.jpg`). |

Not tried: the refused ghost (13), the houses' lights (5), dusk at the opening (2).

## Scores

| Line | Score |
|---|---|
| Reads as Little City | **4** |
| The story told by what is seen | **3** |
| Motion and timing | **3** |
| The mist and light | **3** |
| The map | **2** |
| The helm and sailing, for two minutes | **3** |
| The finds as art | **3** |
| The screen's plainness | **4** |
| The phone | **3** |

**Reads as Little City: 4.** The relit shore is the plain game's hand at its best: terraces, a stream
with reeds, sheep, flowers, broken marble under ivy (`r2-11-beacon-lit-close.png`,
`r2-14-ruin-close.png`). The boat, her helmsman, the wreck on its reef, the gulls, the rower and the
cards are the same hand. Not the same hand: the generator's sea stacks and reef rocks, which are plain
drums three and four high (`r2-14-ruin-card.png` at (1100–1250, 550–800);
`r2-06-wreck-art-close.png` at (530–620, 370–570)); the sail's cloth, a board with grey squares on
it (`crop-r1-sail-2x.jpg`); the map (its own line).

**The story told by what is seen: 3.** Told well: a wreck in pencil ahead of the bow
(`r2-02-wreck-found-eyes.png`), then in colour as she comes up to it (`sheet-r5-toward-land.jpg`); a
dark tower on a headland; two pools of colour in a grey world after the relight
(`r2-12-shore-clear-wide.png`), which says "light as territory" without a word. Told in words only, or
not at all: the repair (one frame); who relights the beacon (a red cap 6 to 10 pixels high); a shoal
and a bottle (named, belled, pinned, and empty water: `tile-r5-finds.jpg`); the rough sea (a hint line
over calm water: `tile-r5-rough.jpg`); a beacon burning by day (the dead one with an orange stripe).
In a game called "The lights went out" the boat that carries a lamp has no lamp drawn on her.

**Motion and timing: 3.** Smooth where it flows: in two and a half minutes at the helm (runs 1 and 5)
the only frames over 34 ms that were not my own recordings were one of 36 to 38 ms each time a find was
found; the glide down to the helm in 1.0 s and up in 0.9 s with none over 24 ms (`sheet-r1-helm-in.jpg`,
`crop-r1-leave.jpg`); the sail run up in a second (`sheet-r1-under-way.jpg`); the heel in a turn
(`sheet-r1-turn.jpg`); the change to the map and back, 0.47 to 0.55 s every time, the turn leading
the cross-fade (`sheet-r3-to-map.jpg`). Bad: the wreck becomes a whole boat in one frame and then
turns about its own middle on dry sand (`crop-r6-launch.jpg`, `crop-r1-launch.jpg`); the dinghy and the
helmsman pop in; the light crosses ten columns in a quarter of a second, a second before the lamp is
more than an ember (`crop-r3-relight-b.jpg`); M throws the view from zoom 1.8 to 0.49 in 120 ms
(`sheet-r3-m-in.jpg`, first four); a frame of 80 to 119 ms on every return from the map.

**The mist and light: 3.** From the builder's view it is a 5 and should not be touched: still, grained,
cool, shapes in pencil under it, lilac at dawn, warm-grey at dusk, the darkest tone at night with a warm
rim (`r2-04-card-wreck.png`, `tile-r2-night.jpg`, `r2-13-night-wide.png`). From the water by day it is
a wall: flat paper over half the screen, the sea blue for 4.5 columns and then washed out, the far shore
a row of grey boxes with no line round them (`r2-02-wreck-found-eyes.png` at (575–760, 250–320)). The
boat's lamp is drawn with the same pencil ring as the empire's edge and reads as a third small
territory, in the world and on the map (`r1-11-wreck-close.png`, `r2-06-wreck-art-close.png`, frame 1
of `tile-r3-maps.jpg`). At night the relit beacon gives its own island nothing: a pale
wedge four columns long, and once a turn the wedge is drawn down over the tower (`crop-r2-beam.jpg`,
last frame).

**The map: 2.** What landed is real: no frame, the same mist, the fixed time, lamps that glow at night
(`crop-r3-map-2x.jpg`, right). As a game map it fails. The coast is stairs of six pixels with a
three-pixel brown line; buildings are coloured squares; every find, of whatever kind, is the same red
teardrop with a white glint (#dc5841), the pin of a web map, and it stands on the lit lamp and hides
it. There is no boat on it. Nothing on it has a name. A click or a tap on a pin does nothing (a click
at whole-world zoom, a tap on the phone; in the code `PINS_IN_DOM = false` took the buttons away and
nothing took their place), so a find's card and "Sail there" cannot be reached from the map at all.
The 3D view one notch before the change is far more beautiful than the map one notch after
(`tile-r3-maps.jpg`, frame 0 against frame 2). The whole world is 95% blank cloud with a grey
crosshair in it (`r3-03-map-world.png`).

**The helm and sailing, for two minutes: 3.** See "Sailing for feel". Where there is coast and
wreckage alongside it is a pleasure to watch (`tile-r6-voyage.jpg`, `sheet-r5-toward-land.jpg`); in
open water it is one picture for half a minute (`tile-r1-sail.jpg`). At dusk, dawn and night, when
there is a sky above the mist, the same view is handsome (`tile-r5-dusk.jpg`, frame 0 of
`tile-r3-night-helm.jpg`).

**The finds as art: 3.** The dead beacon is a 5: octagonal dark stone (#4a413d), bands, slits, cage
and dome, cold on its stepped headland (`r2-10-lying-off.png`; on a beach on seed 11, frame 3
of `tile-misc-a.jpg`). The wreck is a 4: ribs, sprung planks, crates, a torn sail, gulls, foam
(`crop-r1-chest-1x.jpg`), spoiled by the player's boat lying through it. The ruins are a 4: broken
marble, ivy, a fallen fluted column, a sun stone, crows (`r2-14-ruin-close.png`), but on seed 7 they
stand behind the beacon and their mend bubble seems to be the beacon's. The relit beacon is a 2 by day
and a 3 at night. The shoal and the bottle are a 1: there is nothing.

**The screen's plainness: 4.** At the helm the screen is "Leave" and one line of hint: right. The
find's card is small, says one thing and offers one button (`r2-04-card-wreck.png`). Not plain: the
chest and mend bubbles; the moment of the relight, when the gold, the next chapter's goal, two "Found!"
tags, a mend bubble and the wheel bubble all arrive in one frame (`tile-r2-relight-spread.jpg`, frame
2); the find's name at the helm, a pill at the top edge 400 pixels from the find.

**The phone: 3.** It works by finger: the bubbles, the stick (two pushes set full sail; held right she
turned 26° in 2.4 s), the card, "Sail there", Relight (`tile-ph-a.jpg`, `tile-ph-b.jpg`). In portrait
the sail covers the middle third of the view ahead; the helm's own eyes put a red bar across the top of
the screen; the beacon is off screen when she arrives at it; the map's pins pile into one clump and
cannot be tapped.

## Fix list, most important first

1. **The map is a pixel chart with web-map pins, and the pins are dead.** (`r3-03-map.png`,
   `crop-r3-map-2x.jpg`, `r3-03-map-world.png`, frames 6 to 8 of `tile-ph-b.jpg`.) What is wrong is in
   the map's line above.
   *Right:*
   - The land as the game draws it. Either keep drawing the real world from straight overhead down to
     zoom 0.25 (it is already beautiful at 0.6: `r3-03-before-map.png`) and let the painted chart take
     over only below that; or paint the chart at 12 pixels a column or more, coasts rounded (corner
     radius half a column), one ink line 1.5 pixels wide with the pen's wobble, a 2-pixel cliff-brown
     band on the south and east of each terrace, crowns as 8-pixel blobs, a house as a 10-pixel roof in
     its own colour.
   - Each mark a small drawing in ink and wash, 22 to 26 pixels, one per kind: a heeled hull with a
     mast stump; a broken column; three fish; a bottle; a fir; a dark tower; the same tower with a warm
     lamp and four short rays once relit. No teardrops. A picked-clean wreck at half strength.
   - The boat always on it: hull and striped sail, 22 pixels, turned to her heading.
   - A click or tap on a mark opens the find's card (32 pixels to hit with a mouse, 44 with a finger).
     Marks closer than 20 pixels merge into one with a count. The find's name beside its mark on hover,
     and for 3 s when first found.
   - The goal's star in warm ink (#c98a2b), 16 pixels, by day as well as night.
   *Owner:* Look (the chart, the marks, the boat); Finds (the card from a mark).

2. **At the helm by day half the screen is blank, and the sail hides what she is sailing to.**
   (`r1-found1-03.png`, `r1-06-sailing.png`, `tile-r1-sail.jpg`, frames 4 to 6 of
   `sheet-r2-sailthere.jpg`.) The horizon is at y = 450 of 900 and everything above it is #e3e0d9. The
   sea is in colour for 4.5 columns, three seconds of sailing. The square sail, 150 by 145 pixels, sits
   dead centre over the bow: the wreck just found is a pencil scrap at (820, 425) behind it, and it
   stays behind the sail all the way in.
   *Right:*
   - The chase eye higher, further back and off her line: up 2.4 → 3.4, back 7.2 → 8.5, pitch −9°
     → −15°, 1.2 columns to port, looking at a point 6 columns ahead of her bow. The horizon then
     sits 36 to 40% down, she sits right of centre, and the water ahead of her is open.
   - The yard braced 25° to the wind's side, so the sail never squares up across the view.
   - From the helm the sea in colour (washed half-way to the mist) out to the 14 columns she sees,
     fading over the last 4.
   - The mist as a bank, not a wall: the day's sky colour at 60% strength in the top fifth of the
     screen, grading down into the mist's grey, as dusk (#e2c4b1 over #a69b9b) and night (#585d8a over
     #34353a) already do.
   - Seen shapes from the helm in pencil at 55 to 60% of full ink (about 25% now). Where a shape's line
     has faded, its fill is not drawn either: no grey boxes.
   *Owner:* Voyage (the eye, the yard); Look (the sea's reach, the sky over the mist, the pencil).

3. **The chapter's three moments are a cut, a dot and a pop.**
   - **The repair and the launch.** One frame after the click the wreck is a whole boat with a helmsman
     in her (`crop-r6-launch.jpg`, frames 2 to 3). A second later the hull turns 100 to 200° about its
     own middle on dry sand with nobody near it (frames 17 to 29; `crop-r1-launch.jpg`, 3 to 7), sits
     for three seconds, and on seed 7 slides away along the beach half on the sand
     (`crop-r2-launch.jpg`, 7 to 12). One frame of 73 ms as she takes the water.
     *Right:* six to eight seconds. If the wreck is off screen or under 120 pixels long the view glides
     to it first (0.6 s). The 20 blocks fly from the count to the hull. Two or three settlers walk to
     her; 2.5 s of mending, a hammer stroke and a puff twice a second, the pale planks going on one at a
     time, the mast stepped over 0.6 s. They put their shoulders to her and she goes stern-first
     straight down the sand (1.5 s, easing in), a ring of water as she floats and a small settle. Only
     then does the helmsman step aboard. She never turns on the sand, and no frame is over 20 ms.
     *Owner:* Voyage.
   - **The relight.** At the zoom the game leaves the player at, nothing is seen to happen for 6.5 s
     (`crop-r2-relight-row.jpg`). Close up (`crop-r3-relight-a.jpg`): a dinghy pops in beside the hull
     and moves one column; a figure 6 to 10 pixels high walks over the grass and vanishes into the
     tower's wall. Then the gold goes, the goal line becomes chapter 4's, the tags and bubbles arrive
     and the light crosses the view, all in one frame, a full second before the lamp is more than an
     ember (`crop-r3-relight-b.jpg`, frames 2 to 12).
     *Right:* the view eases in until boat and lamp are about 500 pixels apart (0.8 s). The settler
     carries a lit torch, a warm point (#ffb347) never under 10 pixels with a pool one column wide, so
     the eye can follow him at any zoom. The dinghy is lowered from her side. He goes in at a door that
     faces the landing; the tower's slits light one by one from the bottom over the 3 s of the climb.
     The lamp: 0.4 s of nothing, a spark, a flare to one and a half times its size for 0.3 s, then it
     settles, and the bell. Only then does the light go out from the lamp, over 2.5 s, eased out, a
     front the eye can watch with the pencil ring riding on it. The gold is taken when Relight is
     pressed. The next chapter's line comes 2 s after the light has finished; the "Found!" tags after
     that, one at a time, 0.6 s apart.
     *Owner:* Voyage (the row, the climb, the order); Finds (the lamp); Look (the spread's 2.5 s).
   - **The lit beacon.** By day it is the dead one with an orange stripe (#e08a3b) in the cage
     (`r2-14-ruin-close.png`). At night its beam is a pale wedge four columns long, its island is as
     dark as any other, and once a turn the wedge is drawn down over the tower (`crop-r2-beam.jpg`,
     frame 7).
     *Right:* a flame standing above the cage's rim, 1.3 times the cage's height, flickering ten times
     a second; a thin smoke; the stone under the gallery warmed (#4a413d → #5a4f45); the keeper's fire
     burning at its foot. At night a warm pool 5 columns round its foot and a warm beam (#ffe2a0 at
     35%) 12 columns long that lights the water it passes over, not drawn while it points within 30° of
     the camera.
     *Owner:* Finds.

4. **The boat's lamp reads as owned land, and there is no lamp.** (`r1-11-wreck-close.png`,
   `r2-06-wreck-art-close.png`, frame 1 of `tile-r3-maps.jpg`, frames 3 and 5 of
   `tile-r3-night-helm.jpg`.) Its edge also breathes in and out by about 50 pixels roughly once a
   second as the field catches up with her (quiet, not a flicker).
   *Right:* no pencil ring round her. Her pool has a soft edge (falling off over its last 2 columns) at
   70% of lit land's clearness, and moves with her every frame. On the map no clear disc for her at
   all: only her mark, and the pencil of what she has seen. A lantern at her masthead: a warm point of
   6 pixels by day; at night a glow, and a warm pool 2 columns wide on the water that swings with her
   roll.
   *Owner:* Look (the ring, the pool, the map); Voyage (the lantern).

5. **She lies through the wreck; "Sail there" can leave her out of its reach.**
   (`r2-06-wreck-art-close.png`, `crop-r1-chest-1x.jpg`.) Leaving the helm beside a wreck she comes in
   against the reef and her hull passes through the wreck's, on seeds 3 and 7, under a 75-pixel chest
   bubble: one lump. On the phone run she came in instead at a beach about 5 columns off, no chest
   showed for 16 s, and the wreck's card offered "Sail there" again (frames 10 and 11 of
   `tile-ph-a.jpg`).
   *Right:* a find's drawn hull and rocks are solid to her, with 1.5 columns of keep-off. Left within a
   find's reach she lies where she is (no mooring to a beach), 2 to 3 columns off, beam-on to it.
   "Sail there" ends there with her sail down, so the chase view shows the find beside her.
   *Owner:* Voyage.

6. **A touch of the mouse cancels "Sail there"; a click flips the view.** Measured in run 5: moving
   the pointer 60 pixels cleared her course; one click anywhere put the view into the helm's own eyes.
   A player who has just clicked "Sail there" has the mouse in hand.
   *Right:* the mouse steers only while its button is held and it has been dragged 8 pixels or more. A
   plain click does nothing. Only A, D, a drag or the stick take the helm back, and the hint says so
   once ("You have the helm").
   *Owner:* Voyage.

7. **Finds with nothing to see.** A shoal and "a bottle with a chart in it" are named at the helm and
   pinned on the map, and there is only water (`tile-r5-finds.jpg`, frames 0 to 2); a tap there
   opens nothing. The rough sea is the hint "The sea is too rough out here: she turns back" over the
   same calm water (`tile-r5-rough.jpg`, frames 0 to 2).
   *Right:* a shoal is a patch 3 columns across of darker water (#a7d1f0 → #7fb6dd) with five to eight
   fish shadows circling, a fish jumping every 3 to 5 s and two gulls wheeling over it. The bottle is a
   green corked bottle half a column long, bobbing, with a glint every 2 s. Each has its card. Until
   they are drawn they are not named, belled or pinned. The rough sea, from the first of it: wave marks
   twice as long and twice as many, white caps, her bow pitching ±6°, the mist ahead 15% darker.
   *Owner:* Finds (shoal, bottle); Voyage with Look (the rough sea).

8. **A find's name at the helm is a pill at the top edge.** "A wreck", 100 by 34 pixels at (720, 30)
   (`r1-found1-03.png`); the wreck is 400 pixels below it.
   *Right:* at the helm the town's own "Found!" paper tag stands beside the find for 3 s with a short
   ink leader to it, and for those 3 s the find's pencil is drawn at full ink. A find off screen: the
   tag at the screen's edge on its bearing.
   *Owner:* Finds (the tag); Voyage (calling it from the helm).

9. **The helm's own eyes.** (`crop-r1-eyes.jpg`, `r5-02-after-a-click.png`, frame 1 of
   `tile-r5-land.jpg`, frame 5 of `tile-ph-a.jpg`.) The mast is a post 50 pixels wide down the
   screen; the inside of the hull is a quarter of the picture in two flat browns; the brailed sail is a
   hard red and grey bar along the top edge, a red banner right across a phone; a cliff alongside is
   one flat brown wall over a third of the screen.
   *Right:* the eye at the bow, 0.4 of a column abaft the stem, 1.0 up, on her middle line, pitch −3°,
   lens 62°: the stem-head and a little rail, 8% of the screen at most; the sail is not drawn from this
   eye. A cliff within 6 columns gets the plain game's strata and tufts, no flat face wider than a
   column and a half. If that is not done, take the view out: the chase is the game.
   *Owner:* Voyage (the eye); Look (cliffs seen close).

10. **Sea stacks and reefs are plain drums.** (`r2-14-ruin-card.png`, `r2-06-wreck-art-close.png`,
    `tile-r2-night.jpg`.) Lone rock columns three and four high, smooth and pale: silos.
    *Right:* a reef's rocks are one level high, dark and wet (#5b5a5e), with the foam ring the wreck's
    own rocks have. No lone column stands more than two higher than its neighbours: a stack gets a skirt
    of lower columns.
    *Owner:* Voyage (the generator).

11. **M is a jump, and leaving the map hitches.** M from zoom 1.8: 1.8, 1.15, 0.49 on three frames
    120 ms apart in all (`sheet-r3-m-in.jpg`); going back, 0.33 to 1.39 in 50 ms. One frame of 80, 119
    and 119 ms on three returns to 3D out of three.
    *Right:* M glides the zoom over 0.5 s, eased at both ends, with the turn and cross-fade over the
    last of it: about 0.9 s there and the same back. The first 3D frame after the map under 20 ms.
    *Owner:* Look.

12. **The chest and mend bubbles.** White discs 75 to 80 pixels across, three times the wheel bubble,
    the brightest thing on the island at night (`crop-r2-beam.jpg`), over the beacon's lamp on seed 7. A
    tap on the ruins behind the beacon opens the beacon's card (`r2-14-ruin-card.png`).
    *Right:* the sea bubbles' paper pill, 30 pixels, the icon in ink, dimmed with the scene at night;
    the mend bubble at the ruin's own foot; the ruin's tap wins where the pointer is on its stones.
    *Owner:* Finds.

13. **The chase eye goes behind rocks and cuts off the lamp.** Rounding an islet the boat is hidden
    behind its stack for a second (`sheet-r5-along-land.jpg`, frames 11 to 14). Arriving under a
    headland the beacon's top is off the screen (`tile-r2-beacon.jpg`, frames 2 to 4); on a phone the
    whole tower is.
    *Right:* with land between eye and boat the eye rises (by up to 4) over 0.4 s until she is clear.
    Within a beacon's reach the view eases to hold her and the lamp together.
    *Owner:* Voyage.

14. **The sail's cloth.** Squares about 20 pixels across in three greys (#c9c1b6, #d2c9bf, #bab2ab),
    on a flat board (`crop-r1-sail-2x.jpg`). *Right:* one canvas tone (#e9e2d3) with the paper's fine
    grain, two seams in pencil, the red stripe; a belly of 0.15 of a column at full sail.
    *Owner:* Voyage.

15. **The wake is rings.** As from a dropped stone, strokes 8 to 10 pixels thick, at full white at
    night, a tangle in a hard turn (`tile-r5-rough.jpg`, frames 0 and 1; `tile-r3-night-helm.jpg`,
    frame 1).
    *Right:* a V off the bow and a short trail astern, strokes 3 to 4 pixels, gone in 2 s, at 40% at
    night. *Owner:* Voyage.

16. **Seed 3's cove is a canal.** After the repair the boat lies half hidden behind the near bank
    (`tile-r5-land.jpg`, frame 3) and the first view from the helm is two cliff walls
    (`r1-04-chase-at-rest.png`). *Right:* her berth in water open over an arc of 120° or more, her whole
    hull in sight from the home view; the generator refuses a landing whose cove is under 5 columns wide
    where she lies. *Owner:* Voyage.

17. **Smaller things.**
    - The hint "The dead beacon: leave the helm here to relight it" still shows once it burns
      (`tile-r3-night-helm.jpg`, frame 0; `tile-ph-b.jpg`, frame 11). "Land ahead: steer away" stays up
      while she lies stopped.
    - The crates leave the wreck's deck between two frames; the dinghy that took the settler ashore is
      still lying at the shore five seconds after the lamp is lit.
    - The beacon's plinth is wider than its column of ground and overhangs the step
      (`r2-10-beacon-dead-close.png`).
    - Seed 3 has two wrecks 5 columns apart (`r1-11-wreck-close.png`).
    - The key hints' last word runs under the tray's corner at 1440 (`r1-00-open.png`, "undo").

Not seen or not tried: a ruin being mended, the good timber felled, the Lighthouse piece placed, the
refusal when gold runs short, a save reopened at sea, the chapter with a real town standing (the
throwaway has no houses), other languages. No sound was heard, so the bell is unjudged.

## What is already right and must not be changed

- **The pencil world under the mist**, from the builder's view: shores, trees, a wreck, ruins, drawn
  faint and whole (`r2-04-card-wreck.png`, `r2-10-lying-off.png`, `r2-00-open.png`).
- **The dead beacon**: its shape, its dark stone, its cage, its place on the headland with the ruins
  behind (`r2-10-lying-off.png`).
- **The shore after the relight** (`r2-11-beacon-lit-close.png`): it is Little City with a reason to
  exist, and the tray gains the next piece.
- **Two pools of colour in the grey**, by day, dusk and night (`r2-12-shore-clear-wide.png`,
  `tile-r2-night.jpg`, `r2-13-night-wide.png`).
- **The find's card** (name, one line, one button) and **the sea's bubbles** (paper pills 26 pixels
  high), and the "Found!" paper tag.
- **The boat**: her hull, the helmsman, the sail going up in a second, the heel in a turn, the bob.
- **The glide** to the helm and back, and the helm's screen: "Leave" and one line.
- **The wreck on its reef** and the rowing boat fetching its crates; the gulls.
- **The ruins' dressing**: ivy, the fallen column, the sun stone, crows; the dark firs of good timber.
- **Things coming out of the mist as she passes**: pencil, then colour (`sheet-r5-toward-land.jpg`,
  `tile-r6-voyage.jpg`).
- **The helm at dusk, dawn and night** (`tile-r5-dusk.jpg`, `tile-r3-night-helm.jpg`).
- **The change by the wheel**: half a second every time, no flutter, the same mist on both sides; the
  lamps' glow on the map at night.
- **The frame pacing at sea** (nothing over 38 ms), and the beacon's light arriving without a hitch.
- **She cannot be wrecked or lost**: land stops her gently, the sea turns her home.

## Sailing for feel

I steered her by hand for 95 seconds on seeds 3 and 7 (real A and D, following the seaway as a careful
player would), and measured her in open water on seed 3.

**Is it fun?** For the first half minute, yes: the glide down, the sail going up, the first turn, the
bow swinging. After that it is pleasant where there is something alongside and dull where there is not,
and it is never exciting. On seed 7 the way to the beacon gave something new about every eight seconds
(`tile-r6-voyage.jpg`: the cove, a wreck, a headland, ruins in pencil, a second wreck). On seed 3 the
first half minute was one picture (`tile-r1-sail.jpg`). I held a key 29% of the time. The rest was
watching, and by day there was little to watch. There is nothing to get right: full sail is always the
answer, the wind cannot be seen, land cannot hurt her. "Sail there" does it for you at half sail
(0.7 columns a second against my 0.98 by hand), so the player who uses it watches for two to three
minutes.

**Speed.** From rest at full sail: 0.8 columns a second after 2 s, 1.0 after 3.8 s, settling at 1.1 to
1.4 by her heading to a wind nothing on screen shows. In the cove, with banks sliding by, it feels
right. In open water, with mist 4.5 columns ahead and nothing near to
judge by, it feels slow.

**Turning.** The best of it. 26 to 29° a second under way: a full circle in 12.3 s, 4.9 columns across.
The hull heels, and the view follows about half a second late, so a turn is felt. It has weight without
being a barge. Nearly stopped, her rule gives her 12° a second, 15 s to come about, which is when she
most needs to turn (in the cove, nose to a beach).

**Stopping.** Sail down from 0.95: stopped in 4.9 s and 1.8 columns. Land ahead slows her to a stand
with no bump at all; she slid round an islet without passing through it (`sheet-r5-along-land.jpg`).

**The camera.** The chase view frames her well and where she is going badly (fix 2). The helm's own
eyes are not worth pressing Space for (fix 9).

**The three changes that would most improve it:**

1. **Let me see where I am going.** Fix 2 whole: the eye higher and off her line, the yard braced, the
   sea in colour out to 14 columns, a sky over the mist by day.
2. **Give the wind a face and make it pay.** A pennant at the masthead and faint streaks on the water
   that show its way. Running before it 2.0 columns a second, across it 1.5, into it 0.8 (now 1.5,
   about 1.2 and 0.8). Then the sail and the heading are a choice, and the run home with the wind
   behind is a reward. Raise the slowest turn from 12 to 20° a second.
3. **Something to find every 15 to 20 columns, and an arrival.** On every seed, never 35 columns of
   nothing; shoals marked by their gulls from far off; each find pencilled in over 0.6 s with its tag
   beside it (fix 8); and on reaching one she rounds up beside it and drops her sail by herself, so
   every leg ends in a picture and something to do.
