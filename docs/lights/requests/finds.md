# Finds — running note

## Art-2 fix pass (2026-12-09, branch `lights/2-finds`, merged `lights/main` at 4a514e90)

Pictures: before `.context/lights-2-finds/*.png`, after `.context/lights-2-finds/fix/*.png` (worktree), from
`tools/turn.sh gpu node src/life/lights/finds/testing/look.mjs --out .context/lights-2-finds/fix [--only …]`.
16 tests (`src/life/lights/finds/finds.test.ts`, `src/ui/lights/finds.test.ts`).

| Fix | State | What |
|---|---|---|
| 3 lit beacon | done | Catching (`lampSize`, tested): 0.4 s nothing, a spark (glint), the fire grows to 1.5× by 2.2 s, settles by 2.5 s; at the peak the stone warms (`beaconMesh(true)`: #6b5a4c under the gallery, a red pennant on the finial), the two gulls on its gallery go up, `tellFinds('lit')` → the interface rings the bell. Burning: a glowing core in the cage and flame drawings turned to the eye (8 a second, steady at rough) standing well over the cap, a thin smoke, the keeper's fire. Night: a warm pool round its foot and a warm beam (#ffe2a0, 35%, 12 long, own mesh) faded out while it points within 30–45° of the eye. |
| 3/8 the moment | done | "Found!" (the town's paper tag) beside the find, up and to one side, with a short ink leader to it, for 3 s; queued one at a time 0.6 s apart, each with the bell; only once the find is drawn (given up after 4 s otherwise); off screen: at the screen's edge on its bearing, no leader; kept at the helm (`data-ui-keep`). The pencil drawn at full ink for those 3 s is NOT done (the mist is the Look owner's). |
| 7 nothing to see | done | Shoal: a soft darker wash (MIST, never inked), broken foam dashes on its bar, fish shadows circling (6/4/2), a fish leaping every 3–5 s with a splash puff (not at rough), two gulls wheeling (2/1/0). Bottle: green corked, a chart inside, bobbing and turning, a glint every 2 s; "Pick it up" (pill or card, boat within reach) → `salvage`, it rises out of the water toward the boat. Both named, belled and carded ("A shoal", "A bottle with a chart in it"). Map pins for them: not in the marks' kinds (Look's `MistMask.marks` type). |
| 10 reefs | part | My reef: the game's own weathered stones (`mound`, as boulders), dark wet #5b5a5e, weed, foam. The voyage's reef columns (`find.reef`) each get a heap of broken wet rock on top and weed, stones and foam round the foot. The pale drums' sides and the tall lone sea stacks are terrain: Voyage (generator heights). |
| 12 bubbles | done | No more 3D card discs: the sea's own paper pill (`lc-sea-bubble lc-sea-icon-only`, 30 px, chest or trowel-and-house in ink), dimmed at night (brightness down to 0.62). The mend pill stands at the ruin's foot. Taps: a ruin on its own stones and props, the beacon on its tower (spheres along it), so the one behind never opens. |
| 17 | done (mine) | Crates are separate meshes on her deck, lifted down one by one in short arcs into the rowing boat (tested: never all at once). The beacon's plinth fits its column (drawn at 0.72 width). |

Also: the ruins are now kept from the town's mending even before the finds host is given (any ruin in an
empire waits until the finds are known), and with no gap when the host changes (it was mending them in a test).

**Not done / open**
- Seen in the last picture only, not fixed: the wreck's salvage pill drew about 1.5 columns up-left of the
  hull (`fix/wreck-2-colour-bubble.png`), while the ruin's and the bottle's pills sat right. Its anchor is the
  hull's own point (`lay.hull`, the same the hull mesh is drawn at); not reproduced within the four runs allowed.
- The find's pencil at full ink for its 3 s (fix 8): needs the mist (Look).
- Pins for shoals and bottles on the map: `marks` kinds are Look's.
- Fix 10's sea stacks and the drums' sides: the generator (Voyage).

New lines (all nine languages): "A bottle with a chart in it", "Fish gather over the bar here.", "Someone threw a
chart into the sea.", "Pick it up" ("A shoal" existed). New file `src/ui/lights/finds.css` (my CSS, kept out of
`lights.css`). Entry point for the map's marks: `openFind(id)` exported from `src/ui/lights/finds.ts`.

