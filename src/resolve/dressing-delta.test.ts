// Platform 14c: a dressing handed on only because districts came near (or were let go) says what it changed
// from the one before (./dressing-delta.ts), so the view adds just the new district's items, not the whole
// world's again. Sailing across a big map: every such dressing follows the one before it, the one before less
// what it let go and with what it added is exactly it, and a layout changed by those (gen/layout.ts change)
// places every item where a layout made afresh for it does.
import { afterEach, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { createLayout } from '@/gen/layout';
import { generateOneWorld } from '@/townmaker/oneworld';
import { dressingDelta } from './dressing-delta';
import { createDistrictResolver, districtsOf, setDressFocus } from './districts';
import type { DressingPlan } from './plan';

afterEach(() => {
  setDressFocus(null);
  setMapSize(48);
});

const idsOf = (d: { props: readonly { id: string }[]; actors: readonly { id: string }[] }): string[] => [...d.props, ...d.actors].map((it) => it.id);

describe('a dressing by distance says what it changed (Platform 14c)', () => {
  test('sailing across the map: each follows the one before, by exactly what it added and let go', () => {
    setMapSize(512);
    const ow = generateOneWorld(3, 512);
    const list = districtsOf(ow.world, ow.terrain).list;
    const centre = (i: number) => ({ x: (list[i]!.box[0] + list[i]!.box[2]) / 2, z: (list[i]!.box[1] + list[i]!.box[3]) / 2 });
    let b = 0;
    const d0 = centre(0);
    for (let i = 0; i < list.length; i++) if (Math.hypot(centre(i).x - d0.x, centre(i).z - d0.z) > Math.hypot(centre(b).x - d0.x, centre(b).z - d0.z)) b = i;
    let at = d0;
    setDressFocus({ at: () => at });
    const r = createDistrictResolver(ow.terrain);
    const shape = r.update(ow.world);
    let shown: DressingPlan = r.poll()!.dressing;
    // The first dressing is a whole one.
    expect(dressingDelta(shown)).toBeUndefined();
    const layout = createLayout({ shape, dressing: shown, anchors: new Map() });
    for (const id of idsOf(shown)) layout.item(id);
    let changes = 0, added = 0, dropped = 0;
    const letGo = new Set<string>();
    for (let n = 0; n < 4; n++) {
      at = n % 2 === 0 ? centre(b) : d0;
      for (let polls = 0; polls < list.length * 2; polls++) {
        const got = r.poll();
        if (!got) break;
        const delta = dressingDelta(got.dressing);
        expect(delta).toBeDefined();
        expect(delta!.from).toBe(shown);
        const gone = new Set(delta!.dropped.flatMap(idsOf));
        const after = [...idsOf(shown).filter((id) => !gone.has(id)), ...delta!.added.flatMap(idsOf)].sort();
        expect(after).toEqual(idsOf(got.dressing).sort());
        layout.change(delta!.added, delta!.dropped);
        shown = got.dressing;
        changes++;
        added += delta!.added.length;
        dropped += delta!.dropped.length;
        for (const id of gone) letGo.add(id);
      }
    }
    expect(changes).toBeGreaterThan(2);
    expect(added).toBeGreaterThan(0);
    expect(dropped).toBeGreaterThan(0);
    // Everything stands where a layout made afresh for the last dressing puts it, and the gone are gone.
    const fresh = createLayout({ shape, dressing: shown, anchors: new Map() });
    for (const id of idsOf(shown)) expect(layout.item(id)).toEqual(fresh.item(id));
    for (const s of shown.sockets) expect(layout.socket(s.id)).toEqual(fresh.socket(s.id));
    const now = new Set(idsOf(shown));
    const away = [...letGo].filter((id) => !now.has(id));
    expect(away.length).toBeGreaterThan(0);
    for (const id of away) expect(layout.item(id)).toBeNull();
  }, 120_000);
});
