# Empire bug bash (2026-12-09)

Every bug found by playing the build with real input (Playwright at 1440×900 at 1x, and 390×844 touch),
one line each: what, steps, cause, and the commit that fixed it, or why it is still open. Most serious
first within each pass. Pictures: `.context/empire-bugbash/` (not committed).

Note for the owners rebuilding the controls and camera, and the focus/tray: before the change of scope
two fixes went into files now yours: c981820e (`src/empire/session/index.ts` `follow()` waits while
`host.gliding()`; `Interface.gliding`; main.ts passes it) and 7881dde5 (`src/ui/empire/index.ts`: a piece
whose button is not on the tray is put down). Keep or replace them as your rebuild needs.

## Round three (2026-12-09, evening)

Played with real input (Playwright, 1440×900 at 1x and 390×844 touch). Pictures: `.context/empire-bugbash/round3/`.

Fixed:

- **A player asked for "a wheat field" laid a sports ground.** Empire's Ground drawer had a button called Field (de Spielfeld, es/pt Campo) beside the Garden; the how-to line said "garden squares … a windmill" while the tray says Garden and Mill. Now in Empire only the button is **Pitch** (hint: wheat grows on Garden by a Mill) and the wheat field's line reads "Lay four or more Garden squares in one patch, within two squares of a Mill." (nine languages). Free build keeps Field. Played from the line: Mill, then a 4×4 of Garden beside it, is a wheat field and earns at once. Test in `words.test.ts`. ef2986e7
- **The mower could not walk across the field.** Harvest from its hand, walk at an angle or sideways: the eye only moved up and down the field (x changed only where the field's end stopped z). Cause: each axis was tried from the old place, so an accepted z put x back. Fixed f2f13a9c (`slide()`, tested).
- **The wheat the player mowed vanished when they left.** Mow squares, don't bind them, Leave: the town shows bare stubble, no stooks, no stalks. Cause: the lying stalks were drawn only by the job. Now squares the player mowed and left unbound stand up as stooks when they leave. 980adff9
- **"The settlers are carrying their crates ashore" on screen twice at once** after the Flag (the founding words' second line and the line under the coins). The founding words now say only "Your town is founded!". ce8b8337
- **On a phone a lone tab ran across the whole tray like a title** (before the Flag: Ground; just after: Ground and Tools). Empire's phone tabs are at most a third of the row. ce8b8337
- **Request bubbles heaped over the Flag** (open item of round two). `?empire=new&seed=3`, found, wait 25 s: the homes and stall bubbles one over the other on the Flag's pole and banner. Cause: askers were kept 2.5 columns apart on the map, but two cells on the line of sight crowd on screen, and the Flag was not kept clear. Now apartness is measured as the town is seen, and the Flag counts as an asker. 9abc20dd (`lookApart`, tested)
- **Watch on a raid looked at an empty sea for the whole raid.** `?empire=new&seed=7&rank=3&coins=5000&stock=99&raid=now`, 24 houses, Watch on "Raiders off the coast!": the view went out to the longship far off on the open sea and stayed there; she rowed out of the picture, the looters went ashore and 1,525 coins went with no raider in sight. Cause: Watch glides once to the scene's focus, which while sighted is the ship. In Empire it now looks at the raid whole, half way from where she will beach to the town's heart (looters, sacks and the beached ship all in the picture). Free build's Watch is unchanged. `src/life/raid/chain.ts`. 3ac07232
- **The tap that closed a price tag also built a block.** Tap a count (the tag opens), tap the town to close it: the tag closes and a block is laid there. Desktop and phone. Cause: the tag closed itself on any press, before the interface's own "a press that closes a pop-up builds nothing" saw it open. e1148a7c
- **Chinese and Japanese how-to lines had a space between their two sentences** ("…です。 家のかべ…"). e1148a7c
- **"Away 960 hours: 4 coins waiting"** after a faked absence of 40 days. Two days and more are said in days (nine languages, tested). b569c8ae
- **The line under the coins let a palm show through its letters** (the away line over a neighbour's shore). A close paper halo first. d9a38c4e
- **Storage blocked: the empire played on in silence and was lost on closing.** Block `indexedDB` and `localStorage` (reading them throws, as in a browser with site data off), `?empire=1`, found: no line at all. Cause: reading `window.indexedDB` threw before the store's own guard, so the empire booted with no store and nothing to fail. Now the store opens in memory and the saver tells the player once ("This browser will not let the empire be saved…"). Tested (store and saver). 96be6e9b
- **An empire file edited by hand could lock the player out of Empire for good.** Save to a file, set `"at": 99999`, Open an empire file: the page stopped at a blank screen (`regionLand` of an undefined region), and every `?empire=1` after it too. `"coins": "lots"` opened with "lots" coins. Now `migrate` puts impossible values right (coins, play, rank, focus, ships, keels, stock counts, inked, regions off the chart) and leaves a good record untouched. Tested. d95692c3

Played through and fine:

- The harvest from its hand button right through (Hamlet, a Mill and a 4×4 of Garden; 16 squares, coins per square, "The whole field is mown."), leaving mid-swing, entering twice inside half a second, losing the window's focus while holding the mouse: the camera back where it was every time; the farmhand comes back with a puff where his work took him. At night the field is dark but readable.
- A raid on a town of 24 buildings from "Watch" to "Raiders took 1,525 coins" (30 % of 5,085, the line right); no fishing or harvest hand is offered while a raid is on, and a raid due waits while a job runs (it comes the moment the player leaves): so a raid never arrives mid-job.
- Lightning, Bomb and Mallet on the Flag: it stands, the bomb costs its 60 coins. The Hand on a settler standing for a request picks nothing up (the drag pans).
- Time: 5 minutes away (no line), 9 hours ("Away 9 hours: 4 coins waiting"), 40 days (now in days), the clock set two days back (no line, nothing paid, purses do not run backwards), then on an hour ("Away 1 hour"). Playwright's clock.
- Empire files: truncated JSON ("This is not an empire file."), coins as text, rank 42, ships null, stock -5, a region "nope": all open, put right.
- Japanese at 390×844: The town asks, the price tag, the menu, the chart. German phone: founding, tabs.

Still open after round three (not mine, or not fixed, with why):

- **(controls/session owner) On the chart, a click on the island in play with a piece in hand builds there.** `?empire=new&seed=7&rank=3&coins=5000&stock=99&ship=cog`, chart, Dab Isle, Sail there; once there (the Flag in hand), zoom out to the chart and click Dab Isle: the Flag is planted from the map (20,000 coins' worth, and settling clears undo). Seen only when the Flag was taken up on arrival by a change I then backed out; a player who picks the Flag on the chart and clicks an island gets the same. A map click should open the card, never build.
- **(interface owner) "Nothing in hand: just look around. Pick a piece to build again." when a ship arrives at an island not yet yours** — the piece in hand is put down (round one's 7881dde5) and the once-a-visit idle toast fires as if the player had done it. Taking the Flag up instead fixed the toast but made the map click above plant Flags; backed out. The toast lives in `interface.ts` `tray.onChange`.
- **A request's reward pieces fly to the coin count, not the tray.** Collect the stall's first purse: a card with a tree on it (the 4 trees) flies with the coins into the coin count. `flights.ts` knows only the coin target; the tray button's place would need a second target from the interface. Small.
- **A chart name can still be cut by the phone's screen edge** when its island is at the edge of the view ("大漁…" at 390×844, ja): the names are painted on the sea, not placed on the screen, so a pan shows it. Not a bug of the rule; noted.
- **Raids: the keep, the lighthouse, a tiny and a huge town, on the chart and at the helm, sacks in water / on a roof / at the channel, the powers on the beached longship and the settlers' cog, a cannon, undo after each** — not reached this round (see below).

NOT TRIED in round three (honest list):

- Fishing and the cannon on a 390×844 touch page (no fisher at the pier on a fresh `rank=3` phone town within 90 s), fishing and the cannon in rain and at night, a ship coming alongside mid-job (boats are another owner's).
- Raids: with a keep, with a lighthouse, tiny and huge towns, while on the chart, at the helm; sacks dropped in water, on a roof, at the channel; Bomb/Mallet/Lightning on the beached longship and the settlers' cog; a cannon struck; undo after each.
- Changing island mid-placement drag, mid-undo, with The town asks open while "Go there" (asks closed itself when zooming out to the chart: fine), the helm route.
- Reload mid-placement, mid-raid, mid-voyage, mid-job, during the reveal, with the map showing; storage full (only "refused": the saver's test covers a refusing store).
- Frame-by-frame: crate opening, gift ship, reveal, rank moment (recorded at night, too dark to judge; "Hamlet" was reached), raid horn, the map's cross-fade. The purse's coins and the reward card were stepped through: no pop or jitter seen.
- Chinese at any size; 1440×900 in German and Japanese beyond the opening (round two did the openings).

## Round two (2026-12-09, later)

Fixed:

- **Two tabs on one empire** ({L}). The tab opened last writes it; the one already open stops saving at once and shows "This empire is open in another tab. What you do here is not kept." with "Open it here" (which reloads it, and the other tab yields in turn). BroadcastChannel, else a storage event. Tested in `src/empire/session/tabs.test.ts`; seen in a browser with two tabs. Touched beyond saver.ts: the session passes the empire's id and the line (`index.ts`), main.ts gives the line and the banner, two new lines in all nine languages.
- **"Sail there" held the camera for the whole voyage** ({F}). The view follows her until the player moves it (a pan or a zoom to a point); then she sails on by herself, the island under the view stays the one in play (the voyage no longer moves the focus while unwatched), and a tap on her or her wheel follows her again. Open for the controls owner: a short right-drag (80 px) did not let her go in one run while a 500 px one did; a direct camera move always does.
- **The chart's names lay across islands and ran off a phone's screen** ({C}). A name now goes under its island, else over it, else to its right, never across an island's land or another name; one wider than about an island and a half is set smaller; your own islands are always named. The compass rose moves clear of the island card in the same frame the card opens. Seen at 390×844 in German and at 1440×900.
- **Sack coins lost for good** ({S}). Steps: `&raid=now`, let a raid be repelled with sacks lying on the beach, don't tap them all; the raid ends "repelled", the coins stay held; the next raid began by setting held to 0, and a reload left them held for ever. Now untapped sack coins come back to the treasury when the sacks are gone (the next raid, another island, a reload). Tested in `empire.test.ts`.
- **Three request bubbles in one heap** ({B}). The town's askers stood on neighbouring cells, so their bubbles overlapped (seen by the settlers' cog). They now stand at least 2.5 columns apart.

Played through and fine: fishing from the real hand button (cast, wait, bite, strike, fight), leaving mid-cast, on the bite, mid-reel, after the window lost focus while holding, and twice in a row inside half a second, the camera always back where it was; the cannon job from its hand during a raid (fire, leave mid-reload, start again, a third gun); a raid with three cannons repelled with the prize line.

Still open after round two:

- **(camera owner) The open sea ends in a hard ink line under the horizon in every first-person view.** Cannon job during a raid (`?empire=new&seed=7&rank=3&coins=5000&stock=99&raid=now`, 15 houses, three cannons on the east lawn, tap a cannon's hand): a black line runs across the whole screen with a band of paper between it and the sky; the same, fainter, at the helm and fishing. The sea plane stops short of the horizon (its far edge or the eye's far plane). Pictures `shots/p6-cannon-firing.png`, `shots/p4-run-5.png`.
- **The harvest was not reached.** At midsummer (`&play=960`, the integration script's way) a 4×4 square of Field became a bowling green (Free build's rule for a square of field), so no wheat and no harvest hand in 150 s. Not an Empire bug in itself, but a player answering "a wheat field" with a square of Field gets a bowling green; worth a line in the request or a check of the wheat field's shape. The jobs owner's own harvest run covers the job itself.
- **The homes request stands its asker by the Flag:** its bubble lies over the Flag's banner (`?empire=new&seed=3`, found, wait 25 s). Small.
- **Raids were not tried** with a keep, a lighthouse, on a tiny town, while on the chart or at the helm, nor sacks dropped in water, on a roof or across a channel; the powers on the cog, a request resident, the longship beached. Pass 2 got one more run (the price tag closes on crossing to another island: fine).

## Summary

15 bugs found, 12 fixed, 3 open (+2 open notes for the controls rebuild). By pass: camera 7 (5 fixed, 2 for
the controls owner), changing island 0 new beyond pass 1's, building 2 fixed, the sea 3 (2 fixed, 1 open),
raids 0, time and saving 2 (1 fixed, 1 open), languages and sizes 2 (1 fixed, 1 open). Jobs (pass 5) were
only touched through the helm's keys; fishing and harvest were not played through: still to do.

Open, worst first:

- **Two tabs on one empire: the tab closed last wins, the other's work is lost silently.** `?empire=1`, found; open a second tab at `?empire=1`, place 3 houses there; back in the first tab place 1 house; close the second tab, reload the first: the second tab's 3 houses are there, the first tab's house is gone. Cause: both tabs save the whole record with no lock. Belongs to `src/empire/session/saver.ts` (now off-limits to me): a BroadcastChannel/`localStorage` lease so a second tab opens read-only with a line saying so.
- **The phone's chart: names overlap the islands below them and run off the screen.** `?empire=new&seed=7&lang=de` at 390×844, found, pinch out to the chart: "Die Fruchtbare Ebene" is written across the top of Kliescheninsel, "Kliescheninsel" across the Forest, "Die Reichen Gründe" cut at the right edge; the compass rose sits under the island card. Seaview's chart labels (`src/render/sea/chart.ts`); picture `worst/10-phone-chart-names-overlap-open.png`.
- **A ship coming from Sail there holds the builder's camera for the whole voyage.** By design ("the camera keeps her in the middle"), but with no way to look elsewhere until she arrives; before ${S} a beached ship held it for good. For the camera owner to decide.

## Pass 1: the camera

- **Stuck unable to zoom on an island not yet yours.** Found the town, pan across a channel to a wild island, scroll: nothing zooms. Cause: a stock event there put a House in hand (the "crates opened" rule did not ask whether the island was yours), on no button, and a plain scroll set its run length. Fixed 7881dde5.
- **Escape lands on a different island.** Pan to the corner of the known sea, press Escape: the glide crosses a channel, the focus follows half way, and the view ends over a third island. Cause: the session followed the camera mid-glide. Fixed c981820e (the focus waits for the glide).
- **A screen of nothing but mist.** Pan as far as you can toward a corner of the known sea: the middle of the view sits on its outermost corner and the screen is all mist. Cause: the pan box was the known sea's outer edge. Fixed 6c5df062 (stops a third of a region inside).
- **The chart's card stays on the island view.** On the chart, drag to pan and let go over an island: its card opens; zoom back down: the card stays pinned over the town. Cause: any pointerup opened it, nothing closed it off the chart. Fixed 2211b45f.
- **Ships drawn whole over the mist, like ships in the sky.** Pan to the Fertile Plain (NW of home, seed 7), tilt to pitch 10: a galleon beyond the island's edge stands over the grey mist. Cause: past the focus region's edge the movers' edge cut is off in Empire and nothing hid them in the unknown sea (the fleet hides its own vessels; the town's harbour ships are not the fleet's). Fixed ba287caa (not yet seen in a picture: needs a harbour ship crossing into the mist).
- **(controls, open, for the camera owner) Shift+drag with House held turned the camera instead of laying a run.** `?empire=new&seed=11`, found, pick House, hold Shift, press on grass at cell (14,34), drag toward (40,34): the view tilted to straight down (pitch 85), nothing placed.
- **(controls, open) In the chart a left drag does not turn and a right drag pans; the view cannot be turned there at all** (yaw stays 45). Probably intended (north-up map), listed for the rebuild.
- **The red ring on the chart is cut straight on its west side.** Zoom out to the chart; the ring round your island has a vertical flat. Cause: the wobble was noise of the angle, which jumps at ±180°. Fixed 52de3fc6.

## Pass 3: building

- **Undo took down the Flag that founded the town and gave it back.** Plant the Flag, press ⌘Z: the Flag is gone, home stays founded with its gift, and the Flag is back in stock to plant on another island. Cause: undo is not gated, and Erase's "last Flag stays" rule never saw it. Fixed 2abd2782 (settling clears the undo history, as a raid does).
- **A square or run with none left does nothing on click.** Hold House, scroll the square up to 4, place it (it runs out at 15 of 16, correct), then click elsewhere: no shake, no price tag. Cause: placeRun never showed a refusal when the gate refused the whole run. Fixed 6577fd1d.
- Checked, fine: Dock refused in channel columns (0–2, 45–47) with "Too deep to build here"; undo after changing island does nothing (history starts over per island).

## Pass 4: the sea

- **A ship pinned bow-on against a shore stayed there for good, the view held on her.** `?empire=new&seed=7&rank=3&coins=5000&stock=99&ship=cog`, chart, tap the Fertile Plain, Sail there: the cog ran onto Kliescheninsel's south-east shore and sat (speed 0, course set) while the builder's camera stayed locked on her. Cause: neither turn fitted (her bow would sweep the land) and she has no way astern. Fixed 5edc8fdb: pinned with the helm or the autopilot asking to turn, she drops back stern first until she can swing (test in sailing.test.ts).
- **A quick tap of W at the helm set no sail.** Take the helm, tap W quicker than a frame: the sail stays as it was. Cause: the jobs' input read keys as held once a frame, so a key down and up between two frames was lost. Fixed 62fb5b2b (input.test.ts).
- Checked, fine: Go ashore on the Forest, Flag planted with the ship there ("A new island of yours"), the colony's tray; Sail there arrives and stops off the island.

## Pass 6: raids and powers

- Checked, fine: `&raid=now` waits while the town has fewer than 14 buildings (a square of houses is one building) and comes once it has; loot is 4% of the coins a trip; lightning on the longship spends a charge and clears undo. "Not now" on the raid banner only hides the banner (the raid goes on): fine, but its words suggest the raid is put off.

## Pass 7: time and saving

- **"Back to your empire" from Free build left Free build's interface over the empire.** `?empire=1`, found, menu → Free build, menu → Back to your empire: the empire's island with Free build's tray (all pieces, no counts, and the gate never asked: free building), the clock, season and weather buttons, Mischief, no coins. Cause: main.ts switched the game to the empire in the page, but the interface builds its Empire parts once, at start. Fixed 9208ab2d: the page is opened again at `?empire=1` (the Free build town saved first).
- **Two tabs on one empire** (open, above).
- Checked, fine: reload during the crates coming ashore (they carry on); six hours away faked with the clock ("Away 6 hours: 16 coins waiting"); a founded empire reloads straight onto the sea (no reveal again); Free build after Empire looks as before and writes only its own keys.

## Pass 8: languages and sizes

- **The note over the size stepper ran off the left of a phone.** `lang=de` or `lang=ja` at 390×844, found: "Tippe auf − und +, um ein größeres…" is cut in half at the left edge. Cause: one line, no wrap, pinned to the stepper's right edge. Fixed 12c7d2cb (Empire only: it wraps within the screen).
- **The phone's chart names** (open, above).
- Checked, fine: German, Chinese and Japanese openings at 1440×900; 800×500 and 2560×1440 have nothing cut off or off screen.
