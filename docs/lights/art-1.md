# Art director, Stage 1: landfall to the flag

**Verdict: redo.** Five of the six lines are below 4. The town that stands at the end of chapter 2 is
lovely and is plainly Little City (`r3-after-flag.png`). The way there is not: the opening does not show
a boat run aground at dusk, night falls in two frames after a quarter-second freeze, gold turns into a
blank grey disc on its way to the count, four white hand buttons are the loudest things on screen from
the first second, and the houses of a game called "The lights went out" stay dark at night.

Looked at on `lights/main` at 9c26d883, seeds 7, 3 and 11, at 1440×900 at 1x on the real graphics card,
and once at 390×844 with touch. Five runs (`run1.mjs` to `run5.mjs`), about 630 pictures in
`.context/art-1/` (not committed); every file named below is in that folder. Reached with real clicks
and keys; time skipped with the empire's `tick`, gold and blocks given with `jobPaid` where waiting would
have taken minutes. Judged only on what a player would see.

The three pictures that best show the state of things:

- `s7-a-open-5s.png`: the opening on seed 7, five seconds in. Find the boat.
- `crop-coin-arrive.png`: a stall's gold coin arriving at the count as a blank grey disc.
- `r3-after-flag.png`: twelve people, a stall, the flag up, a skiff at the shore. This one is right.

## Did Stage 0's top five fixes land?

| art-0 fix | Landed? | What I saw |
|---|---|---|
| 1. The world ends in a ruled line and a slab | **Yes, as far as Stage 1 shows** | No line, slab or change of paper in any home, wide or far view on three seeds (`s7-e-day-wider.png`, `r5-far-day.png`, `s7-c-night-wide.png`). The landing is now 69 columns or more from every edge (fire at 72,93; 86,69; 70,70). Not tried: a lighthouse beside the edge (Stage 2's piece). |
| 2. The light arrives with no motion | **Yes for houses, with a hitch** | A house's light spreads as a soft front in about 0.3 s and the land colours in behind it (`sheet-edge0-tight.png`). But every house placed costs one frame of about 100 ms (gaps 57 then 102; 49 then 97; 43 then 102 ms), against the 20 ms asked. Lighthouse not tried. |
| 3. The map is an empty beige screen | **Yes, then covered up** | A real chart: ruled border, pencilled cloud, the clearing in colour, a dotted bearing to a star (`r5-map-day.png`, `r5-map-night.png`). Stage 1 then put four hand buttons on top of the home clearing, the tray over the compass and the star, and the count over the border (fix 12). |
| 4. At night the light is a dark hole | **Yes** | Mist #313237 is the darkest tone, lit grass #3e4a61 and water #4c5071 are lighter, the rim is warm (#5b5650) and gone in a few columns (`s7-c-night-15s.png`). |
| 5. The landing's fire is not drawn | **Yes** | A ring of stones at the opening, a drawn flame at night with a faint warm pool, lower by day (`s7-c-fire-close.png`, `s7-e-day-close.png`). Its smoke is wrong (fix 7). |

Also landed: misted ground on the home island to win with the first houses (art-0 fix 8), the pencil ring
at the light's edge (6), cool dusk mist (9). Not landed: the refused ghost still hangs in the mist (15).

## Scores

| Line | Score |
|---|---|
| Reads at a glance | **2** |
| Calm | **3** |
| Line and colour | **3** |
| Family | **4** |
| Commits to its theme | **2** |
| Motion | **3** |

**Reads at a glance: 2.** A stranger at five seconds sees a green island at midday with four white
buttons on it. On seed 7 the wreck is a dark sliver 25 pixels long sunk into the bank, with three planks
beside it (`s7-a-open-5s.png`; closer, `s7-a-wreck-closer.png`, it reads as a hole in the ground). On
seeds 3 and 11 it is a real hull with a mast, about 45 pixels long, readable once looked for
(`sheet-open-3-11.png`). The settlers are four specks round an unlit ring of stones. Nothing says
evening. On the map the home clearing is a green dot under four hand buttons (`r5-map-day.png`). At
night the town is a fire and dark boxes (`r3-night-town-close.png`). By day with a town built it reads
well: houses, stall, flag, skiff are all clear from the home view.

**Calm: 3.** Held still with the clock running, the picture is calm: over 60 frames by day and at
night the only reversing pixels are the fire, its smoke and people at doors; the mist does not move; the
sea drifts smoothly (`still-r2-day-town-heat.png`, `still-night-fire-heat.png`; blinking 62 to 176
pixels in a million, all at the fire). What breaks calm is popping: night arrives as a cut (lightness
163, 79, 62 on three consecutive frames, with gaps of 247 and 99 ms; `sheet-sky.png`), every house
hitches a frame, the jobs cut to and from the player's eyes, the coin swells into a grey disc.

**Line and colour: 3.** The town view is the plain game's and is right. What Stage 1 added is uneven:
coins and block cards lose their colour to the mist; the fire's smoke is three outlined white balls; the
fall of a tree raises pale boulders; the axe is a dark block on a stick; and from the player's own eyes
a third to a half of the screen is blank cream paper or one flat slab of brown or green
(`r3-fell-lean-1.png`, `r3-fish-in-03.png`), far past "no blank surface bigger than a cell and a half".

**Family: 4.** The count, the gold card, The town asks, the Blocks count and its buying tag are the
plain game's cards, type and sizes (`crop-tray-day.png`, `sheet-cards.png`, beside
`plain-everything-day.png`). The stall, flag, skiff and settlers are the same hand as Free build's
houses. Not the same hand: the smoke balls, the dust boulders, the axe.

