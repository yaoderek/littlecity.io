import '@/life/lights/towns/grow';
import { test } from 'vitest';
import { key, keyX, keyZ, setMapSize } from '@/core/grid';
import { createDistrictResolver } from '@/resolve/districts';
import { applyEdit } from '@/world/world';
import { generateEmpireWorld } from '@/world/big/empire-world';
import { lightsOf, maskOf, FIRE_REACH } from '@/empire/light';
import { createEmpire } from '@/empire/lights-api';

test('edit cost with and without towns', () => {
  const g = generateEmpireWorld(3);
  setMapSize(256);
  const towns = g.plan.towns;
  const without = new Map([...g.world.blocks].filter(([c]) => !towns.some((t) => Math.hypot(keyX(c) - t.x, keyZ(c) - t.z) <= 13)));
  for (const [label, blocks] of [['with', g.world.blocks], ['without', without], ['with', g.world.blocks], ['without', without]] as const) {
    let w = { ...g.world, blocks: new Map(blocks) };
    const r = createDistrictResolver(g.terrain, {});
    let t0 = performance.now();
    let shape = r.update(w);
    const first = performance.now() - t0;
    const f = g.plan.landing.fire;
    const great = [{ id: 'fire', x: f.x, z: f.z, great: true, reach: FIRE_REACH }];
    const field = maskOf(256, lightsOf(w, shape, great, towns), new Uint8Array(256 * 256));
    const e = createEmpire(3, null, 0);
    e.setTowns(towns);
    e.see(w, shape, null, field);
    const times = { resolve: 0, light: 0, see: 0 };
    for (let i = 0; i < 12; i++) {
      const j = Math.floor(i / 2), x = f.x + 3 + (j % 3), z = f.z + 3 + Math.floor(j / 3);
      const h = g.terrain.height[x + z * 256]!;
      const cell = key(x, h, z);
      const ed = i % 2 === 0 ? { type: 'placeBlock' as const, cell, kind: 'house' as const, color: 'auto' as const, from: null } : { type: 'eraseBlock' as const, cell };
      w = applyEdit(w, g.terrain, ed);
      t0 = performance.now();
      shape = r.update(w);
      times.resolve += performance.now() - t0;
      t0 = performance.now();
      field.setLights(lightsOf(w, shape, great, towns));
      times.light += performance.now() - t0;
      t0 = performance.now();
      e.see(w, shape, null, field);
      times.see += performance.now() - t0;
    }
    console.log(label, w.blocks.size, 'first', first.toFixed(0), JSON.stringify(Object.fromEntries(Object.entries(times).map(([k, v]) => [k, +(v / 12).toFixed(2)]))));
  }
});
