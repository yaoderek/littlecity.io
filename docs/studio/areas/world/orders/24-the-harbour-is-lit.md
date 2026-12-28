# World 24: the harbour is lit

Derek, 2026-12-27, "truly annoyed by this one": "The entire base harbor should be lit up by building a dock. It pisses me off that parts of the harbor are unlit. Same with a small radius around any conquered island in the water."

1. The first Dock lights the whole home harbour: the water inside the bay, its shores, and out past its mouth, with no dark or grey patch left anywhere a player at home sees; every start's bay, whatever its shape (by flood, not a circle). Old saves that have a dock get it as they open.
2. Every place won (a lit lighthouse, a wonder conquered, a fort or lookout taken, a town that joined) lights the water round its whole island: a modest band following the shore, not a disc that cuts through land.
3. No half-lit edges: soft where lit meets unlit, never a line through her own harbour, town or pier.

What lit brings by the rules must not jump (gold a minute before and after on old saves). Phones: check the cost.

## Result
- **The harbour.** From her first Dock on: the bay by flood through its water, out past its mouth (50 columns by water from the bay's middle), its shores, and the whole home island with a band of water, so no edge of light crosses her own land. The light runs out from the Dock in 3 s. Kept in the save (`harbourLit`), though that Dock is taken up again. An old save with a Dock has it as it opens.
- **An island won** (lighthouse, wonder, fort, place taken, town joined): every shore its light touches is lit, up to 60 columns from it (25 past the edge of a wonder's wider light), and the water 7 columns off it (`src/empire/wash.ts`). One that touches the home island lights all of that. A town only hailed keeps its light as it was.
- **What it brings.** A layer over the mist's picture (`LightField.wash`, `shown`). She may build wherever it is lit. The rules, foes and finds still read the old light; a thing of hers built in the new light counts and earns.
- **Old saves, before and after:** 98 and 98, 369 and 369 gold a minute; gold, people, finds, producers and the raid clock the same (two landing 10 saves).
- **Cost.** Harbour 3 to 21 ms, once; all 25 places of a world together 14 to 43 ms. At a phone's size, garbage cleared, 269 to 274 MB before, 270 to 276 MB after; 60 frames a second both. Nothing more is dressed for it. The Great Lighthouse, which lights nearly the whole map itself, is left out: walking all it reaches was 0.6 s and 87 MB.
- Scenes: `harbour-lit` (the first Dock laid four seconds in), `island-lit` (a lighthouse lit four seconds in). Pictures: `.context/world-24/`.
- Not checked: a real phone; Derek's own save; a wonder, a fort or a joined town won in play (same code as the lighthouse and the taken outpost, which were seen).