**Commits to its theme: 2.** The mist commits, and houses winning land from it is the best new thing
in the stage (`sheet-edge-after.png`). The story does not. "Aground at dusk" is a token: a sliver of
hull, three planks, two crates, under a noon sky (grass #b1b96e against the day's #bedd98: an overcast
afternoon, no warm light, no long shadows). "Before dark" has no dark coming: it is day, then it is
night. And the lights: seven seconds after nightfall one house of thirteen has a lit window, and the
first house on the first night has none (`s7-c-fire-close.png`).

**Motion: 3.** Good, with weight: the discovery's burst and its ring of stars (`sheet-s7-house.png`),
the banner run up hand over hand while the town gathers and hats go up (`sheet-flag3.png`), the skiff
landing its people, backing off, turning and thinning to pencil in the mist (`sheet-skiff5.png`), the
coin's spin as it rises. Bad: night's cut; the coin and the block cards fading to blank discs; the
prize's gold flying to the top-left corner in chapter 1; the cut into and out of a job; boulders of
dust that appear and vanish.

## Fix list, most important first

1. **The opening does not show a boat run aground.** Seed 7, home view: the hull is inside the bank at
   the cove's head and only a dark wedge shows (`s7-a-open-5s.png` at (760, 405);
   `s7-a-wreck-closer.png`). One of the timbers is an L of planks that reads as a little jetty. Seeds 3
   and 11 have a whole hull but it is 45 pixels long in a 1440 view (`sheet-open-3-11.png`).
   *Right:* the wreck is the first thing the eye lands on. A hull at least three columns long lying
   heeled on open sand, never under a cliff or cut by the bank (the landing's generator must refuse
   such a spot); a snapped mast with a torn sail hanging from it (the one tall, pale shape in the
   view); cargo, oars and planks strewn over four or five columns between hull and fire; drag marks up
   the sand. The settlers stand by the boat, not round cold stones. The opening view starts closer
   (zoom about 2.6, framed on wreck and fire) so all of it is 150 pixels or more across.

2. **It is not dusk, and night falls in two frames.** The opening is lit like noon
   (`s7-a-open-5s.png`). On the first house the page freezes for 247 ms, then 99 ms, and it is night
   (`sheet-sky.png`, frames 0, 8, 12 of `rec-sky-*`; `run2.json` `sky`).
   *Right:* the opening is the plain game's dusk at full strength: warm low light on the land, long
   shadows, the mist taking pink at the top. Night then comes over four to six seconds, eased, no frame
   over 20 ms, and within it a settler is seen to light the fire, so the warm pool grows as the blue
   deepens. This is the first beat of the story; it should be the best ten seconds of the stage.

3. **Gold and block cards turn into blank discs.** A stall's coin rises gold, and as it nears the count
   becomes a featureless grey disc about 75 pixels across (`crop-coin-arrive.png`;
   `r2-coin-close-06.png` to `-08.png`; again in `sheet-flag.png`). At night a discovery's block card
   becomes a near-black disc on its way to the tray (`s7-b-house-12.png` at (568, 655)). They are being
   washed with the mist's colour as they leave the lit ground. In chapter 1 the count is not on screen,
   and the first prize's coins fly to the top-left corner (`s7-b-house-12.png`, coins at (595, 250) and
   (697, 270) heading for the menu button).
   *Right:* anything flying to the interface is drawn over the mist and never tinted by it; it keeps
   its colour and its size all the way and lands on its count, which bumps. In chapter 1 the gold count
   appears with the first prize, or the prize's gold waits until it does.

