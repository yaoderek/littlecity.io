# Slice 03d Warm the dusty band where the helm's water meets the cloud      (core, small)
Branch: `studio/slice/03d-cloud-edge`   From: lights/main (701d512f, Slice 03c merged)   Port 5384.

## Why
At the helm in open sea (`?empire=new&ready=open-sea&seed=7`) a soft dark brown/mauve band arced where the lit
blue water meets the cream bank, and turning the view showed a broad muddy brown wedge. The cloud is Sky's: warm,
light cream and peach, never brown or dirty. Only the dark band goes; the billows stay.

## Result

Done. Commit `5b35983d` (shader), this note after it.

**What was dark.** It was not the bank's underside (`mistTone`'s `under`, which 03c named), and it was not the far
settling. I made false-colour pictures to find it. It was the veil over *explored* dark water past lit water: `wt` in
`mistTone` (`src/render/mist.ts`, Sea 03b, "the dark water itself"), umber `(0.58, 0.38, 0.29)` going to plum.
The open-sea scene explores her way out from home and a ring round her. Seen from her lit water, that ring was the
muddy arc, and her track out was the wedge. A second, smaller part was the veil there (`mistCover`). It stood at
about 0.83, so a sixth of the blue showed through and dimmed even a cream veil into a dusty beige rim.

**What I changed** (Empire-only: everything is in the `LIGHT_MIST` mist code, and only an eye view sets the switch).
- `gSeaFair` is a new global in `MIST_GLSL`. It defaults to 0. `composite.ts` sets it only under `PERSP`, from where
  the eye stands, as `seaOn() * (1 - smoothstep(-1, 3, seaEdge(uEye.xz)))`. It goes by where the eye is, not where
  it looks: from out in the dark, the veil round her must not open and close as the view turns. The top-down view,
  the map and the Free build all keep 0, so their pixels are unchanged.
- `mistTone`: with `gSeaFair`, the explored dark water takes the cloud's own tone `c`, a shade warmer. By the lit
  edge it is `c * (1, 0.945, 0.86)`, going to `c * (1, 0.96, 0.9)`. It is never darker than the cloud.
- `mistCover`: with `gSeaFair`, that veil closes whole (by `seaShut`, except in her lamp's pool), so no blue
  greys it.
- Out in the dark, at the helm, the 03b dusk water (umber and plum) is unchanged.

**Pictures** in `.context/slice-03d/`. I opened each one. The after pictures are from the built game (`vite build`
plus `vite preview` on 5384). The before pictures are from the dev server on 5384 running the trunk's shader, which
is the same code.
- `before-open-sea-0.png` / `after-open-sea-0.png` look along the band. Before: a dark mauve-brown arc, about
  (190,160,143) against cream (255,252,238). After: the blue goes through a pale peach rim, about (250,230,200),
  into the cream bank. There is no dark band.
- `before-open-sea-2.png` / `after-open-sea-2.png` are turned 90° by the mouse, looking across the band. Before: a
  broad plum-brown wedge, about (156,118,104), running out to home. After: warm cream and apricot cloud with its
  billows. Home's coast still shows through. `after-open-sea-1.png` is the 45° view between them.
- `before-colossus-0.png` / `after-colossus-0.png`: the same. There is no explored dark water in view there.
- `before-dark-0.png` / `after-dark-0.png` (`ready=dark`, the helm at the edge of home's lit water): before, the
  same muddy plum patch lay ahead. After, it is cream cloud, and the islets and the wreck show through it as before.
- `shoot.mjs` is the script that took them (it turns the view by moving the mouse).

**Tests**: `packed.test.ts`, `warmlight.test.ts`, `mist.test.ts` and `mist.patch.test.ts` pass (32 tests).
`tsc --noEmit` is clean, and eslint is clean on `mist.ts` and `composite.ts`. The Free digest is still
`78d81893f0ac28b8e2fbbaa8dc179c134e945fb1`. I did not run `perf:edit`: it does not touch shaders. The shader adds
one `seaEdge` per pixel (a loop over the sea lights) and a few mixes.

**Traps / for the director**
1. This is a look change to 03b. From lit water, explored dark sea now reads as cloud, not as dark water, so the
   `dark` scene no longer shows a brown patch ahead as a warning. Once her eye is past the lit edge (over about 4
   columns), the 03b umber and plum come back as before. If that view also reads as dirty, the same `fair` tone can
   be blended in there with a lighter dusk.
2. The top-down builder view and the world map still draw explored dark sea umber (`gSeaFair` is 0 there). That
   was not in this order.

**Asks**: none.
