# The Lights: run log

Plan: `docs/superpowers/plans/2026-12-09-little-empire-lights-swarm.md`.
Design: `docs/superpowers/specs/2026-12-09-little-empire-lights-design.md`.
Newest at the bottom.

## Stage 0 — Foundation (started 2026-12-09, evening)

| Owner | Branch | State | Last known |
|---|---|---|---|
| Engine | `empire/oneworld` | building | one world playable at 256 (`/?size=256&seed=5&towns=4`), an edit at island cost (9.7 ms), life follows the view; next: the designed world, the `?empire=1` shell, the light hook |
| Look | `empire/calm` | building | sea clutter removed; flicker measured with the clock running; next: the calm sea on one world, the mist, the flat map |
| Light | `lights/0-light` | building | started: great and small lights, the masks, the gate on edits |

Also running: the boats-and-docks fixer (`empire/harbour`), engine-independent.
Stopped and kept unmerged: the lattice branches (`empire/onemap`, `empire/fly`,
`empire/bugbash` after round three, and the first build's feature branches).

Previews: `:5198` the one-world engine as it stands (the Engine owner's
worktree); `:5199` the old stitched build (retired).

Gate 0 needs: the three owners' rows done, joined on `lights/main`; the art
director's scores on the mist, the sea, the map and the light's edge; then Derek.

**Joined (2026-12-09, 17:15)** on `lights/main` (worktree `wt-lights`): `empire/oneworld` (with `lights/0-light`) + `empire/calm`, no conflicts. Typecheck clean; 138 tests pass (light, the big world, districts, app, translations); a smoke run of `/?empire=new&seed=7` shows the landing lit in the mist, no page errors.

| Owner | State | Notes |
|---|---|---|
| Light | done | 28 tests; full mask 1.5 ms, an edit 0.03 ms |
| Engine | done except the boat (left to Stage 2) | an edit 16 ms in the page on a full 256 world; Free build's digest identical; open: a 100 ms frame when an edit's decoration lands, memory about 1 GB, 3 s load |
| Look | mist and flat map in; still to report | flicker check on the one world, nav and fly checks retargeted, frame times |
| Art director | scoring | report to `docs/lights/art-0.md` |

**Derek pinged for Gate 0** with the preview on `:5198` (`/?empire=new&seed=7`).

**Gate 0 passed (2026-12-09, about 17:30).** Derek played the empty world: "world 0 is pretty solid i like it". He asked for one change, done on the trunk: in Empire a right click (no drag) erases again; a right drag still turns the view.

Stage 0's Look owner finished after the join and is merged: mist, flat map, `nav-check` 39/39 and `fly-check` clean on one world, 60 fps at every zoom. Open: `tools/sea-flicker.mjs` is not at zero (the town's own smoke, oars and gulls crossing the water; the shore's pencil lines while panning); the art director's Stage 0 report is still to come (`docs/lights/art-0.md`); the boat waits for Stage 2; a 100 ms frame when an edit's decoration lands; the lattice code is still in the tree (to be removed at Stage 1's join).

## Stage 1 — Chapters 1 and 2: Landfall, Staying (started 2026-12-09, about 17:40)

Trunk `lights/main` at 16984e83. Contract: `docs/lights/CONTRACTS.md`, Stage 1.

| Owner | Branch | State |
|---|---|---|
| Rules | `lights/1-rules` | building; first cut (`Stage 1: the rules' first cut`) awaited by the other three |
| Town | `lights/1-town` | building |
| Interface | `lights/1-interface` | building |
| Jobs | `lights/1-jobs` | building |

Gate 1 needs: the four joined; the lattice code removed; the art director on what Stage 1 drew; then Derek plays landfall to the flag.

**Joined (2026-12-09, Stage 1)** on `lights/main` (worktree `wt-lights`), every branch at its final head:
`lights/1-rules` f4ca823f, `lights/1-interface` d0a3f107, `lights/1-town` e3203b19, `lights/1-jobs` 3a50858b,
and the art director's `lights/0-look-fix` 0e2e8766. Conflicts only in `src/app/main.ts`, `src/app/lights.ts`
and the eight locale files (both sides kept).