4. **The hands are clutter.** Four white discs 30 pixels across, bigger than a tree's crown and the
   brightest things in the picture, from the first second, before a house is placed
   (`s7-a-open-5s.png`), at night (`s7-c-night-15s.png`), and on the map, where they cover home
   (`r5-map-day.png`). The fishing hand floats over open water: no rock is drawn and nobody is fishing
   (seed 7 at (625, 360)). One sat on the flagpole through the whole ceremony (`r2-flag-13.png`). On a
   phone they are 36 pixels on a picture a quarter the size (`ph-1-open-5s.png`).
   *Right:* none until chapter 2's first morning; none below zoom 0.5 or while a ceremony plays; at
   most two at the home zoom. Each belongs to something drawn: the fishing hand over a settler sitting
   on a real outcrop of rock with a rod, the felling hand at a tree's foot, not above its crown. Half
   the size, paper-coloured with the hand in ink, at about 70% until the pointer is near. At night
   dimmed with the scene.

5. **The houses are dark at night.** Seed 3, thirteen people in thirteen homes, seven seconds after
   nightfall: one lit window (`r3-night-town-close.png`). Seed 7, five homes: none
   (`r2-night-town.png`). The first house on the first night: none (`s7-c-fire-close.png`). Beside it,
   the plain game after the same seven seconds (`plain-everything-night.png`).
   *Right:* in Empire a home with anyone living in it has a lit window from the moment night falls, and
   the first house lights when its roof goes on. A small warm pool at each door. These are the small
   lights that hold the mist back; the player should see them doing it.

6. **Felling and fishing from the player's own eyes.** Start: a cut, no glide (`r3-fell-in-00.png`
   is 200 ms after the click). Then:
   - The mist is a blank cream band across 35 to 45% of the screen in every frame.
   - Felling: the axe is a dark cuboid on a handle, no blade (`r3-fell-swing-5b.png`); on a phone it is
     off the right edge (`ph-11-fell.png`). The lean is two seconds of one flat green shape on blank
     paper (`r3-fell-lean-1.png`, `r3-fell-fall-04.png`). The crash raises three pale faceted boulders
     as big as the crown (`r3-fell-down-07.png`). A flower's petal is a pink blob 60 pixels wide at
     the player's feet.
   - Fishing, seed 3: the view is a brown cliff over 40% of the screen, a slab of sand, and a strip of
     water; no rocks anywhere; the float is 10 pixels (`r3-fish-in-03.png`, `r3-fish-00-wait.png`).
     The rod, its bend in the fight and the fish held up are good (`r3-fish-13-landed.png`).
   - End: a cut back to the town.
   *Right:* a half-second glide down to the eye and back. The mist seen from the ground as a soft bank
   with pencilled shapes in it, as fly mode has by day. An axe with a wedge head and a bright edge, in
   frame at both sizes. During the lean the camera keeps the trunk and some ground in view. Dust as
   soft, translucent puffs that thin as they rise. Fishing stands the player on a drawn outcrop facing
   open water, so water fills the lower half of the view.

7. **The fire's smoke is a string of white balls.** Three opaque, outlined puffs step away from the
   fire across the cove at fixed spacing, by day like cotton wool (`s7-e-day-close.png`,
   `r2-flag-13.png`) and at night like pale boulders in the water (`s7-c-fire-close.png` at (590, 155)
   and (655, 270)). One passes in front of the flame (`still-night-fire-near-hot0.png`). The chimney
   beside it has the plain game's smoke: soft, no outline, thinning.
   *Right:* the chimney's smoke, a little darker, rising nearly straight and gone within two columns.

