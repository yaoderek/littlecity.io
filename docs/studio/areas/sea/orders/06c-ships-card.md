# 06c a ship's card: take her helm, send her to a harbour                          (core)
Model: Opus   Branch: studio/sea/06c-ships-card   From: lights/main once 06b and 04 have merged
Starts: after 06b and 04 (04 owns the helm's acts and landfall). Browser: yes.

## What the player gets
Click any of her ships and a small card opens beside the ship and follows her: her name and kind, **Take
the helm**, and **Send her to…**, which opens the map with the harbours ringed; a click sends her there by
the seaway to berth herself. This is the first half of Derek's "very simple fleet command".

## Done when
Seen in the built game, pictures in `.context/sea-06c/`.
- **The card** opens beside the ship (not in a screen corner), the size and style of the yard's card, and
  follows her as she moves; Esc or a click elsewhere closes it. `06c-ship-card.png`.
- **Take the helm**: `takeHelm(shipId)` from Sea 02 for any ship afloat (refused on the slip, the button
  pencilled). The chase view sits back by her length; her speed and lamp are her kind's. `06c-cog-helm.png`.
- **Send her to…**: the map opens with the harbours ringed (her piers and quays, friendly towns' piers); a
  click sends her by the seaway; she berths herself by 06b's rule. "Trade with <town>" stays as it is.
  `06c-send.png` (the map ringed), `06c-arrived.png`.
- Scene `ready=fleet` (one file): the harbour of 06b with a cog selected and her card open.
- Lines in nine languages beside the code; "helm" and "harbour" in the glossary if not there. Targeted
  tests, typecheck, eslint. Free build's digest unchanged.

## Yours to touch
`src/ui/lights/ship-card.ts` and its css (new), `src/life/lights/ships/**`, the map's harbour rings in the
map's own folder (one function, named in the Result), `src/empire/voyage/**` only for the chase view's
set-back, a new scene file.

## Not in this order
Picking several ships, "all fire on that" (Fighting's fleet command, after the ship's gun).

## Result   (the builder fills this in, then stops)
