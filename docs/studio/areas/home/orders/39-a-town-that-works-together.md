# Home 39: a town that works together

Derek, 2026-12-25: "the way we can balance out and incentivize buildings, the number of buildings connected by a road to a specific building should boost its like gold production. So for example […] number of connected houses with a road would like
boost the gold production of like of like a bank […] Also show all the values in like gold per minute instead of gold per second. Do this on like for like everything, honestly […] larger wheat fields and larger orchards and larger like human-built
buildings where you have to like build a contrived setup to like generate gold. This should scale not exponentially, but like definitely scale to be more beneficial to reward building a large wheat field. It shouldn't just return the same constant
amount. It should be like returns proportional to the size of wheat field or size of orchard."

This is the reason to build a town rather than one of each thing. It must be understood at a glance and feel good with every house added.

Read first: `docs/studio/economy/README.md` and `model.py`, Home 38's order and Result, `src/empire/lights/home/tuning.ts` (RATE, FURTHER, REACH_PAYS), `rules.ts` (`plainRates`), `works.ts` (`paidAt`, `reachTimes`), `src/life/lights/home/bread/`.

## The rules (mine; better the numbers where the model says so, keep the rules this plain)

1. **Roads bring customers.** A house joined by road to a building that sells raises what that building pays. One line says it: "12 houses by road: +60%". Each house adds the same step (start from 5 %), up to as many as that building can serve, and the
   grander the building the more it can serve: a stall a few, a shop or bakery some, the Counting house a street, the Great exchange a quarter, the Mint a whole town. So a grand building wants a grand town round it.
   - A road is Path or Plaza laid next to both; steps, bridges and piers she can walk count. One road serves every building on it: a house counts for all of them.
   - No road: it pays what it pays today. Nothing that stands in an old save pays less; a town that already has roads pays more at once.
   - Growers (field, orchard) are not shops: they grow by size (rule 2), not by houses.
2. **Bigger pays more, square by square.** Field, orchard (by its trees), herb garden, hives, paddock: pay grows in proportion to its size, no ceiling, the smallest one that counts today paying what it pays today. So do the other things she puts together
   herself out of pieces, where size can be read (look through all ProducerKinds and say which).
   - Field squares cost nothing today, so a field over the whole island would be endless gold. A square past the first small field must cost something small (Blocks, a few squares each, as garden squares do) so that a bigger field pays itself back in about ten minutes,
     never at once. What is laid already is hers, free. Splitting one field in five must not pay more than the one.
   - The ripe bubble's gold grows with it. Home 40 makes the coins fly; you only pay the right amount.
3. **Gold per minute, everywhere.** The count at the top, cards, missions, tells, shop and ship cards, routes, the logbook, the end-of-absence line, in nine languages: no "per second" or "/s" of gold is left anywhere she can read. Whole numbers ("+336/min"; under ten, one decimal only if it is needed).

## How it shows

- Hold a house or a road, or point at a building that sells: the roads that serve it glow softly and each house on them shows a small light, and by the building stands its line ("12 houses by road: +60%"). As a house is set down on the road, "+5%" lifts off each building it
  serves. That moment is the mechanic; make it lovely, quiet and quick.
- Drag a field: its pay by the pointer as it grows ("+18/min"), and what it costs.
- The building's card: what it pays now, and the lines that make it, plainly: its own pay, houses by road, your reach. No other numbers.
- One mission, once the first shop or stall stands and houses are apart from it: "Join a house to your stall by road". No lecture, nothing that stops her.

## Numbers

The model first, an hour at most: put both rules in, with a plain player (some roads), and a builder (a planned town). Aim: a planned town earns about twice a careless one at every stage; an ironclad at about 3 to 4 hours, the last voyage at 6 to 8. Home may now earn as much as the sea, no more than about
60 %. If it runs over, lower the steps, never a price up or a building's own pay down. Send me ten plain lines and go on without waiting.
Joined houses must be found cheaply: only where a road, house or building changed, never a walk over the whole world each frame. Placing a house must not get slower (`npm run perf:edit`, on a quiet round).

Free game unchanged (its digest). Old saves open and lose nothing. Few tests: the joining rule, size pay, an old save. Scenes: `road-town` (a Counting house with a street, one house not yet joined and the road in her hand), `big-field` (a small field and a big one side by side, with Blocks to grow it).
Send in parts: gold per minute first (small, at once), then size, then roads. Home 40 works at the same time on undo, turning, statues and flying coins: not yours.

## Result (2026-12-25)
1. **Gold per minute everywhere**, nine languages, whole from ten up.
2. **Bigger pays more**, no ceiling: wheat field, herb garden, orchard, paddock (by its fence; its ground is free), barn, theatre, dock. Not by size: hives (the game scatters them), greenhouse (two squares at most), bandstand (always four), windmill, watermill, quay, port. A field's squares cost Blocks (1 for 4, then 1 for 2, then 1 each); what was laid is hers free. A field is drawn with Shift and drag, the game's own gesture; its pay and cost stand by the pointer.
3. **Roads bring customers**: 5% a house, up to what the building serves (stall 4 … Mint 32). With a House or a road in hand the roads glow and each joined house shows a small lamp; every building this piece would join says its line, else the two nearest. As a house is joined "+5%" lifts off, and the count goes up by tenths for a moment, then is whole again: the first stall's 5% is under one gold a minute and rounding hid it. Her first ever is larger and longer.
4. **The mission** "Join a house to your stall by road" comes once her orchard sells and no house is joined; clicked, it shows the shortest road as pale squares. The Path was locked until the Almanac taught it: it now comes to the bar once something of hers sells.

Scenes: `road-town`, `first-road` (the first stage), `big-field`. Numbers, model and the lever: `docs/studio/economy/README.md`.

**Cost of placing a house:** `perf:edit` before and now, twice each, the same within its noise (about 2 ms); its `look` part is over its budget of 6 ms both before and now. The road walk alone: 0.7 ms for 1,100 squares of road and 460 houses, only when a road, a house or a shop changed.
**Left as it is:** a field shows blotches under the preview of a piece that would grow it (two surfaces in one place). It is the shared renderer's, in the Free game too.
**Not looked at:** a phone; languages other than English and German on screen; the glow by night; the mission's pale squares after a click.