Wired at the join: the interface reaches the new town directly (`src/ui/lights/town.ts` imports
`src/life/lights/{taps,empire}.ts`); a discovery's name is written by the building in the unlock words' look
(`src/ui/lights/names.ts`, from `labelsOn`); chapter 1's sky follows the Empire (`skyFor` in
`src/app/lights.ts`: dusk held until the first house, night through the Empire's first night, a glide to dawn,
then the day runs), and the fire is lit at nightfall (the town's night no longer counts dusk); the jobs pay
through the real Empire, their felled trees are saved beside it (`state.jobs` in the empire's record); a
settler fishes from the jobs' rocks by day once the first house stands (`Landing.rock`); undo and redo ask
`allows` (`editsToReach` in `src/ui/lights/gate.ts`; `Game.peek`); the three goal lines, "Discovered!" and a
reworded mist refusal in all nine languages; a Gold row in `docs/empire/glossary.md`.

Seam bugs fixed: the Rules' discovery prices built the almanac's scenarios through the light's gate and on
the 256 map, so the first house threw inside `see()` and stopped the page's frame loop (now built with
`withoutBuildGate` and on the 48 map); the opening's browser test still counted 8 wreck blocks.

The lattice removed (175 files, about 28,900 lines): `src/empire/session` 11, `src/empire/sea` 8,
`src/empire/*.ts` 24 (api, state, empire, chart, ships, rank, raids, purse, census, codec, store, appraise,
requests, sim, tuning, stage, flag-colour and their tests), `src/life/empire` 24, `src/ui/empire` 18,
`src/render/sea` 13 (kept: `plan.ts` cut to the flat map's zooms, `chart-space.ts`), `src/fly/{across,space}`
3, `scenarios/empire` 21 (kept: `pieces/`), the lattice-bound unregistered jobs 6 (helm, harvest, record,
almanac's fish page, testing), the lattice's tests in `src/life/raid` and `src/life/town` 2,
`tests/e2e/empire-save`, `tools/ships-overlap.mjs`. Moved: the cannon's crew, guns and fire to
`src/life/cannon/`; the jobs' fishing numbers to `src/empire/jobs/tuning.ts`. The raid's gold
(`src/life/raid/gold.ts`) stays dormant with its own small `RaidEmpire` type for Stage 3. Free build's
Empire switch is now the address alone (`?empire=1`).

Checks: typecheck and lint clean across `src tools scenarios tests`; unit tests of everything touched pass
(about 700 in 90 files, by folder); `tools/translate/lines.test.ts` passes, `npm run translate` 0 missing,
0 stale (450 retired lines removed per language); `tools/digest.mjs` identical before and after for every
Free build scenario and island (only the deleted empire scenarios gone); e2e `start`, `interface` and
`src/ui/lights/lights.e2e.test.ts` pass. Smoke run (`.context/lights-gate1/smoke.mjs`, 1440×900, 21 s): dusk
at the landing, a House spends a block (and is a discovery), night falls and the fire is lit, the count
appears after the night, chapter 2 begins, a stall bought and placed earns 0.3/s and its coin rises; no page
errors. Pictures: `.context/lights-gate1/1-opening-dusk.png` … `4-stall-coin-rising.png`.

Open for Gate 1: the wreck and the settlers are hard to see at the opening's zoom; the opening "dusk" reads
much like day; the first boat brings one settler and the next comes only once a home stands empty (by
design); the jobs and away earnings were not played in the smoke run; any throw inside the Empire's `see()`
or `tick()` still stops the frame loop (no guard in the shell); the key hints at the bottom left lose their
words at night.

**Derek pinged for Gate 1 (2026-12-09, about 18:40)** on `:5198` (`/?empire=new&seed=7`), trunk at 5bbe264a (a guard added so a fault inside the rules can never stop the game). The art director is scoring Stage 1 in parallel (`docs/lights/art-1.md`). Known before he plays: the opening's wreck and settlers are small; dusk reads like day; fishing and felling, away earnings, the flag ceremony and a discovery's name were not seen in the join's smoke run; no sound has been heard by any agent.

**Art director on Stage 1 (`docs/lights/art-1.md`): redo, five lines below 4.** Two fixers ran and are merged (trunk 31ff1ff8; typecheck and lint clean; 452 tests in ui, app, empire, the town and translations pass):
- Town: the wreck reads as a boat aground with a closer opening view; a real dusk and a five-second nightfall with the fire lit; flying coins and cards keep their colour; homes lit at night; the fire's smoke; "Discovered!" on a paper tag. A house's heavy frame is down from about 80 ms to about 35 ms (target 20). Open: a 160 ms freeze on the page's first click (the browser starting audio); trees under the mist still sway.
- Interface and hands: at most two small ink hands, none before morning or on the map; a glide into and out of the mini-games; special pieces at the end of Build with prices under them; The town asks as one small card; a goal line that keeps up; nothing of the tray on the map; the phone layout. Open: the axe is still a dark block; fishing on seed 7 looks down a channel; hands do not hide during the flag ceremony.

Gate 1 still waits on Derek. The preview on `:5198` stopped at its two-hour limit.

**Gate 1 passed (2026-12-09, about 19:45).** Derek: "it looks reasonably good. I think it's fine." His notes: the mini-games are poor but can be cleaned up by later agents; he does not like the map ("enclosed border ... doesn't feel like a video game, it feels like some weird thing I'm looking at"); the change between the 3D view and the map should take the same time every time (hysteresis and a fixed duration, not tied to scroll speed). And: keep the swarm going continuously, do not stop at gates.

So from here gates are pings, not stops: the next stage starts as soon as the one before is joined, and Derek's notes are folded in as they come.

## Stage 2 — Chapter 3: Into the mist (started 2026-12-09, about 19:50)

| Owner | Branch | State |
|---|---|---|
| Rules | `lights/2-rules` | building (first cut awaited by the other two) |
| Voyage | `lights/2-voyage` | building: finds in the world, the boat, the helm, seeing, relighting |
| Finds | `lights/2-finds` | building: wrecks, ruins, beacons as drawn and tapped; map marks; a find's card |
| Map rework | `lights/1-map` | building: a game's world map with no frame; a timed transition with hysteresis |

Parked for a later pass: the mini-games' quality (felling's axe and views, fishing), sound heard by nobody, the first-click audio freeze, a house's 35 ms frame.

- Stage 2 rules done on `lights/2-rules` (978a0fd3): boat repair 20 blocks, beacon 900 gold, Lighthouse 450; a lost light sleeps its land and wakes it whole; chapter 3 paces at beacon relit 14–24 min of play. Voyage and Finds told to merge it.
- Stage 3 contract written (chapter 4: survivor town and its trader's deals, raiders only while playing, no rebuilding by itself, Mend paid, Cannon, powers bought). Stage 3's Rules owner started early on `lights/3-rules`; Towns, Defence and Interface start when Stage 2 joins.
- Discovery round A: one explorer playing chapters 1 and 2, writing `docs/lights/discovery-a.md`.
- Map rework merged (2f11088d): frameless map under the same mist, 0.6 s change with a two-notch band; pins for finds wait for the join. Stage 3 rules done on `lights/3-rules` (da666ebe); Defence owner started on `lights/3-defence`.
- Discovery round A in (`docs/lights/discovery-a.md`, 2f3da72f): 14 proposals, 13 mends. Faults found in chapters 1–2: free playing fields pay full discovery prizes; fishing at the landing unreachable; layout does not matter; one free green solves happiness; the settlers' skiff never seen; first night 97 s with nothing to do; nothing to buy after the flag.
- Round A started (contract in CONTRACTS.md): Rules on `lights/3-rules`, Work on `lights/a-work`, Shore on `lights/a-shore`, all from `lights/a-base` (trunk + 2-finds + 3-rules). Building: the mends, Hands wanted, Swelling bubbles, Build up the fire, Keep the fire in, Show them once, Big days pay, the boats seen, Coins say what sold, the return, the flag's moment. Waiting on Derek: the two mini-games redone in the town's view (Timber!, The net). Later: Sacks at the door, The tide gives back, The morning boat.
- Stage 2 joined (chapter 3 playable end to end on seeds 3, 7, 11; typecheck, lint, 416 targeted tests, Free build fingerprint identical). `?empire=new&seed=3&chapter=3` opens a throwaway at chapter 3. Art director Stage 2 and Stage 3's Towns owner started.
- Derek (21:01): people pass through hilltops: unacceptable. Walkers fix started on `lights/x-walkers` (invariant, hops for one level, ladders for more; both modes).
- Stage 3 Defence done on `lights/3-defence`: raids play, reported once; no rebuilding by itself; Mend paid; cannons crewed; manning a gun; powers spent. Gap: on seeds 7 and 3 the fire's terrace has no walking way to a beach, so raiders cannot land at a terrace town: handed to the walkers fix (hops and ladders as routes). For Stage 3's Interface owner (after Shore frees `src/ui/lights/**`): Mend and powers on the tray with buying, `mendQuote` at the cursor, hide the Rebuild switch, the raid warning card.
- Derek (playing Stage 2): coins 1.4× too big; no coin for steady income, only for one-time things. Sent to Work, Shore and Rules (`earned` gets `why`); proposal 14 and market-day double coins cancelled.
- Derek (playing Stage 2): a placed house must not bring night; day-night, seasons and weather should just run. Sent to Shore and Rules: no scripted sky; a new game opens 30 s before dusk.
- Walkers fix merged (`lights/x-walkers`): `footing()` invariant for every drawn person, hop links (one level) and ladder links (2–6 levels) in the walking graph, a drawn ladder. Free build fingerprint changed on purpose in `nav` (and `dressing`, which carries it) for 103 of 402 scenarios; shape, mesh, parts and code identical. New baseline d048987f32ed. Free build residents now hop terrace edges too: a behaviour change to live towns that needs Derek's yes before any deploy.
- Round A: Rules done (b1fd4289: stall 170 gold, flag 7.1–7.7 min, taught trades are hands added), Shore done (sky unscripted, opens 30 s before dusk), Work finishing against the real rules (bubbles smaller). Stage 3 Interface started on `lights/3-interface` (Shore + Defence + rules).
- For Look later: settled snow lies on misted land in winter (the light's edge vanishes); falling rain and snow do not show at the landing's zoom; the fire's grown light spreads in 1.5 s, not 3; settlers very dark at night.
- Round A joined (436e4af9): typecheck, lint, 738 targeted tests; one smoke run (seed 7 from the open through dusk to night; seed 3 chapter 3; the map): no console errors. Pictures in `.context/join-a/`.
- Art director Stage 2 (`docs/lights/art-2.md`, 4a514e90): redo. Scores: map 2; story, motion, mist, helm, finds, phone 3; reads as Little City and plainness 4. Broken outright: map pins dead, mouse move cancels "Sail there", a click flips the helm's view, the boat lies through the wreck. Fix pass started: Look (map in the game's own drawing, drawn marks with names and the boat, tappable; M eased; boat's lamp ring; sky by day), Voyage (helm view, set pieces shown, wind, wake), Finds (lit beacon by day, Found tag beside the find, shoals and bottle drawn, reefs, bubbles).
- Derek (21:46): the pencil ring is not the real border: annoying. Sent to Look first: no ring anywhere; the mist's edge sits exactly on the buildable boundary, about one column wide, as a wash edge.
- Derek (21:50): "coins are literally not smaller": true: with steady coins gone, the coins left were a discovery's, drawn 1.5× (×0.71 ≈ the old size). Fixed on the trunk (520e1ee7): discovery coins and block cards at the plain size.
- Derek: previews must open prepared ("have a prepared mechanic ball for me"). Prepared scenes started on `lights/x-ready`: `?empire=new&ready=night|town|flag|voyage|beacon|away|raid|trader` and a list at `?empire=scenes`. From now on every owner leaves a scene and every ping links scenes.
- Finds fix pass merged: lit beacon alive by day and the lamp catching as an event; Found! tag beside the find with a leader line; shoal and bottle drawn; reefs as weathered rock; chest and mend bubbles as the sea's small pill. Open: the wreck's salvage bubble sits ~1.5 columns off the hull; the tag's leader line stops short of a shoal; the shoal's patch has an angular outline.
- Stage 3 Towns first pass done on `lights/3-towns`: three towns grown on islands of their own, their clearing not the player's, smoke until met, banner by stance, the trader's cog with crates both ways. Cost regressed (life 0.21 → 0.69 ms a frame; an edit plus its frame 25 → 38 ms): sent back to fix before the join, with pier mooring and the unseen parts. Interface told to merge it.
- Merged: the mist's edge is the border (0621d4b3: no ring; the edge on the buildable boundary within half a column, tested); rules' `raidEnded` and `pencil`. Stage 3 Interface done on `lights/3-interface` (waits for the towns' cost fix to join).
- Map fix pass merged: coasts smoothed, drawn marks with names, the boat on the map, marks tappable (card opens), M glides, leaving the map under 20 ms a frame, the boat's lamp no longer a light, a fed fire spreads over 3 s. Open: snow still settles on misted land (winter mist only cooled); first full paint of the map ~2 s in the background; the whole nav-check and fly-check wait for the full gate; the clearing on the map still reads flat.
- Voyage fix pass merged (580 targeted tests): steer only on a held drag, a click does nothing, she lies off a wreck, "Sail there" plans round land and stops in reach; the chase eye higher and to port; the repair and the relight shown; the light spreads after the lamp catches; wind (pennant, streaks; 1.6 running, 1.1 across, 0.65 into it); a V wake. Open: the bow's view not looked at since its last change; no reason to trim the sail; the rough sea's look; the top half of the helm's screen is still mist by day; sea stacks still plain-sided. Stage 2's fix pass is all in.
- Prepared scenes merged: `/?empire=scenes` lists them; `/?empire=new&ready=night|town|flag|voyage|beacon|away` (seed 7 by default; `&at=`, `&season=`, `&weather=` work with each); `raid` and `trader` stubbed until Stage 3 joins (what to fill in: `docs/lights/requests/ready.md`). Every owner from now on leaves a scene.
- Fixed on the trunk (29173a5a): the shell never told the rules where the fire stands, so the fire could not be built up in a real game.
- The preview server on 5198 stopped at its two-hour limit (22:12). Not restarted: Derek told how to start it himself or to ask.
- Stage 3 Towns cost fix done (an edit and its frame 20–27 ms against the trunk's 24.7; a waking reach for life in Empire; life per frame unsettled on a busy Mac). Stage 3's join handed to the Interface owner on `lights/3-interface` (merges, `raidEnded`, `pencil`, marks on the new map, the `trader` and `raid` scenes, one smoke run). Stage 4 contract written; its Rules owner started.
- Stage 4 rules merged (chains by carrying, sawpit and quarry, ships and yards, routes, the Flag's towns; chapter 5 about 42 minutes of play). Stage 4 owners started: Work (`lights/4-work`), Ships (`lights/4-ships`), Pieces (`lights/4-pieces`).
- Preview restarted at Derek's request (22:42, two-hour limit again). All six prepared scenes opened on the trunk with no console errors (`.context/join-a/scene-*.png`). Bubbles still too big: sent to Work.
- Derek (22:51, 22:54): bubbles huge: halved on the trunk (77553efb), checked in a browser. The boat: WASD, faster, and sailing must reveal the world for good: sent to Voyage (controls, 2.6 columns a second, a 16-column explored swath) and Look (explored drawn in colour under a thin veil, in 3D and on the map).
- Stage 3 joined (chapter 4: survivor town, trader, raids, cannon and the gun, Mend paid, powers; scenes `ready=trader`, `ready=raid`): 1,085 targeted tests on the join branch, digest unchanged, one smoke run clean. Open: the raid's landing fix and manning the gun not yet seen in a browser; an edit plus its frame measured 41.5 ms in `ready=town` (target 20).
- Voyage: WASD (W forward, S back, A/D steer, no sail trim), 2.6 columns a second, a 16-column explored swath kept in the save: merged. Cove to beacon now 30–50 s. Dead sea toward the near map corner (27–53 columns) reported for the generator.
- Bubbles (Derek 22:55): one size, white only, a real pop (dashes) in place of the smoke puff: on the trunk.
- Derek (23:00): likes the unexplored vibe; reference is the game Sky; mist to be true neutral grey; borders softer, rounded, as banks of cloud; aesthetics first. Sent to Look with the explored veil.
- BUG on the trunk since the join: a new game discovers the survivor towns' cranes, ships and laundry lines (14 blocks, 32 gold at the open). Rules fixing: only the player's own things count.
- Merged (23:15): Look's explored veil and true grey banks of cloud (three states; border within 0.75 column; 16.7 ms a frame before and after); Stage 4 Work (every link carried, handcarts, loads waiting, workers seen, the woodcutter's axe and the tree's fall; scene `ready=chains`); the rules' fix "only the player's own things count" (a new game again opens with 6 blocks, tested on seed 7's real world; the e2e not re-run). "Hands wanted" lettering now only close up (it cluttered the town at the usual zoom).
- Checked in a browser on the trunk: `ready=town` and `ready=voyage` under the new mist: no console errors; pictures in `.context/join-a/grey-*.png`.
- Derek (23:20): I misread him: grey is what he dislikes (aggressive, scary, not cosy); he wants MORE colour cast. Sent to Look: warm luminous cloud following the sky (cream and peach by day, gold and pink at dusk, blue-violet at night), banks kept.
- Merged (23:35): warm cloud mist following the time of day (cream and lavender by day, gold and rose at dusk, blue-violet at night, rose and lilac at dawn); Stage 4 Pieces (sawpit, quarry, Monument, the Flag's bench and board; scene `ready=works`); Stage 4 Ships (the shipyard's card, hulls built on the slip, the launch, cogs on routes, a skiff; scenes `ready=shipyard`, `ready=launch`, `ready=route`). Stage 4 is all on the trunk.
- Open from Stage 4: `yards()[i].slip` counts side features (Rules); the start-at-99 bounds bug in `port-shape.ts:126`, `land-use.fact.ts:355`, `L06.water-rings.rule.ts:44`; the rules' `see()` budget test fails under load (3.9 ms against 3); the quarry's cut face close up; the skiff's helm unseen.
- Derek (23:27): the trader is "exactly what I wanted… very cozy… more stuff like this". Fixes sent to Interface: the card must not sway with the mast; no timer bar; the Blocks count does not rise when blocks come in; redraw the block picture (not a house); stars fly to the almanac. To Look: the mist must not hide the weather, and must follow the seasons.
- Merged (23:47): weather shows over the cloud and the cloud follows the year. Root cause of "no rain": the rain-and-snow shader only fell over the 48-column corner of the 256 world. Checked on the trunk in a browser: rain, snow, storm on `ready=town` (`.context/join-a/wx-*.png`): rain reads, moderate. Open: snow hidden under full cloud (surface shader not touched: Windows freeze history); the border is harder to find in daytime snow.
- Derek (23:45): at the helm, drag should look around and clicks should act (wrecks now, cannons later). Sent to Voyage: drag orbits, wheel zooms, clicks and E act from the helm, WASD steers.
- Seen in my screenshots, for Interface: a faint "Drawing your town" note still on screen 9 s after a scene opens; an off-screen find's "Found!" tag at the screen's edge when a scene opens.
- 23:49: the host session restarted: the preview and two agents (Voyage: helm look and click; Interface: trader fixes) were interrupted. Preview restarted on 5198; both agents resumed.
- Derek: "ships still don't part the fog at all". Checked by sailing on the trunk (`.context/join-a/part*.png`; dev handle `window.__lc.field`): the explored data is right, but the drawing is too weak to read: a 4.5-column pool round the boat, explored sea a faint pale blue under the veil, nothing on the map, and full cloud forced within ~16 columns of the world's edge. Sent to Look: explored WATER fully clear, the live clearing round her 16 columns, the map showing her track, the edge band 5 columns, several ships' clearings. Then Ships: cogs and the trader explore their tracks.
- Merged (00:00): Interface fixes (cards and bubbles over boats stand still; no timer bar on the trader's card; the Blocks tile rises as block cards land and matches the rules within 2 s; the block picture is a stack of three blocks; discovery stars fly to the almanac; the loading note goes at once; finds found before the game opened are not announced) and Voyage's helm (drag orbits, wheel zooms, clicks and E act from the helm, a seam for ships' guns). Checked in a browser on the trunk: helm drag (`.context/join-a/helm-*.png`), `ready=trader` (she lands at ~14 s with two deals, `trader-50s.png`); no console errors. Not done: a find's or town's card cannot open from the helm.
- Merged (00:04): `Look: ships part the cloud` (explored water under 3.5% cloud, the boat's live clearing 16 columns, explored land's veil 22% by day, the edge band ~5 columns, `view.setLamps` for other ships). Sailed on the trunk with real keys (`.context/join-a/p2-*.png`): in 3D she has open water all round out to the bank: right. The MAP still shows none of the water explored after it was first painted (`p2-5-map.png`; the field and `view.mistDebug` agree the cells are explored): sent back to Look. Ships owner started on cogs and the trader parting the cloud and exploring their tracks (`lights/4-ships-b`).
- Merged (00:11): `Look: the map shows what ships explored`. Cause: while any light was spreading, the shaders drew the field from before the spread outside its front, old explored ground and all, and the explored-only update waited for the spread to end. Re-sailed on the trunk with the same script: the map now shows her whole track as open sea down to her mark (`.context/join-a/p2-5-map.png`); the owner's picture from the cove shows the corridor open behind her. Also merged: the rest of the helm work (pills placed through the helm's camera, E does the nearest action).
- Started: performance pass on `lights/x-perf` (an edit plus its frame 41.5 ms in `ready=town`; target 20); Interface: cards open at the helm (`lights/3-interface-c`). Open for the sea interface: a chest bubble shows on the map beside the boat's mark.
- Derek (00:15): "previews are extremely laggy and not loading". Found: load average 7–8 with agents' headless browsers on the graphics card, and his tab was on the dev server, which reloads the page on every merge and serves hundreds of unbundled modules. Changed: port 5198 now serves a BUILT copy of the trunk from `wt-lights-preview` (`vite preview`; page load 87 ms, 61 fps in a headless check); `tools/refresh-preview.sh` puts the trunk into it when I choose; while the preview is up it holds browser slot 2, so agents run one headless browser at a time.
- Merged: `Ships part the cloud` (cogs, a launched ship, the skiff and the visiting trader explore their tracks with reach 8 and get live clearings).
- Merged and in the built preview (00:25): cards open at the helm (first Esc closes the card, the next leaves; the trader's deals only when alongside).
- Merged (00:30): the performance pass. Same-session comparison under load (town scene, median / worst): edit 26.2 / 38.2 → 16.9 / 34.4 ms; edit plus its frame 29.9 / 42.3 → 21.2 / 38.4; worst frame in the 2 s after 49.3 / 249.5 → 24.9 / 91.5; frames over 33 ms 16 → 4. Quiet machine, town: edit plus frame 12.5 median, 27.6 worst (the session's first house). Left: the first ship leaving a pier (86–115 ms once per sea), the home district's dressing (~15 ms), joining districts per edit (~2.5 ms), `syncDressing` visiting every prop (~4 ms), the hand buttons' DOM reads each frame. New check: `npm run perf:edit` (within budget on the trunk); `budget.test.ts` on CPU time. Free build lines of the digest unchanged (78d81893).
- Started (00:35): art director for chapters 4 and 5 and the day's look changes (`docs/lights/art-3.md` to come); Stage 5a contract written and its Rules owner started (bridges, an ally, squads, warships, the Red Sails end to end).
- Stage 5a rules merged (aa466c95): bridges priced past six squares; an ally at standing 80; a squad 4,000 gold and 8 people; a galleon 12,000; the Red Sails' fort 5 longships and 20 soldiers, weakened to 4 and 16 for 30 minutes after a beaten assault (three cogs and two squads then take it); first assault 25 minutes after they notice; the half takes about 52 minutes of play. Owners started: Nations (`lights/5-nations`), Battle (`lights/5-battle`), Pieces (bridges carry the light, the barracks and squads seen: `lights/5-pieces`). Interface for 5a starts when Battle and Nations report.
- Art director on chapters 4–5 and the look (`docs/lights/art-3.md`, 21670052): the trader and towns pass with fixes; the raid is a redo (the manned gun looks through the town's houses; the town's gun never fires; the bubble slides and a missed click builds; no end line in 3.5 minutes); chapter 5 pass with fixes; the look passes in clear weather and every season, but rain and storm turn the cloud grey, rain falls only in a disc, snow loses the border. Broken outright: a 1.6–1.8 s frozen frame at a deal and on a block placed in a raid; Mend charging for a ruin under cloud; hulls overlapping at the pier and the slip. Fix pass started: Defence (`lights/3-defence-b`), performance (`lights/x-perf-b`), Look. Queued for when those return: Interface (words on the town with no paper; Esc throwing the view home), Ships and Towns (berths never shared; the crane in the survivor town; crates when blocks are bought), and the five cosy things (trader's crew ashore, the light that answers, birds ahead of the bow, the night watchman, noon at the yard).

## Stopped 2026-12-10 about 01:40: the weekly usage limit (resets 2026-12-13 03:00 Pacific)

All six agents were cut off mid-work. Nothing below is merged into `lights/main` (38c8eef9) or checked by the orchestrator. Each branch has a last commit "WIP: saved as it stood…" where work was uncommitted.
- `lights/1-map` (Look): FINISHED commits, unmerged, unverified: rain keeps the cloud warm and a storm broods in colour; rain across the whole picture; a survivor town's smoke reads over the cloud; no ring inside the player's land and the border holds in snow; plain rain is not a storm. Not done: ring wakes, birds ahead of the bow.
- `lights/5-pieces`: bridges carry the light (each bridge square a light of reach 3), the barracks and squads' life, an ally's light, scenes `ready=bridge` and `ready=barracks`, nine languages. Stopped at the digest and `perf:edit` check.
- `lights/5-battle`: the expedition against the real rules (sail, "Sail on", the sighting, the sea fight reported), the drawing (longships, gunners, smoke, splashes), a stand-in fort, the fleet parting the cloud. Stopped writing its scenes file; the landing and relight not confirmed.
- `lights/5-nations`: the Red Sails' coast and palisade fort in the world, the fort alive (palisade, gate, dark beacon, watchfires, banner), scenes `redsails`, `noticed`, `assault`. Stopped on the buildings' art (longhouse, hut, watchtower, jetty).
- `lights/3-defence-b` (the raid redo): only uncommitted work, saved as WIP: stopped while moving the scene's Cannon to the shore. The raid in the preview is still broken as art-3 describes.
- `lights/x-perf-b` (the 1.6–1.8 s freeze): nothing written; cause still unknown.
- Not started: Stage 5a's interface and join; the queued art-3 fixes for Interface, Ships and Towns; four of the five cosy things.
To resume: SendMessage each agent (their work is saved), merge `lights/1-map` first after a look, then rebuild the preview with `tools/refresh-preview.sh`. The preview server on 5198 stopped at its two-hour limit; the built copy in `wt-lights-preview` is at 96f1b742.
- Resumed 2026-12-10 on Fable at Derek's word (merge what is done, finish what was nearly done, start nothing new): merged `lights/1-map` (weather fixes) and `lights/5-pieces` (bridges carry the light, the barracks and squads, scenes `ready=bridge`, `ready=barracks`): typecheck, lint, 831 targeted tests, Free build digest 78d81893 unchanged, `perf:edit` within budget. Not looked at in a browser by me. Two Fable agents finishing `lights/5-nations` and `lights/5-battle`. Held: the raid redo, the freeze, Stage 5a's interface.
- Dev preview published at Derek's word (2026-12-10): https://yaoderek.github.io/littlecity-dev/ (new public repo yaoderek/littlecity-dev, gh-pages, built files only; `tools/publish-dev.sh` republishes the trunk). Its storage is prefixed "dev:" by a script in each page, because that address shares browser storage with the old forwarding page; no CNAME, no forum, no analytics, noindex. Checked in a browser: `ready=town` runs, databases are `dev:little-city*`, only yaoderek.github.io contacted, no errors; the forwarding page and littlecity.io still answer 200. Published commit 16b229f2.
- Dev preview's front page now opens Empire itself (`?empire=1`: the saved empire or a new one from landfall); `?restart=1` forgets it and starts again; `?free=1` opens Free build. Checked on the published site: fresh opens chapter 1 with 6 blocks and 0 gold; a house placed is kept across a reload; restart returns to 6 and 0; no errors.
- Merged `lights/5-nations` (finished on Fable): the Red Sails' coast, palisade fort, dark beacon, watchtower, longhouse, huts, jetties with crews, scenes `redsails`, `noticed`, `assault`; 281 targeted tests after the merge; digest and edit budget as the agent reported. Looked at one picture (the fort, seed 7): right. Not done: no event for the noticed moment's line; outposts unmarked on the map; ships casting off can pass through a neighbour's bow; a knoll outside the gate on seed 7; the buildings and piers are drawn meshes that block no walking (Battle must keep soldiers clear).
- Merged `lights/5-battle` (finished on Fable): the fleet ("Send the fleet" pill), the sea fight at the flagship's helm (three longships sunk and one taken in 81 s at 16.7 ms a frame in the agent's run), the landing, the gate opened by the flagship's guns, the relight calling `fortTaken`; scenes `fleet`, `seafight`, `landing`, `relight`. 191 targeted tests after the merge. Opened `fleet`, `seafight`, `redsails`, `relight`, `barracks` once each on the merged build: no console errors (`.context/join-a/s5-*.png`).
- STILL TO JOIN for Stage 5a (not started, held at Derek's word): the battle still fights at its own stand-in fort, not the Nations owner's real one (the note `docs/lights/requests/battle.md` and `nations.md` list the seams: `berthPose`, `setBattleShips`, `setGarrisonAshore`, the plan's `berths`, `mouth`, `beach`, `landing`, `way`, `gate`, `beacon`, `walls`, `yard`); no fort's card or barracks' menu (Interface); boarding is too sudden (a few seconds' warning and a way out); prizes not added to the player's ships; in `ready=fleet` I count two cogs and the settlers' boat where three cogs are promised.
- Dev preview republished with all of the above.
- Derek (2026-12-11, after playing the dev site from a fresh start): "I don't even understand how to start playing the game… it would be nice if there was somewhat of a tutorial… confusing and hard to understand." Started one Fable agent on `lights/x-guide`: a guide that teaches by doing, one small note and one pointer at a time, driven by the rules' state (landfall through the first voyage, then one line at each later first), remembered in the save, replayable from the menu; and the goal pill and "The town asks" made to always answer "what now?".
- Merged `lights/x-guide` (2026-12-11): the guide: one small note above the tray and one pointer at a time, driven by the rules' state; 55 lines in nine languages; chapter marks; the goal pill always shown with a chevron; "The town asks" leads with "First:"; "Show the guide again" and "Hide tips" in the menu; taught steps kept in the save. Seen by me on the built trunk: the opening note and the marked square by the fire (`.context/join-a/guide-0-open.png`). NOT seen in a browser by anyone: the Stall, shut, fire, repair, raid, Mend, cart, shipyard and cog steps, and the agent's last fixes. No guided run reached the flag from a fresh start (the script had 69 gold at 560 s against a Stall at 170): the Stall is 60 again (tuning.ts, with the reason) and the model player's flag bound is 4–10 minutes. Open: in `ready=town` a tap on the guide's marked square did not plant the Flag (cause unknown; the square was removed for Flag and Stall); quiet stretches through dusk and the first night; chapters 6 and 7 have no steps.
- Dev preview republished.

## Handed over 2026-12-13

This log ends here. Derek asked for the build to be run as a studio (a lead per area, a solid core before
small content, a campaign of several days) by a fresh chat. The handbook is `docs/studio/STUDIO.md`; the live
state is `docs/studio/BOARD.md`. This file is history.