8. **Special pieces are scattered and their prices sit on their pictures.** Mill is in Build, Stall and
   Flag in Ground, Fountain in Nature (`sheet-trays.png`). The goal says "get a stall earning and raise
   the flag" and the drawer that is open shows neither. The price pill covers the top of each icon
   (the Mill's sail pokes through it) and its number is about 10 pixels, grey when it cannot be
   afforded (`crop-tray-day.png`). On a phone the pill is cut by the tray's edge (`ph-10-stall.png`).
   *Right:* in Empire the special pieces sit together at the end of the Build drawer after a dashed
   divider, in the order they arrive. The price goes under the picture where the name is, coin and
   number at the name's size, in ink when affordable and at half strength when not.

9. **The town asks is not one small card.** It opens by itself at dawn, 265 by 470 pixels, with about
   ninety words of almanac recipe, and closes by itself nine seconds later (`r2-asks-auto.png`).
   *Right:* the goal and its bar; three things to discover as picture and name, the recipe on a tap;
   the lowest want as one line. When a chapter begins, the new goal shows for a few seconds as the goal
   line, not the whole card.

10. **The goal line goes stale.** "Get a roof up and a fire lit before dark" stays up for the whole
    first night, after both are done and it is dark (`s7-c-night-15s.png`). 1.5 s after the banner
    reached the top, nothing on screen named the chapter's end or the next goal (`r3-after-flag.png`).
    *Right:* through the night it reads as the night's own line; a chapter's end is said once, in the
    goal line's place, as the flag reaches the top.

11. **Every house hitches.** One frame of about 100 ms on each placement (`run2.json`, `edge0` to
    `edge3`). *Right:* no frame over 20 ms; whatever is worked out for the new light is spread over
    the half second the light takes to arrive.

12. **Stage 1's interface sits on the map.** Hands over home; the tray over the compass, the "N" and
    the capital's star; the count over the border; the chart 335 pixels right of centre
    (`r5-map-day.png`). *Right:* at map zoom the hands and the tray step back, and the chart is centred
    in what is left.

13. **The refused ghost hangs in the mist** as a red wire cube, and stays wherever the pointer rests
    (`crop-refused.png`, `r2-mist-hover.png`, `s7-d-dawn-7.png` at (695, 68)). The line that goes with
    it is good. *Right:* over mist, no cube: the pointer and the line are enough.

14. **"Discovered!" cannot be read at night.** Pale 12-pixel words with a thin halo, under the stars
    (`s7-b-house-02.png` at (870, 330)). *Right:* ink on a small paper tag, clear of the star ring.

15. **Phone.** The home view cuts the island at the left edge and the clearing at the right
    (`ph-1-open-5s.png`). The goal wraps with "dark" alone on a second line. The size hint's bubble
    runs under the Blocks tag (`crop-phone-blocks.png`). The wreck cannot be seen at all.

16. **Smaller things.**
    - A flag raised in a town of five went up in five seconds with nobody there (`sheet-flag.png`);
      with thirteen it waited for the crowd. It can be planted behind a house, hiding the banner's
      climb (`sheet-flag3.png`). Thrown hats are black lumps and land up to twelve columns away
      (`r3-after-flag.png` at (935, 640)).
    - The flame changes shape every third frame, twenty times a second; half that would be calmer.
    - Pencilled trees under the mist sway (`still-r2-day-town-heat.png`, lower left). Under mist,
      nothing should move.
    - Still there from art-0: the GitHub mark and "Buy me a coffee"; the "Shift + scroll" bubble over
      the tray; key hints that lose their words at night (`s7-c-night-15s.png`, bottom left).
    - The Blocks count takes a dashed outline once its tag has been opened (`sheet-trays.png`, last
      row).

Not seen: a skiff's first appearance out of the mist (two runs missed it; its landing and leaving are
in `sheet-skiff5.png`), ripe bubbles, away earnings, an unhappy town. No sound was heard.

## What is good and must not be lost

- **A town at the end of chapter 2** (`r3-after-flag.png`, `r3-flag-44.png`): coloured roofs, the
  stall, the banner, a striped-sail skiff with people and bundles beside the wreck. It is Little City
  with a reason to exist.
- **Houses winning land from the mist** (`sheet-edge-after.png`): each house colours in a lobe of
  pencilled ground, softly, and the pencil arc at the new edge shows where the empire stops.
- **The mist itself**, by day, dawn and night: still, grained, cool; lilac at dawn
  (`s7-d-dawn-7.png`); the darkest tone at night with a warm rim.
- **The discovery's burst**: stars out, then a ring of gold stars turning over the building
  (`sheet-s7-house.png`).
- **The flag with a crowd**: gathering, the hand-over-hand climb, the swallowtail banner
  (`sheet-flag3.png`).
- **The skiff**: its size, its sail, people stepping off with bundles, the backing off and turn, the
  thinning to pencil as it leaves (`sheet-skiff5.png`).
- **The coin's rise and spin** off the stall, before it goes grey (`sheet-coin-close.png`, first six).
- **The interface's manners**: the count (gold, rate, people, face) in one pill the plain game's size;
  the gold card's two lines; the Blocks count at the tray's head; the refusal's wording.
- **The rod**: its bend, the fish held up with its name and length (`r3-fish-13-landed.png`).
- **The stillness** of everything that should be still: 60 frames, day and night, nothing but fire and
  people.
