# Look 04 The phone: playable, and almost no words      (core)
Rules: `docs/studio/WAVE-2026-12-22.md`. Port 5404.

## Derek, 2026-12-22
"Phone is cooked also, the layout is completely unplayable, there's way too much text onscreen. Fix this."

## Seen by the director (`.context/director/phones.png` in `prague/.context/wt-lights`; the script is `phone.mjs` beside it)
In a fight held sideways: two hint cards lie across the ships, one says "Press T" on a device with no keys, the Missions
take a fifth of the screen with four lines of advice, the chart another fifth, and there is no fire button. Upright in
town: the Missions card covers the view, a two-line hint sits over the tray, tags run off the edge.

## The design
Rule: **the world fills the screen; one short line of text at most; everything else is a picture you can tap.** Only on
coarse pointers and small screens: a mouse at 1280×720 and up looks exactly as now.
- **Town, upright:** menu, map and home folded into one button. Gold and people in one slim pill. Missions a small round
  button with a dot when there is something new; tapped, a sheet from the bottom. The tray one row; its tabs small pictures.
  A hint is one line of at most five words over the tray, gone when done. World tags as pictures; words on tap.
- **At the helm, sideways:** left thumb a stick that appears under the finger. Right thumb a big **Fire** button (hold to
  aim, let go to fire; it swells when reloaded), a small weapon switch above it, and one context button (Light, Moor, Hail,
  Spear) only when it applies. Drag anywhere else looks round. Gentle aim help toward the nearest foe in reach. The chart
  half today's size, tap for the map. No Missions card in a fight. The foe's bar at the top middle is Fighting 24's: leave
  room for it and do not build it.
