# 08b slots: ships' weapons and powers, seen            (core)
Model: Fable   Branch: studio/fighting/08b-guns-and-powers-seen   From: lights/main with 05b and 08a merged
Starts: when 05b and 08a have merged. Browser: yes (one of the studio's two).

## What the player gets
The bow chaser is a long thin gun on her bow, the swivel a small one on her rail, and each is seen to fire.
Fog rolls in warm and soft over the water and hides a ship; a wave lifts along the line she drew and carries
longships back out. The powers sit in Tools beside Lightning with their prices.

## Done when
- A `<name>.show.ts` beside `bow-chaser`, `swivel`, `fog` and `wave`, drawing from its rules only. The
  guns use 02b's smoke, ball and fall of shot. The fog is the game's warm cloud, never grey, soft-edged,
  and thins away in its last 5 s. The wave is one long swell with a white crest that travels its line in 4 s.
- **At the pier**: "Bow chaser · 150 gold" and "Swivel gun · 120 gold" beside "Gun · 250 gold", the shared
  pill, none over a ship or another pill at 1440 × 900; a fitted gun is seen on her deck.
- **In Tools**: Fog and Wave beside Lightning, Bomb and the Big One, read from the slot (the tray names no
  power), each with its price, as Bomb shows its today. Fog is marked with a circle on water before she
  lets go, Wave by a dragged line; over land the mark says it cannot go there by turning pale.
- **Pictures** (1440 × 900, 1x) in `.context/08b/`: `gun-chase`: the ring on the sloop ahead, the bow gun
  firing; `gun-swivel`: grapnels in the air, the swivel's shot, the lines falling; `power-fog`: the bank on
  the water with the longship inside it; `power-wave`: the line being dragged, then the swell carrying the
  longship; the pier with three pills; Tools with five powers; `power-stone`: the stone before and after.
  Look at each before you list it.
- Targeted tests pass (`src/life/lights/fighting`, `src/ui` tests that name the tray), typecheck and eslint
  clean on your files, the Free build line unchanged (its tray shows no new power).

## Yours to touch
New: the four `.show.ts` files. The Tools tray's Little Empire part (`src/ui/mischief.ts` and what feeds
it), only so it reads the slot. 02b's pier pills.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/fighting.md` above the rule. Orders 02b's, 05b's and
08a's Results.

## Not in this order
New entries. The Sealed Light. Any change to a power in Free build.

## Result   (the builder fills this in, then stops)
