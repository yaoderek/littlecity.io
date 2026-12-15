# Survey: every word in the world (Platform lead, 2026-12-14, trunk `ac9898c9`)

Derek, 2026-12-14: "its pissing me off that its nonobvious what is actually interactable and whats not why even
show text if i cant click or interact it"

The director's rule (decided): a tag floating over a thing exists only if acting on it does something, and it
shows how (a key cap "E" where E does it, else a small click mark), lifts and shows the hand on hover. Everything
that can be acted on shows a warm outline and the hand on hover (at the helm: when the centre circle is on it).
Story and status words are said once as a passing line and, if they name a to-do, go in the logbook. A tag
whose thing can be acted on says the act. HUD buttons and cards are out of scope. Free build never changes.

Read from the code, no browser. `src/life/lights/battle/` left out (Fighting 06d deletes it).

## Why it is confusing today (the one finding that matters most)

Every world tag is the same paper pill, `.lc-sea-bubble` (`src/life/lights/sea/sea.css:16-33`: `cursor: pointer;
pointer-events: auto`). The clickable ones are `<button>`s made by `bubble()` (`src/life/lights/sea/start.ts:673`).
The ones that do nothing are the same class with `style.pointerEvents = 'none'` set inline: the sea's said pill
(`show.say`, `start.ts:996-1001`), the storyteller's tag (`storyteller.show.ts:213-215`), the tide's tag
(`tide.show.ts:313-315`), the driftwood pop. They look the same, and the inert ones even sit over things that can
be clicked (the storyteller, the tide's piece). Nothing in the 3D world shows a sign on hover: there is no outline
and no hand cursor over anything (see "Hover and pick today").

## A. The machinery

| Piece | Where | What it is |
|---|---|---|
| The sea's layer | `src/life/lights/sea/start.ts:648` (`div.lc-sea`, `data-ui="sea"`) | Every sea and town tag is a child of it; kept while a job runs (`data-ui-keep`) |
| `bubble(ui, svg, act)` | `start.ts:673-686` | A `<button class="lc-sea-bubble">`, click calls `act`; placed by `place()` (`start.ts:1060`) through `view.worldToScreen` |
| `fill(b, text)` | `start.ts:1022` | Its picture and its words |
| The act's word, `wordB` | `start.ts:915-934`, set at `start.ts:1520` | At the helm, the nearest target in reach (the ring) wears it; `<kbd>E</kbd>` + words when it can be done, dashed (`.lc-sea-lacking`) when not |
| The said pill, `show.say(line)` | `start.ts:996-1020`; API `src/life/lights/sea/show.ts:41,57-76,120` (`sayAtSea`) | `.lc-sea-bubble.lc-sea-pop` (or `.lc-sea-name` with `name: true`), `pointerEvents: none`, follows a place or a ship for `life` seconds (default `SAID` 2.2 s) |
| `PriceTag` | `src/life/lights/sea/acts/gun.show.ts:178-240` | A `<button class="lc-sea-bubble lc-sea-tag">` on a stalk over a place (the gun's price, the duel's mend pill) |
| Tag spots | `src/life/lights/sea/tag-spots.ts` (`spotFor`, `standAll`, `standApart`) | Keeps pier tags and said pills apart |
| Town tags | `src/ui/lights/*.ts` through `view.worldToScreen` | Their own elements: fire pill, wishes, hands, names, pencil, Found!, the Flag's name, unlocks |
| The passing lines today | `host.tell` / `feedback.toast` (`src/ui/feedback.ts:34`, top centre, `.lc-toasts`, fades by itself); at a job the frame's bottom line `frame.hint()` (`src/empire/jobs/frame.ts:100,333`, `.lc-card.lc-job-hint`, bottom centre: `jobs.css:17`), used by the helm's keys line (`start.ts:656`) | No "say once" memory in either |
| The logbook | `src/ui/lights/logbook.ts` (sheet), rows from `src/ui/lights/guide/todo.ts` `todoRows` → `storyOf(f, more)` (`todo.ts:239`) | Stops end at `beacon` (`todo.ts:178`); open to more stops: `boatStops` (`todo.ts:191`) and `townStops` (`todo.ts:212`) are the two extra sources. No stop for any lighthouse past the beacon, any fort or any visit |

## B. Every tag in the world

"Click today": what a click on the tag does. "Thing": whether its thing does something when clicked (or E).
Fate codes: **TAG** keep as a clickable tag with a click mark (**TAG-E**: with the E key cap where E does it),
**SAY** said once as a passing line, **LOG** also a logbook row while it holds, **DEL** deleted.

### At sea (the sea's own layer, `src/life/lights/sea/start.ts`)

| # | data-ui | file:line | Words (English) | When | Click today | Fate |
|---|---|---|---|---|---|---|
| 1 | `sea-act` | `start.ts:915`, `:1520` | the act's word: "Salvage", "Hail Haverstock", "Give Haverstock her apples", "Fire", "Take her", "E Land the squads", "Relight … · N gold", or what is lacking | at the helm, over the ringed target | does it (E, Enter, click) | **TAG-E**. Lacking: words stay, key cap dimmed, E or a click shakes it and says the lack as a passing line |
| 2 | `sea-pier` | `start.ts:1316,1321` (`firstboat.pier-word`) | "Needs a pier" | the wreck at the beach, no pier yet | says "Lay a Dock on each of the marked squares." | **TAG**, words "Lay a pier" (new key `firstboat.pier-act`); a click puts the Dock in hand and the guide points at the marked squares (what the logbook's `pier` row tap does) |
| 3 | `sea-repair` | `start.ts:1321` | "Mend {gold}" / the short version | the wreck at her pier | mends | **TAG** |
| 4 | `sea-helm` | `start.ts:739` | (wheel icon; title "Take the helm") | the mended boat lying, oil aboard | takes the helm | **TAG**, words "Take the helm" beside the wheel |
| 5 | `sea-kit-oil/glass/grapnel` | `start.ts:742-760` | "Lamp oil · N gold", glass, grapnel | crates on her pier | buys | **TAG** |
| 6 | `sea-load-oil/blocks` | `start.ts:790-795` | the price's casks/blocks to load | casks and blocks on the pier | loads one boatload | **TAG** |
| 7 | `sea-carry` | `start.ts:798`, `:1442` (`carryWord`) | "Carry up N casks" / blocks / both | lying off a lighthouse that wants them | carries up | **TAG** |
| 8 | `sea-relight` | `start.ts:805`, `:1444` (`chain.relight`) | "Relight {name} · {gold} gold" | lying off a dead light | relights | **TAG** |
| 9 | `sea-name` | `start.ts:1175` | a find's name | at the helm, a find first seen (2 at most) | nothing (a div) | **DEL** (row 37 says it) |
| 10 | `sea-light-first` | `start.ts:1149` | "Light it first" | a click on ground under mist | nothing | **SAY** |
| 11 | `trader` | `src/life/lights/towns/start.ts:291,403` | "Trade" | the trader's cog at her berth | opens her card | **TAG** |

### Said through `show.say` (all inert today: `pointerEvents: none`)

| # | data-ui | file:line | Words (English) | When | Thing clickable? | Fate |
|---|---|---|---|---|---|---|
| 12 | `sloop-name` | `fighting/foes/sloop/sloop.show.ts:282` | "The wreckers' sloop" | first in sight, 4 s | a foe: the gun (row 1) | **SAY** once |
| 13 | `longship-name` | `fighting/foes/longship/longship.show.ts:133` | "Longship" | first in sight, 4 s | a foe | **SAY** once |
| 14 | `sea-duel-grapnels` | `fighting/duel/duel.show.ts:482` | "Grapnels! Turn away." | a fight | no | **SAY** |
| 15 | `sea-duel-crippled` | `duel.show.ts:483` | "No sail, no gun: home to mend." | crippled | no | **SAY** + **LOG** ("Mend her at her pier") while crippled |
| 16 | `sea-duel-boarded` | `duel.show.ts:484` | "They are aboard: {n} gold gone." | boarded | no | **SAY** |
| 17 | `sea-duel-strikes` | `duel.show.ts:488` | "She strikes her flag." | a foe strikes | the prize: "Take her" (row 1) | **SAY** |
| 18 | `sea-mend-no` | `duel.show.ts:322` | "Not enough blocks" | the mend pill pressed, short | no | **SAY** |
| 19 | `sea-gun-hit` / `sea-gun-short` | `sea/acts/gun.show.ts:534` | "A hit!" / "Short" | every shot of hers | no | **DEL** (the splash and splinters say it) |
| 20 | `sea-gun-no` | `gun.show.ts:357` | "Not enough gold" | the gun's tag pressed, short | no | **SAY** |
| 21 | `fleet-follow` | `fighting/fleet/fleet.show.ts:276` | "Your ships follow you and fire on their own at any enemy in reach, first at the one you fire at" | once, a foe first in reach | no | **SAY** once a save |
| 22 | `ground-gate/back/won` | `fleet.show.ts:324` | "The gate is down." / "They fall back to the boats." / "The fort is yours." | the squads' news | no | **SAY** |
| 23 | `sea-gift` | `lighthouses/price.show.ts:124` | the gift line ("… gives N blocks" etc., `giftLine`) | a relit light's gift | no | **SAY** |
| 24 | `sea-guarded` | `lighthouses/red-fort/red-fort.show.ts:80` | "The Red Sails hold it: sink their longships, then storm the gate" | in sight while held, life 1e9 | no (relight refused) | **SAY** once in sight + **LOG** while held |
| 25 | `sea-open` | `red-fort.show.ts:89` | "Their harbour is open: land your squads" | the longships sunk | the beach: "E Land the squads" (row 1) | **SAY** + **LOG** while open and not stormed |
| 26 | `sea-carried` | `lighthouses/fallen-tower/fallen-tower.show.ts:242` | "{n} of {of} blocks carried up" | each carry | the tower: Carry up (row 7) | **SAY** + **LOG** ("Carry blocks up the Fallen Tower: n of 20") |
| 27 | `sea-guarded` | `lighthouses/wreckers-rock/wreckers-rock.show.ts:478` | "Their ship guards it" | in sight while guarded | no | **SAY** once + **LOG** |
| 28 | `sea-guarded` | `lighthouses/sealed-light/sealed-light.show.ts:311` | "Capped in stone: only a power from above breaks it. The Big One · {gold} gold" | in sight while sealed | no (the Big One is the bar's) | **SAY** once + **LOG** |
| 29 | `nation-noticed` | `nations/red-sails/red-sails.show.ts:41` | "The Red Sails have seen your light" | once | no | **SAY** once |
| 30 | `town-name` | `towns/hail.ts:382` | the town's name | first hail | the town (hail again, give) | **SAY** (with row 31's first line: "Haverstock: …") |
| 31 | (her lines' `ui`) | `towns/hail.ts:423` (`sayOverPier` queue) | her hail lines, her want, her thanks | after a hail or a give | the town | **SAY** each; her want is already a logbook row (`townStops`) |
| 32 | `town-joined` | `towns/join.ts:87` | "{town} is yours" | a town joins | no | **SAY** |
| 33 | `sea-driftwood` | `sea/met/driftwood/driftwood.show.ts:57` | "Driftwood: N blocks" | picked up | no | **SAY** |

### Price tags (`PriceTag`, clickable buttons)

| # | data-ui | file:line | Words | When | Click today | Fate |
|---|---|---|---|---|---|---|
| 34 | `sea-gun` | `gun.show.ts:372-373` | "Gun · {n} gold" | on her pier's seaward side | buys | **TAG** |
| 35 | `sea-mend` | `duel.show.ts:330,501` | "Mend her · {n} blocks" | crippled at her pier | mends | **TAG** |

### In the town (`src/ui/lights/**`, `src/life/lights/home/**`)

| # | data-ui | file:line | Words (English) | When | Click today | Fate |
|---|---|---|---|---|---|---|
| 36 | `storyteller-tag` | `home/visits/storyteller/storyteller.show.ts:212,350-357` | "A storyteller comes along the shore" / "The storyteller has a tale to tell" / "He tells of a building not yet found: the {name}" | coming / sitting / 8 s after | nothing (tag inert); **he** is a tap target (`:287`) | coming: **SAY**; sitting: **TAG** "Hear his tale" (new key `storyteller.hear`); told: **SAY** + **LOG** ("Find the {name}: the storyteller told of it") until found |
| 37 | `find-name` | `src/ui/lights/finds.ts:250` | "Found!" + the find's name | a find first seen, 3 s, town or helm | nothing | **SAY** ("Found: {name}", with the bell); the find's own bubble (38) and map pin stay |
| 38 | `find-bubble` | `finds.ts:299` | (salvage / mend picture) | a wreck or ruin with the boat by | salvages / mends | **TAG** (picture + click mark) |
| 39 | `tide-tag` | `home/visits/tide/tide.show.ts:312,420` | "A barrel washed in", "A crate of nails…", "A sea chest…", "A cask…", "The figurehead…", "The stern lantern washed in" | a piece on the wet sand | nothing (tag inert); **the piece** is a tap target (`:328`) | **TAG**, words say the act: "Bring in the barrel" etc. (six new keys `tide.take-<piece>`) |
| 40 | `fire-pill` | `src/ui/lights/fire.ts:62,77,81` | "{gold}" with a coin / "Throw a block on" | after a tap on the fire | feeds the fire | **TAG** |
| 41 | `discovery` | `src/ui/lights/names.ts:98` | the new building's name, pencilled on the ground | a discovery | nothing | **DEL** (42 names it and is clickable) |
| 42 | `unlocks` | `src/ui/unlock.ts:161` (Free's file), made by the Empire at `src/ui/lights/index.ts:355-358` | "New building unlocked!", its name, its pay | a building first built | opens the almanac at it | **TAG** (click mark added by the Empire's CSS only: `ui/unlock.ts` is Free build's) |
| 43 | `flag-name` | `src/ui/lights/guide/town-name.ts:65` | the town's name, written over the banner | at the Flag's cheer | nothing | **SAY** ("{town} is founded", new key) and **DEL** the plate. Derek signed off on this plate (Home 06b8): see "Not settled" |
| 44 | `pencil` | `src/ui/lights/pencil.ts:41` | a pencilled plot's building name + what it pays | a plot pencilled (almanac, logbook, storyteller) | nothing (`pointer-events: none`, the ground under it is built on) | **TAG**, words "Build the {name} here" + pay; a click puts the plot's first piece in hand (`tray.select`) |
| 45 | `wish` | `src/ui/lights/wanted.ts:94` | (a good's picture; title "A wish: tap to see what would answer it") | a home's want | opens the almanac / the guide's answer | **TAG** (picture + click mark) |
| 46 | `lc-job-hand` | `src/ui/lights/spar-hand.ts:79` | (a hand / a log picture) | spars at night, trees to fell | sends a person | **TAG** (picture + click mark) |
| 47 | `mend-pill` | `src/ui/lights/mend.ts:44` | "3 blocks" / "90 gold" | Mend in hand, over a damaged building | (it follows the pointer; the click on the building mends) | unchanged: it is the cursor's own readout |

### On the map (the world seen from above)

| # | data-ui | file:line | Words | Click today | Fate |
|---|---|---|---|---|---|
| 48 | find pins | `finds.ts:402` | (a pin; aria the name) | opens its card | **TAG** (already a button: hover lift and hand only) |
| 49 | `chain-mark` | `finds.ts:427` | a lighthouse's name and its gold, or crossed swords | nothing (a div) | **TAG**: a click opens its card as a pin does (`openCard(m.id)`) |
| 50 | map labels | `src/render/mapmarks.ts:428,448` | the map renderer's labels and counts | (map marks) | not settled: see below |

**Count.** 47 world tags in the game's view (rows 1-47), plus 3 kinds on the map (48-50).
**30 of the 47 do nothing when clicked today**: rows 9, 10, 12-33, 36, 37, 39, 41, 43, 44. Three of those
sit over a thing that does act when clicked (36 the storyteller, 39 the tide's piece, 44 the plot's
ground), which is the worst case: the words are on the right thing and still dead. 17 are clickable today
(1-8, 11, 34, 35, 38, 40, 42, 45-47), none with a sign of how. Under the rule: **19 stay clickable tags** (5 change
their words: 2, 4, 36, 39, 44), **24 become passing lines** (7 of them also a logbook row: 15, 24-28, and 36's
"told"), **3 are deleted** (9, 19, 41; 43's plate goes too, its words become a passing line), 1 is unchanged (47).

Out of scope, read and left: the helm's keys line and the turn-back note (HUD lines, not anchored), the guide's
note and arrow (HUD; the arrow points at a clickable thing), the away tag (in the count), the market's picture
bubbles (`src/life/town/talk.system.ts`, Free build's; pictures, no words), the opening film's captions.

## C. What can be acted on today with no sign on hover

Every one of these takes a click (or E at the helm) and shows nothing when the pointer is over it: no outline,
no hand, no lift. (The DOM tags have `cursor: pointer` from `.lc-sea-bubble`, and nothing else.)

| Thing | Registered in | What a click does |
|---|---|---|
| A ripe grower's bubble, its ground | `life/lights/ripe.system.ts:490`, `shore/ground.system.ts:60` | gathers |
| The fire | `life/lights/landfall.system.ts:1204` | its pill (row 40) |
| The fire square (the guide's) | `ui/lights/guide/index.ts:1116` | the guide's step |
| A wreck, a ruin, a bottle, a dead light (town view) | `life/lights/finds/finds.system.ts:1114` | its card |
| Her boat lying at her pier | `sea/start.ts:732-746` (`herTap`) | takes the helm, or the oil crate hops |
| The pier's casks and blocks | `sea/start.ts:779-788` (`pierTap`) | loads |
| Ground under mist | `sea/start.ts:1140` (`mistTap`) | "Light it first" (row 10) |
| Her ships, her shipyards | `life/lights/ships/start.ts:249` | a ship's card, the yard's card |
| The trader's cog, a met survivor town | `ui/lights/index.ts:251`, `index.ts:640-646` (`towns.tapAt`) | her card, its card |
| A Cannon during a raid | `life/lights/raid/defence.system.ts:58` (`battery.tapTargets`, `src/life/cannon/guns.ts:228`) | mans the gun |
| The storyteller | `storyteller.show.ts:287` | he tells |
| The tide's piece | `tide.show.ts:365` | brings it in |
| At the helm: every act's target (finds, foes, lights, piers, towns, the prize) | `sea/acts/*.act.ts` `targets()`, drawn and clicked in `start.ts` (`offers`, `ringBox`, `helmClick` `:570-616`) | does the act or moves the ring |

## D. Hover and pick today

- **Pick in the town view.** `ui/interface.ts` sends every click with no tool to `lightsUi.tap(stage, ray)`
  (`ui/lights/index.ts:634`): first `townTap` → `tapAt` (`life/lights/taps.ts:57`): every registered
  `TapTarget.hit(o, d)` (ray against a sphere, mostly `hitSphere`) and the nearest wins; a click within `NEAR_PX`
  20 px of a target with `near` counts too (`takerAt`, `taps.ts:76`). Then the met towns by the ground point.
  `tapsDrawn` (`taps.ts:70`) already answers "would a click here be taken" without doing it.
- **Hover in the town view.** `interface.ts:1594` `hover(x, y)` sets `hoverAt` (the held piece's preview) and
  calls `lightsUi.hover(x, y)` (`ui/lights/index.ts:540`), which only records `hovering` for the reach lines.
  The canvas cursor is set only for Free build's hand tool (`'grab'`, `interface.ts:1600`). Nothing asks the
  tap targets on hover.
- **The renderer.** No hover outline exists. The nearest machinery is the ghost preview: `setGhost`
  (`src/render/index.ts:1517`) builds structures' meshes into the dynamic pool on a ghost slot, draws
  `ghostScene` into its own target (`ghostTarget()`, `:690`, made lazily, "phones never pay for it") and
  `ghostComposite` (`:673`) pencils its outline over the page. Instances (`LifeStage.spawnMesh`, `life/api.ts:113`)
  have no outline hook. The Free digest (`tools/digest.main.ts`) hashes plans and meshes, not the renderer's
  passes, so a pass that never runs in Free build leaves it unchanged.
- **At the helm.** Fighting 10d: the pointer is locked, the view follows the mouse, the cursor's circle sits at the
  view's middle (`aimPoint()` in `start.ts`). A click: with the mouse locked, the point is moved off-screen and the
  thing under the middle answers (`start.ts:574-616`: first the ringed word's box, then each offer's `ringBox`
  round the circle, then `townTap` along the aim ray, then the gun fires at the water). A freed mouse (Esc) clicks
  where it is. E or Enter does the ringed offer (`empire/jobs/input.ts:128`). Nothing marks what is under the
  circle except the ring, which is on the nearest offer, not on what the circle is on.
- **E elsewhere.** E is a job key only (`JOB_KEYS`, `input.ts:22`). In the town view there is no E: every town
  tag gets the click mark, never the key cap.

## Not settled (for the director)

1. **The Flag's name plate (row 43).** Derek saw and liked the cheer with the name (Home 06b8). The rule makes it a
   passing line; I wrote it so in 13c. If the director wants the ceremony kept, the plate stays as a moment, not a
   tag, and 13c's line 4 drops.
2. **Where the passing line stands.** The brief says "the existing said-line, bottom of the view". At a job the
   bottom line exists (`frame.hint`). In the town view the bottom is the tray and the guide's note sits just above
   it, and the existing passing message is the toast at the top. 13 puts it at the bottom at a job and in the toast
   in the town view, through one function, so it can be moved later in one place.
3. **The map (rows 48-50).** Is the map "the world"? I made the chain marks clickable (cheap, useful) and left the
   map renderer's own labels alone.
4. **Picture tags (38, 45, 46).** A click mark on every wish, hand and bubble may clutter a busy town at night.
   The rule says every tag shows how; 13 makes the mark small (10 px, ink at 60%). Derek should see `ready=wish`.
5. **The Free build's unlock note (42)** is Free's file. The click mark is added from the Empire's CSS on the
   Empire's layer only; if that cannot be done without touching `ui/unlock.ts`, the note is left as it is.