- **At the helm, upright:** works too, buttons above the thumb line.
- **Cards** (shipyard, ship, shop, Almanac, a town's): full-width bottom sheets, scrolling, close by swiping down, one
  thumb-sized action each.
- Tap targets 44 px at least, notch and home bar respected, no page zoom, bounce or text selection.
- **Every word for a key is wrong here.** Find all of them ("Press E", "T over a ship", "W sail") and give the tap instead.
- **It must run:** on phones lower pixel ratio, fewer particles and less life, memory under what iPhone Safari kills.
  Use the quality profile there is.

## Check
Emulated 390×844, 844×390, 360×740 and an iPad, touch only: new game → two houses → a stall → a dock → a yard → sail → a
fight → a ship's upgrade, with real taps. Before/after pictures of each. A test counts the words on screen: at most 12 in
town and 8 at the helm, numbers aside. Say plainly what only a real phone can prove.

## Result (2026-12-22, branch `yaoderek/empire-phone-layout`, from `5633da47`)
A phone now plays from a new game to the helm and a fight with one or two thumbs, on an **emulated** phone. No real phone
has run it yet.

**What changed (coarse pointers and small screens only)**
- **Town:** menu, map and home in one button; gold and people in one pill; Missions a round button with a dot and a sheet;
  the tray one row with picture tabs; a hint of at most five words in all nine languages; tags as pictures. The tray
  scrolls to the piece the guide asks for, and a round arrow at the edge leads to a target that is off the screen.
- **Helm, both ways up:** the stick appears under the left thumb; Fire (88 px) is held to aim and let go to fire, and swells
  when loaded; the other weapon stands above it; one button for what is in reach. Drag looks round, with gentle aim help.
  The chart is half size and a tap opens it. No Missions in a fight. The top middle is free for Fighting 24's bar.
- **Cards** (shipyard, ship, shop, fleet, Almanac, a town's, her trader's, gold): sheets from the bottom that scroll and
  close with a swipe down. They stop at 560 px wide on an iPad.
- **Words for keys:** each line that names a key, a click or a mouse has a tap line in nine languages; a test fails if a new
  line names one without it.
- **Weight:** pixel ratio 2 at most, and the world dressed nearer.

**Numbers** (before → now)
| | before | now |
|---|---|---|
| Words on screen, town | 45 | 3 to 6 |
| Words, two raiders | not counted | 5, and 8 with the arrival caption |
| Words, Grey patrol | 69 | **10, over the 8 asked**: all from the foes' card |
| Graphics memory, a fight | 170 MB | 113 MB |
| Whole page, a fight at sea | about 1,290 MB | 1,102 MB, peak about 1.7 GB |
| Frame in a fight, processor slowed 4×, median / 95th | 33 / 117 ms | 17 / 50 ms (one run each, on a shared Mac) |

**Checked**
- By touch, following only the guide: a new game → houses → Almanac → Missions → stall → orchard → garden → mill → bakery,
  upright and sideways. From prepared scenes: boat mended → helm; docks → yard → skiff → helm; a fight; an upgrade bought
  (upright and sideways). It is **not** one unbroken run, and the script topped up gold when the guide said to wait for it.
- 360×740: a fight. iPad: town and a fight.
- `tests/e2e/empire-phone.e2e.test.ts` (5 pass, needs `LC_FULL=1`): words, 44 px targets, the Missions swiped away, stick
  and Fire together, no page zoom or scroll, an upgrade bought at the foot of its button.
- Units: 428 (ui/lights, sea, fleet, tag, jobs) and 167 (free-graph, lint, content, quality, tap words). Types and lint clean.
- **Mouse unchanged:** every visible element's place, size, colour and words in five scenes at 1440×900 and two at 1280×720,
  against `5633da47`: only things that move by themselves differ.
- **Free game unchanged:** digest `78d81893…`.

**Pictures** (`.context/look04/` in the `hyderabad` workspace): `after/before-after.png`, `after/side.png`, `d/` (iPad,
360×740, upgrades), `e/` (town, trader, gold), `play/` (the guided run).

**Scenes to try on a phone:** `?empire=new`, then `&ready=` `goods`, `mend-mission`, `boat-mend`, `yard-guide`, `yard-ladder`,
`ship-card`, `ship-shop`, `red-pair-lone`, `grey-patrol`, `hail`, `friendly`.

**Only a real phone can prove**
- **Memory.** 1.1 GB at sea may be more than Safari allows on older iPhones. This is the main risk.
- Heat, battery and the true frame rate; Safari's bars, the notch and the home bar; how the stick, Fire and aim help feel.

**Not done**
- The foes' card still says ten words with four foes; Fighting 24's single bar is to replace it.
- The big holders of memory left are whole-map tables, one a district, and the sea-route distance fields. They are in the
  shared rules, so Platform's.
- The lighthouses' words are left to Lighthouses 10.

**To merge:** one conflict with `lights/main` at `f589a8d0`, in `src/ui/lights/index.ts`: two import lines, keep both.
`jobs.css` merges by itself (Fighting 24 moved the sideways hint there too): look at one sideways hint after. Not merged
or tested together here.
Files outside the phone's own folders that others may be in: `main.ts`, `sea/start.ts`, `jobs/frame.ts`, `pier-helm.ts`,
`helm-missions`, `tag`, `quality.ts`, `i18n/content.ts`, `guide/index.ts`, `dock.ts`.

## Follow-up: `ready=two-bars` on a phone (after `lights/main` at `30a29791`)
- "Kraken spear (2)" is no longer a line on a touch screen: the Spear button says it. A mouse keeps "F Kraken spear (2)".
- Her own bar stands still. Upright: in the strip under Fire and the button beside it, as wide as the two (180 px).
  Sideways: bottom middle, between the stick and the buttons. Her fleet's pips stand over it, not beside it, where they
  would meet the buttons on a small phone.
- Measured at 390×844, 844×390, 360×740, 667×375 and an iPad sideways (1180×820): nothing overlaps, and a tap on Spear
  throws it (390×844). With a thumb held low on the stick (the first two sizes): still clear. Upright, a thumb put down
  right of the usual place and at the very bottom could still reach the bar's left end.
- Two browser tests hold it, upright and sideways. Pictures: `.context/look04/after/bars-upright.png`, `bars-sideways.png`.
