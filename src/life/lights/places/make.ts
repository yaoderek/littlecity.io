// Every place kind's recipe handed to the world (World 07): one folder a kind, `<kind>/<kind>.place.ts`, exporting
// `make(variant, seed)` and its `version`. A new kind is a new folder; nothing here changes. Imported once beside
// the wonders' (../wonders/make.ts) by ../towns/grow.ts.

import { setPlaceMaker, type PlaceMaker } from '@/world/big/places';

const recipes = import.meta.glob<{ make: PlaceMaker; version?: number }>('./*/*.place.ts', { eager: true });

for (const [path, r] of Object.entries(recipes)) {
  const kind = path.split('/')[1]!;
  setPlaceMaker(kind, r.make, r.version ?? 1);
}
