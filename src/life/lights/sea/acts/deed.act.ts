// The one thing to do at a port of the far sea (World 26): on the water where it lies, E (../../towns/ports/deeds.rules.ts).

import { contentOf } from '@/empire/lights/shared/content';
import lines from '@/life/lights/towns/ports/deeds.lines';
import deeds from '@/life/lights/towns/ports/deeds.rules';
import { townsAtSea } from '@/life/lights/towns/hail';
import { defineAct } from './act';

type Key = Parameters<typeof lines.line>[0];

export default defineAct({
  name: 'deed',
  targets(w) {
    const d = contentOf(w.empire, deeds);
    if (!d) return [];
    const met = new Set(w.empire.towns().filter((t) => t.met).map((t) => t.id));
    return (townsAtSea()?.towns ?? []).flatMap((t) => (t.deed && d.pays(t.id) !== null && met.has(t.id) ? [{ id: `deed:${t.id}`, x: t.deed.x, z: t.deed.z, reach: 5, r: 2.4 }] : []));
  },
  word: (_w, t) => lines.line(`deeds.${t.id.slice('deed:'.length)}` as Key),
  can: () => true,
  do: (w, t) => contentOf(w.empire, deeds)?.begin(t.id.slice('deed:'.length)) ?? false,
});