---

# Finds (Stage 2) — running note (kept)

Branch `lights/2-finds` (worktree `wt-lights-2-finds`), merged `lights/2-rules` (978a0fd3) and `lights/2-voyage`
(af0f95b3). Pictures: `.context/lights-2-finds/*.png` in the worktree, from
`tools/turn.sh gpu node src/life/lights/finds/testing/look.mjs [--seed 7] [--only wreck,ruin,beacon,timber,ui]`
(the real app at 1440×900, the real rules; the look opens the mist over each find with its own mask and
stands a boat in where the Voyage owner's will lie).

## Done (13 tests: `src/life/lights/finds/finds.test.ts`, `src/ui/lights/finds.test.ts`)

Files: `src/life/lights/finds/{finds.ts, layout.ts, finds.system.ts}`, `src/parts/lights/finds.ts`,
`src/ui/lights/finds.ts` (+ CSS at the end of `src/ui/lights/lights.css`).

1. **Wreck on a reef**: the after half of a hull (scale 3.4 of a fishing boat, ~4.4 long with her ribs) heeled on
   wet rocks with foam rings, her bow run toward the nearest land, bare ribs and keel where the fore part was,
   sprung planks, mast stump, cocked yard and a torn sail, crates and a barrel on deck, 3 gulls (2 phone, 0
   rough). Pencil through the mist when seen, colour where clear (the view's mist does both). With the boat
   within `FIND_REACH` (6): a chest bubble; a tap → a rowing boat (the `rower` part ×2) rows from the boat to
   her seaward side, three crates go down into it (she is now picked clean: the same hull without her cargo),
   it rows back, and as it comes alongside `salvage(id)` is called: block cards fly to the Blocks count, the
   rules' `earned` raises the gold coin.
2. **Old ruins**: round each ruin find (within 6), the world's own damaged blocks get ivy on their outer walls,
   moss cushions, a fallen fluted column, a carved stone with a sun, a lone broken marble arch OR a temple's
   steps with column stumps, and crows on the broken tops (3/2/0). The ruined hut gets the small set. The town
   never mends them by itself: `Director.keep(sid)` (see below). Once the column is clear: a mend bubble; a tap
   → `mend(id)` → the director's ordinary mending runs (builders with ladder and hod, scaffolding, course by
   course: the game's own), the crows fly off; ivy goes once all is sound; the rules pay the discovery.
3. **Dead beacon**: a 4.6-tall dark eight-sided stone tower on a stepped plinth, a band, slits, a door turned
   inland, a corbelled gallery, an iron cage and domed cap over a fire bowl of cold embers; a ring of hearth
   stones at its foot. Relit (`finds().relit`, from the voyage's landing or the card): the bowl's fire catches
   over 2.5 s and burns warm (breathing ±4%, not at the rough levels), the `lighthouse-beam` part turns slowly
   at night (`beamLevel`), the keeper's fire burns at its foot with a warm pool (no pool at rough).
4. **Good timber**: a tall dark fir (2.6–2.9) over each tree of the stand (within 2.6 of the find). The first
   tree of the stand felled calls `salvage('timber')` (12 blocks) and the cards fly from it. **For the jobs**:
   `goodTimber(): ReadonlySet<CellKey>` and `fellingTimber(cell, on)` from `src/life/lights/finds/finds.system.ts`
   (pay more for these trees; call `fellingTimber(cell, true)` while your own tree is falling so my fir steps aside,
   `false` after). **The ruined hut** is the voyage's real ruin (`id: 'hut'`), dressed and mended as above.
5. **Found!**: on the Empire's `found` event (whoever calls `found(id)`: the voyage as she sees, and this system
   for any find whose column is seen): two strokes of a ship's bell (784 Hz, the game's bell timbre, sound
   setting and volume respected), and a paper tag "Found!" over its name beside it for 3 s, kept below the HUD.
6. **A find's card**: a tap on a find in the town (or its map pin): one small welcome-style card beside it: name,
   one line, and only what can be done: "Sail there" (only if the shell gives `sail`), "Salvage" (boat by it),
   "Relight: 900 gold" (greyed with "Sail the boat beside it to relight it." until the boat is by; then
   `relight(id)`), "Mend" (lit ruins; else "Bring a light near to mend it."). 21 lines in all nine languages.

Caps: gulls 3/2/0 a wreck, crows 3/2/0 a ruin, ivy 3/2/1 a building; at rough: no firelight pools, no lamp breath.

## What I hand over (exactly)

- **The map's marks**: `src/app/main.ts` now calls `view.setMist({ size, bytes, version, lights, goal, marks })`
  where `marks: readonly { id: string; x: number; z: number; kind: 'wreck' | 'ruin' | 'beacon' | 'beacon-lit' | 'timber' }[]`
  (columns; one per found find; added as an optional field of `MistMask` in `src/render/api.ts`). setMist is
  called again whenever the marks change (`ui.lights.finds.marks().key`), with the same field version.
  Until the map draws them, the interface draws them as 26 px DOM pins over the map (`PINS_IN_DOM` in
  `src/ui/lights/finds.ts`; set it false the day the chart draws `marks`). Pins open the find's card.
- **The finds' host** (`src/ui/lights/finds.ts` `FindsSource`, given in `main.ts` `findsSource()`): `list`
  (`findsFromPlan(plan)` = `plan.finds`), `mist(x, z)` (the field's bytes). **Voyage, please add** `boat()`
  (where the boat lies, world columns; null while wrecked) and `sail(find)` (take the helm toward it) there:
  without `boat` no salvage bubble ever shows and "Relight" stays greyed.
- `empire.setFinds(list)` is called by the interface when it starts (the rules' note asks the shell to; harmless twice).

## Waiting on others

- **Voyage**: `boat()` and `sail()` in `findsSource` (above). The ruins are houses and towers at stage 3, 60%
  burnt (`src/world/big/finds.ts` `lay`): burnt-out houses read as the player's own fire. Please make them
  `marble` and `pillar` blocks with `cause: 'blast'` (cracked stone and rubble), so they read as another people.
- **Shell (Voyage/Engine)**: add `empire.lights()` to the great lights at boot and the `relit` event's light to
  the field (the rules' note); my card's Relight calls `relight(id)` and relies on that.
- **Look/map**: draw `marks` on the chart; the boat does not clear mist, so a wreck at sea stays in pencil
  until a light reaches it (the brief's "in colour as the boat nears" needs the mist to open round the boat:
  a small clear disc round her in the view's mask would do it).
- **Rules**: chapter 4's line "Trade with a survivor town, and see off a raid or mend after it" has no
  translations (`tools/translate/lines.test.ts` fails on it in every language; nothing of mine is missing).

## Changed outside my folders

- `src/life/mischief/director.ts`: `Director.keep: (sid) => boolean` (default none), consulted by `mendTick`;
  set by the finds system to the unmended old ruins. Free build never sets it.
- `src/app/main.ts`: `findsSource()` and `finds` in the lights host; `marks` in the `setMist` call.
- `src/render/api.ts`: optional `marks` on `MistMask` (type only).
- `src/ui/lights/index.ts`: makes the finds UI (`LightsHost.finds`), frames, closes and disposes it.
- `src/i18n/locales/*.json`: 20 new lines each ("Mend" reused as it was).
