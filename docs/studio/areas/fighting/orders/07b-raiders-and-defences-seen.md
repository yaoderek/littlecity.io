# 07b slots: raiders and defences, seen            (core)
Model: Fable   Branch: studio/fighting/07b-raiders-and-defences-seen   From: lights/main with 04b and 07a merged
Starts: when 04b and 07a have merged. Browser: yes (one of the studio's two).

## What the player gets
She can tell at a glance what is coming and what of hers is helping: red sails and a horn; a low grey skiff
and two men running for the gold; a lamp lit on her Tower as the bell rings early; her people passing
buckets from the Fountain to a smoking roof.

## Done when
- A `<name>.show.ts` beside each of 07a's four new entries, drawing from its rules only:
  - `red-sails`: plain red sails (the raiders' are striped), a shield wall along the rail, a war horn in
    place of the bell, and the line on paper. A second look is not needed to tell it from a raid.
  - `gold-thieves`: a small grey skiff, two men, no torches, one carrying a sack on the way back; caught,
    the sack is dropped and a soldier carries it home.
  - `watch`: at the bell a lamp is lit on the Tower's top and a watchman points to the shore.
  - `buckets`: six of her people in a line from the Fountain to the building, buckets passing, the smoke
    thinning; the building stands, a little scorched, not a ruin.
- The reach of `watch` (12) and `buckets` (8) is drawn by 04b's ring when she places a Tower or a Fountain
  in Little Empire.
- **Pictures** (1440 × 900, 1x) in `.context/07b/`, one or two from each of `raid-red`, `raid-thieves`,
  `raid-watch`, `raid-buckets`, each showing the thing its entry says, and each scene's end line. Run each
  scene to its end twice and give what was burnt or taken. Look at each picture before you list it.
- Targeted tests pass (`src/life/lights/fighting`), typecheck and eslint clean, the Free build line unchanged.

## Yours to touch
New: the four `.show.ts` files. The rules of an entry only to give its drawing what it lacks.

## Read
`docs/studio/HOW-TO-WORK.md`. `docs/studio/areas/fighting.md` above the rule. Orders 04b's and 07a's Results.

## Not in this order
New entries. Changing 03b's or 04b's drawing of the raid.

## Result   (the builder fills this in, then stops)
