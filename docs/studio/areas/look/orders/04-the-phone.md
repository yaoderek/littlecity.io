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
