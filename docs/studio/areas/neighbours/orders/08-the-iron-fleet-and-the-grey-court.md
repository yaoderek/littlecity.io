# 08 the Iron Fleet and the Grey Court, and the Gate's tribute            (cards; by eye)
Model: Opus   Branch: studio/neighbours/08-the-iron-fleet-and-the-grey-court   From: lights/main with Neighbours 06 and Home 08 merged
Starts: after 06 and Home 08. May run beside 07. Browser: yes. About 140 turns: stop at 160 whatever is
left, with the Result written.

## What the player gets
Two more nations, each with a home seen before it is fought: the Iron Fleet's stone harbour fort with shore
guns, and the Grey Court's walled islands before the capital. The Court sends an envoy in a grey ship to
your pier: pay her tribute three days running and the Gate opens to be relit; send her off and it is war.

## Done when
- **Two nation entries** in 06's slot, each one folder of new files, no list edited:
  - `src/life/lights/nations/iron-fleet/`: a stone harbour fort with shore guns (from the parts the slot
    names), sends warships that bombard then land soldiers (Fighting's kinds by name), notices you when your
    light reaches past the Red Sails' fallen fort, falls by war (lighthouses 7 and 8, Fighting's). Her line,
    colours, map marks.
  - `src/life/lights/nations/grey-court/`: walled islands nearest the capital, sends both and fire ships,
    notices you when the Iron Fleet's flagship comes home, and is paid by tribute: 600 gold a day for
    three days. Her line, colours, map marks.
- **Her envoy**, an entry in Home's `src/life/lights/home/visits/court-envoy/`: called when the Court
  notices you; a grey ship comes in to your trader berth, seen for eight seconds or more; the envoy stands
  on the pier with her terms on a paper tag; tap: pay the day's 600; she waits until dawn; she leaves the
  Court's seal on your pier post (one per day paid, they stay). Unpaid at dawn, she sails and the Court
  is at war. She comes back each day until three are paid.
- **The Gate**, a lighthouse folder `src/life/lights/lighthouses/gate/` by that slot's README: claims number
  10 (5,000 from `CHAIN`); it can be relit only after three days' tribute (by tribute), its gift a pilot as
  the lighthouses' brief says. Its line under "The ten". The war way stays Fighting's.
- **Prepared scenes** `ready=ironfleet`, `ready=greycourt` (each home seen from the helm), `ready=envoy`
  (her ship at your berth, two seals on the post), and the Gate's by the README. Pictures in
  `.context/neighbours-08/`: `ironfleet.png`, `greycourt.png`, `envoy.png`, `seals.png`, and the Gate's
  `contested.png` and `gift.png`.
- Tests per entry; an old save without these bags loads; nine languages for every line.

## Yours to touch
`src/life/lights/nations/{iron-fleet,grey-court}/**`, `src/life/lights/home/visits/court-envoy/**`,
`src/life/lights/lighthouses/gate/**`, the Gate's line in `docs/studio/areas/lighthouses.md`.

## Read
`docs/studio/areas/neighbours.md` (top), `src/life/lights/nations/README.md`, `src/life/lights/lighthouses/README.md`.

## Not in this order
Any fight. The Great Lighthouse. A third tribute or a change to the nation slot's own files (Asks).

## Result (the builder fills this in, then stops)
