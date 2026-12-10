# Shore: running note (Round A, branch `lights/a-shore`)

## Done (each a commit; tests beside the files)

- **Mend 2, fishing from the rocks.** The landing's rock fisher is told to the hands through
  `src/life/lights/shore/fisher.ts`; `src/empire/jobs/hand.ts` offers his hand (`Offer.settler`) and follows him.
  He is put aside while the player fishes from his rock. Checked with a real click (run 2: hand, click, job `fishing`).
- **Mend 12.** `src/life/lights/shore/ground.system.ts`: a tap target on a ripe grower's footprint (from the rules'
  `findProducers`), height by kind; gathers through the Work owner's `tapRipe`. The interface already offers the
  town every click with any piece but a mischief tool, so nothing is built there.
- **Build up the fire.** Four sizes (`src/parts/lights/fire.ts`: campfire, bonfire, brazier on a cairn, beacon basket
  on a post). A tap on the fire shows one pill on it (`src/ui/lights/fire.ts`, the tray's price look); refused plainly
  (shake, "Not enough gold"); paid: `feedFire()` → `LightsHost.fireFed(light)` → `LightsRun.fireFed` replaces the
  `fire` great light and lights again. The fire's reach at boot is `empire.fire.reach`.
- **Keep the fire in.** Flames and glow follow `glow` through the first night; spars laid as soon as the rules count
  them; a tap (or the hand over the nearest spar, `src/ui/lights/spar-hand.ts`) sends the nearest free settler
  running for it; `feedSpar()` when it lands; the five scenes at the edge of the light (barrel and chest washing in
  on the tide line with a steady glint, fetched up to the fire with coins / blocks rising; a survivor walking in out
  of the mist; the far light toward the nearest `WorldPlan.finds` beacon, placed where the view shows it, for 5 s,
  everybody at the fire turning to it; the ship's cat). `feedBlock()` from the fire's pill at night. "The fire
  held" line and blocks rising at the fire on `fireHeld`. The goal line says what to do at each point.
- **The boats are seen.** On `boat { n, landsIn }` the skiff's sail starts just past the light's reach and lands in
  `landsIn` s (speed from `sailTime`), on the beach nearest the newest house, inside the light (`shore/clear.ts`, the
  shell's `field.clear`), within 14 columns of the fire unless the house is not. The count leaves out those still
  aboard (`aboardOn`) once the rules count them on `settlers`: it ticks up as each steps off. A `settlers` with no
  `boat` before it still launches a skiff as before.
- **Mend 11.** `src/ui/lights/flag-moment.ts` (+ `shore/flagview.ts`): once a game the view eases (`nav.aim`) to the
  first flag, turned to the nearest yaw with no roof between the eye and the banner; `hud.hide` while the banner runs up.
- **Mend 13, mend 6.** `chapterPlayable` (words.ts): chapter 3's goal only with `finds`, later ones when
  `LightsHost.chaptersReady` says; the happiness number hidden below 20 people.
- **Pencil on the ground.** `shore/pencil.ts`, `pencil.system.ts`, `src/ui/lights/pencil.ts`: after a discovery, one
  still outline of the first suggestion's footprint (from its almanac recipe town) beside it, its almanac picture over
  it; fades after 300 s of play or when that building is discovered.
- **Derek's sky (2026-12-09).** No sky scripting in Empire: `skyFor` and `followSky`'s glides are gone. A new empire
  opens 30 s before dusk, year 0.4 (late summer), clear; a saved one where `state.sky` says (old saves mid-morning).
  The shell calls `empire.sky?.(part, progress)` before each tick and keeps `state.sky` for the save. The fire is
  lit as dusk passes half way, house or not.
- **Coins** on the interface at 0.71 of their size; the count's coin bumps only for one-time pay (discovery, a deal,
  the return), never for steady coins.

## Asked of others

- **Rules:** `pencil?(p: { entry, x0, z0, x1, z1, y, until } | null)`: the shore calls it when it draws an outline
  (and null when it fades); a building of that entry discovered with its anchor inside within `until` seconds of play
  pays its prize ×1.5. Also: `sky(part, progress)` (being done), `boat` before `settlers` with matching `n`.
- **Work:** the coins flying from `riseTo` (gold.system) are the Work owner's to shrink to 0.71 (the barrel's and
  chest's coins use it).
- **Look (render):** a fed fire's light spreads in `SPREAD_GREAT` (1.5 s), not the 3 s asked: a `seconds` hint on a
  great light whose reach grew would let it ease out over 3 s. The settlers and spars are very dark at night at the
  landing zoom (the hand over the spar is the way they are found now).

## Seasons and weather in Empire (run 3, `?season=`/`?weather=`, 1440×900)

They run: an unheld new empire reads `run/run/auto`, the phase and year moving (0.500 → 0.532 and 0.400 → 0.403
in 15 s), clear. Frame time 16.7 ms median and worst in every look (winter snow, festival, autumn wind, summer
rain and storm, spring fog). Pictures `.context/shore/s3-*.png`. For the **Look owner**:
- Winter: settled snow lies on the misted land as on the lit land, so in snow the edge of the light all but
  vanishes (white mist on white ground; the warm rim is not seen by day).
- Rain and storm (rain 0.75 and 1.0) show no falling rain at the landing's zoom: only the darker grade.
- Falling snow is not seen in the still either (snow 0.85).
- Autumn trees, fog and the night look right; nothing flickered at the mist's edge in what was looked at.

## Not done

- The flag "planted where roofs do not hide it" is the camera's turn, not a move of the Flag itself.
- Pencil: "uses the piece just placed" is not weighed; it takes the first suggestion that fits.
- Weather's clock is not restored from a save (time of day and year are); the first spell after opening is clear.
