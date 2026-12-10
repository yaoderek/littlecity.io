// One world: whole-map resolve against district resolve, props and actors counted by kind.
import { setMapSize } from '@/core/grid';
import { createDistrictResolver } from '@/resolve/districts';
import { createStagedResolver } from '@/resolve/staged';
import { generateOneWorld } from '@/townmaker/oneworld';

export function main(): void {
  setMapSize(256);
  const ow = generateOneWorld(5, 256, 4);
  const count = (r: ReturnType<typeof createStagedResolver>): Map<string, number> => {
    r.update(ow.world);
    const d = r.poll()!.dressing;
    const m = new Map<string, number>();
    for (const p of d.props) m.set('prop ' + p.type, (m.get('prop ' + p.type) ?? 0) + 1);
    for (const a of d.actors) m.set('actor ' + a.type, (m.get('actor ' + a.type) ?? 0) + 1);
    return m;
  };
  const a = count(createStagedResolver(ow.terrain)), b = count(createDistrictResolver(ow.terrain));
  const keys = [...new Set([...a.keys(), ...b.keys()])].filter((k) => (a.get(k) ?? 0) !== (b.get(k) ?? 0));
  keys.sort((x, y) => Math.abs((b.get(y) ?? 0) - (a.get(y) ?? 0)) - Math.abs((b.get(x) ?? 0) - (a.get(x) ?? 0)));
  for (const k of keys.slice(0, 25)) console.log(k.padEnd(30), a.get(k) ?? 0, '->', b.get(k) ?? 0);
}
