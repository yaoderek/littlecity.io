# 07 two kinds of town, and her crew ashore            (cards; by eye)
Model: Opus   Branch: studio/neighbours/07-two-kinds-of-town-and-her-crew   From: lights/main with Neighbours 03 and 04, and Home 08, merged
Starts: after 03, 04 and Home 08 (the visits slot). May run beside 08. Browser: yes. About 120 turns: stop
at 140 whatever is left, with the Result written.

## What the player gets
The three towns stop being one town three times: a hill town of sheep and herbs that wants fish, and a
farming town of grain and orchards that wants flour, each with her own words and her own pier. And when a
town calls you friend, her trader's crew rows ashore at dusk and sits at your fire for the night.

## Done when
- **Two kinds of town** in 02's slot, `src/life/lights/towns/kinds/<name>/`, each one folder of new files,
  no list edited: `hill/` (the town maker's hill, castle and marble characters; makes wool and herbs; wants
  fish, then loaves; her hail lines; her pier: few boats, sheep on the slope above) and `farm/` (farming,
  gardens and market; makes grain and apples; wants flour, then fish; a busy pier of carts). `harbour/`
  keeps harbour and river. On seed 7 the three towns are not all one kind.
- **A visitor from a neighbour**, an entry in Home's slot `src/life/lights/home/visits/crew-ashore/` by its
  README: called when a town first turns friendly (a fact, once per town); at dusk her crew rows in from her
  cog, seen for eight seconds or more; they sit at your fire and sing; tap them: they leave her town's
  pennant hung by the fire (it stays) and a crate of her make; they row back at dawn.
- **Prepared scenes** `ready=hilltown` and `ready=farmtown` (at the helm off each, unmet) and
  `ready=crew-ashore` (Haverstock just friendly, an hour before dusk). Pictures in
  `.context/neighbours-07/`: `hill.png`, `farm.png` (each from her pier, her words said), `crew.png` (the
  crew at your fire), `pennant.png`.
- Tests per entry, as the slots' templates have them; nine languages for every line.

## Yours to touch
`src/life/lights/towns/kinds/{hill,farm}/**`, `src/life/lights/home/visits/crew-ashore/**`.

## Read
`docs/studio/areas/neighbours.md` (top), `src/life/lights/towns/kinds/README.md`, `src/life/lights/home/visits/README.md`.

## Not in this order
Any change to a slot's own files; a slot that will not take an entry is named under Asks.

## Result (the builder fills this in, then stops)
