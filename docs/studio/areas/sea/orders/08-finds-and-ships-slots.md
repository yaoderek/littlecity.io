# 08 the slots "a kind of find" and "a kind of ship", two proofs each            (core)
Model: Fable   Branch: studio/sea/08-finds-and-ships-slots   From: lights/main once 04, 06, platform 04 merged
Starts: after 04, 06 and platform 04. May run beside 07. Browser: yes.

## What the player gets
A bell buoy to light as a stepping stone into the dark, and a sunken hull to dive on. A ketch that goes
twice as far as the first boat, and a lightship that anchors and becomes a light. After this order a new
find or a new boat is one small folder that a single builder adds.

## Done when
Build in this sequence: the find slot, the bell buoy, the ship slot, the ketch, the lightship, the dive.
Anything not begun by turn 120 is written in the Result as a card order, ready to hand to a fresh builder.
- **The find slot.** One entry is one folder `src/life/lights/finds/kinds/<name>/`, found by file name:
  `<name>.find.ts` (the entry: where the world may put it, how many, how it shows at the edge of sight,
  its map mark, what stays after), `<name>.rules.ts` (pure: its price, the kit it needs, what it pays),
  `<name>.act.ts` (its act, through 04's registry), `<name>.draw.ts`, `<name>.lines.ts`, `<name>.test.ts`,
  `<name>.scene.ts` (`ready=find-<name>`). The five kinds that exist stay in their files and are listed
  through the same registry, so the world, the map and the helm treat old and new alike. A new kind's
  places come from the world's seed and are added on load: an old save gains them, and nothing it had moves.
- **The bell buoy** (`ready=find-bell`). A red iron buoy with a bell and a dead lantern, leaning in the
  swell: one for each dead lighthouse, in dark water 20 to 40 columns beyond lit water on the way to it.
  Act: "Light the buoy · 30 gold". A crewman leans out and lights it: it is a sea light for good (lit water
  12 columns round it), and the lighthouse it guards pencils in on the horizon and the map. Its map mark is
  a small bell. Pictures: `08-buoy-dark.png`, `08-buoy-lit.png` (the ring of lit water round it).
- **The dive** (`ready=find-dive`). A sunken hull in clear shallows by a reef: a dark shape under the
  water, a mast top above it. Three in the near sea. Act, with the grapnel aboard: "Send the diver". The
  dinghy is put out, a diver goes down a line, bubbles rise, and up comes a different thing each of three
  times: a chest (120 gold), a crate (15 blocks), the ship's lantern (10 columns more lamp for the boat
  that raised it, seen at her masthead). Each dive is seen through, about eight seconds, no bar. After the
  third the hull is marked dived. Pictures: `08-dive-down.png`, `08-dive-chest.png`.
- **The ship slot.** One entry is one folder `src/life/lights/ships/kinds/<name>/`: `<name>.ship.ts` (price,
  slip length, berth length, speed, turn, lamp, whether she rides a heavy sea, hold, `guns` as a number
  that Fighting fills, an act of her own if any), `<name>.draw.ts` (her hull at the three build stages and
  afloat, sails furled, half and full), `<name>.lines.ts`, `<name>.test.ts`, `<name>.scene.ts`
  (`ready=ship-<name>`). The skiff, cog and galleon are listed through the same registry; the yard's card
  shows whatever the registry holds, cheapest first.
- **The ketch** (`ready=ship-ketch`: one planked on the slip, one afloat at the quay, the wheel bubble on
  her). Two masts, a cream hull, red-brown sails. 380 gold, the short slip, 2.8 columns a second, lamp 80,
  rides a heavy sea. Pictures: `08-ketch-slip.png`, `08-ketch-helm.png`.
- **The lightship** (`ready=ship-lightship`: anchored and lit in dark water, the first boat lying inside
  her ring). A stout red hull with a lantern tower amidships. 500 gold, the short slip, 1.6 columns a
  second, lamp 60. Her own act, lying still at the helm: "Drop anchor and light her": she is a sea light
  (lit water 24 columns round her) where she lies, kept in the save; taken again, "Weigh anchor" puts it
  out. From far off she shows as a lit lighthouse does. Pictures: `08-lightship-lit.png`, `08-bridge.png`
  (from the map: her ring joining home's lit water to water it did not reach).
- A `README.md` (at most 40 lines, ten of them "how to add one") and a `_template/` in each of the two
  folders. Tests: each entry's own; each registry finds every folder; an old save loads and gains the new
  finds. Lines in nine languages; new names in the glossary. Free build's digest unchanged. Pictures in
  `.context/sea-08/`.

## Yours to touch
`src/life/lights/finds/kinds/**` and `src/life/lights/ships/kinds/**` (all new); the two registries' hooks
in `src/life/lights/finds/` and `src/life/lights/ships/`; where the world lists its finds
(`src/world/big/finds.ts`: additions only). Nothing else.

## Read
`docs/studio/areas/sea.md` (top). `docs/studio/HOW-TO-WORK.md` (the slot rules). Order 06's Result.

## Not in this order
Moving the five old finds or the three old ships into folders of their own. A gunboat or any ship whose
point is its guns (after Fighting's gun). Better kit. Sound.

## Result   (the builder fills this in, then stops)
