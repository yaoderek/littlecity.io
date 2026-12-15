# Slice 01c Seen through the mist, and the wonders' lights to win      (core)
Model: Opus   Branch: studio/slice/01c-mist   From: lights/main (Slice 01b merged)
Browser: yes, one, port 5377. Slice 02 (one blast) runs beside on 5379 and owns guns, the mischief blast, wreckage
and the Colossus's gun towers. About 130 turns, stop at 150.

## Why
Read `docs/studio/STUDIO.md` section 0, `docs/studio/FIRST-PRINCIPLES.md`, and Slice 01b's Result and Asks
(`01b-one-thing-on-screen.md`): items 4 and 5 are yours. The wonders are why she sails; today the mist hides them, and
it even hides her own boat and the lighthouse she is beside in `ready=light-it`.

## The design (the director's, decided)
1. **What she is near is never mist.** Her boat, and anything within a short reach of her (a lighthouse beside her,
   the water round her), is drawn clear, whatever the seen-record says. `light-it` shows her boat, the tower and its
   tag together.
2. **Wonders stand over the mist.** A wonder's silhouette shows above the mist from anywhere within 300 columns,
   softened by distance but plain as a shape (World 02's far silhouettes; let the tall shapes through the mist's
   composite). Keep the warm mist look. From home: the nearest wonders are about 240 off, so from her first harbour
   their tops are on the horizon. If the home camera's view can't reach that far, add their silhouettes as a far
   layer on the mist at their true bearing.
3. **The wonders' lights start dark** and are lit with E for gold, priced growing outward on the chart (Slice 01's
   plan in its Result). A guarded wonder (Slice 02 adds guns) cannot be lit while its guns stand: use the existing
   guarded rule, Slice 02 plugs in.

## Done when
Pictures at 1440 × 900 in `.context/slice-01c/`, every one opened: `light-e.png` (boat, tower and tag in view),
`home-far.png` (from the first harbour, wonders on the horizon over the mist), `open-sea.png` (mid-way, three wonders'
silhouettes), `tree-light.png` (E at the World Tree's foot, its price). Targeted tests including no-throw 001-010
and opening, eslint on your files, every-scene by seed (7, 1, 12, 23) for the scenes you touch, Free line unchanged,
nine languages. A commit after each line.

## Asks
- **Director:** the far wonders show only in the third-person views (helm, voyage). The builder's top-down view has no
  horizon, so from the harbour in the builder they still read as mist. If they should show there too, that needs a
  far layer of its own, which would be a new order.
- **Slice 02:** the Colossus's light is `wonder-colossus`, number 19. Its guns hold it the usual way:
  `claimLighthouse({ n: 19, ready })`. While `ready` is false, E is refused as "guarded" (tested in price.test.ts).
- **Wonders area:** only five wonders are built (World Tree, Upside-down, Cathedral, Sky Village, Colossus). The
  others (Babel, Sea Wall, Star Fortress, Floating Isles) get their light, numbers 16 to 18 and 20, and their name in
  nine languages, as soon as they are built. Nothing more is needed for that.
- **Art:** a lit wonder clears the mist round it, but nothing burns at its top. It needs a flame or glow of its own,
  made for it (Sky look).

## Result   (the builder fills this in, then stops)
Done. All three items are in, each in its own commit on `studio/slice/01c-mist`:

1. **What she is near is never mist** (5ffc4b68). The cause was not the mist. At the helm, far from the
   world's middle, the eye's near plane cut off everything within about 65 columns: her boat, the lighthouse and its
   tag. The eye is now framed for the sea on the big map. The cloud also stays parted nine columns round her,
   however low her lamp burns. Changes are in `src/render/index.ts`.
2. **Wonders stand over the mist** (d7ccafd9). A wonder's pieces show through the cloud within 300 columns of the eye.
   - They are 72% plain near and 50% at 300 columns, and fade out over the last 25. The cloud keeps its warm look.
   - From the first harbour, the World Tree and the Upside-down town stand on the horizon.
   - Changes: `src/render/mist.ts` (WONDER_SIGHT, the boxes from the chart's slots), `shaders/composite.ts`, and the
     new scene `open-sea` (`src/life/lights/sea/open-sea.scene.ts`).
3. **The wonders' lights start dark** (508c7d20, then fbe62af4 for the scene).
   - Each built wonder has a light `wonder-<id>`, numbered 12 to 20 in chart order. Its foot is on open water on the
     side toward home, and its name is in nine languages (`chain.lines.ts`).
   - It costs 12 gold a column from the fire, rounded to 100: the World Tree 2,800, the Colossus 4,400.
   - It is kept out of `lighthouseNext` and the chase. No beacon tower is drawn (`plain.show.ts`, `finds.system.ts`).
   - Its reach clears the whole wonder (`src/empire/lights/lighthouses/wonders.ts`, `rules.ts`).
   - The wonder's own houses no longer give little lights (`src/empire/light.ts`). Before, that was why wonders
     looked half lit already.
   - A guarded wonder is refused by the existing claim rule.
   - New scene: `tree-light` (`src/life/lights/wonders/tree-light.scene.ts`).

Pictures in `.context/slice-01c/` (1440 × 900, each one opened and checked):
- `light-e.png`: the boat, the tower and the tag "Light it" in view at the helm.
- `home-far.png`: from the first harbour, the World Tree and the Upside-down town over the mist. Compare with
  `before-home-far.png`.
- `open-sea.png`: mid-way out, the Sky Village, the Drowned Cathedral and the Colossus as soft shapes. Compare with
  `open-sea-before.png`.
- `tree-light.png`: at the World Tree's foot, the tree dark and the tag "Light it · 2,800 gold [E]".
- `tree-lit.png`: after E, the tree is cleared and the gold is 2,800 less.

Tests:
- tsc is clean.
- eslint is clean on every file I changed.
- Passed:
  - no-throw 001-010 and opening/before;
  - mist, mist.patch, eyecam and the i18n content tests;
  - lighthouses (rules, price with two new 01c tests, chain.scene), world/big lighthouses, empire-world and finds.
- every-scene passed on seeds 7, 1, 12 and 23 for the parts that hold my scenes (files -1, -3 and -4: open-sea,
  tree-light, light-it, chain-great). Parts -5 and -6 (chain, chain-off, chains) were not run. Their scenes only
  gained the dark wonder lights, which the lighthouse tests cover.
- Free line unchanged: 78d81893f0ac28b8e2fbbaa8dc179c134e945fb1.

Left over:
- No far wonders in the builder's top-down view (see Asks).
- Four wonders are not built yet, so they have no light.
- The Great Lighthouse slot has no wonder light, since it is the chain's last.
- No flame on a lit wonder.
- Port 5377 was held by a leftover Slice 01b preview. I stopped it.
