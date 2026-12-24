import '@/life/lights/towns/grow';
import { test } from 'vitest';
import { writeFileSync } from 'node:fs';
import { generateEmpireWorld, LANDING } from '@/world/big/empire-world';
import { TOWERS } from '@/world/big/towers';
test('probe', () => {
  const g = generateEmpireWorld(7, { landing: LANDING }), n = g.plan.size, h = g.terrain.height, sh = g.terrain.shelf!;
  const land = (x: number, z: number) => x < 0 || z < 0 || x >= n || z >= n || h[x + z * n]! > 0;
  const pl = ((g.plan as unknown as { places?: { id: string; kind: string; x: number; z: number }[] }).places ?? []);
  const gu = pl.filter((p) => /outpost|raider|watch|look/.test(p.kind));
  const far = (x: number, z: number) => Math.min(...TOWERS.map((t) => Math.hypot(t.x - x, t.z - z)), ...gu.map((t) => Math.hypot(t.x - x, t.z - z)));
  const out: string[] = [];
  const coves: [number, string][] = [], deeps: [number, string][] = [];
  for (let z = 260; z < 520; z += 4) for (let x = 500; x < 800; x += 4) {
    const f = far(x, z); if (f < 44) continue;
    let ok = true, ring = 0;
    for (let a = 0; a < 32; a++) { const c = Math.cos(a / 5.1), s = Math.sin(a / 5.1); for (const r of [3, 6, 8]) if (land(Math.round(x + c * r), Math.round(z + s * r))) ok = false; if ([12, 15, 18, 22].some((r) => land(Math.round(x + c * r), Math.round(z + s * r)))) ring++; }
    if (ok) coves.push([ring, `${x},${z} ring ${ring} far ${f.toFixed(0)}`]);
  }
  for (let z = 640; z < 960; z += 6) for (let x = 640; x < 980; x += 6) {
    const f = far(x, z); if (f < 52 || land(x, z)) continue;
    let r = 0; while (r < 40 && Array.from({ length: 24 }, (_, a) => !land(Math.round(x + Math.cos(a / 3.82) * r), Math.round(z + Math.sin(a / 3.82) * r))).every(Boolean)) r++;
    if (r > 20) deeps.push([r, `${x},${z} open ${r} shelf ${sh[x + z * n]} far ${f.toFixed(0)}`]);
  }
  out.push(...coves.sort((a, b) => b[0] - a[0]).slice(0, 40).map((c) => c[1]), '--', ...deeps.sort((a, b) => b[0] - a[0]).slice(0, 50).map((c) => c[1]), '--', ...pl.filter((p) => Math.hypot(p.x - 485, p.z - 736) < 50 || Math.hypot(p.x - 694, p.z - 817) < 50 || Math.hypot(p.x - 314, p.z - 150) < 60).map((p) => `${p.id} ${p.kind} ${p.x},${p.z}`), ...(g.plan.wonders ?? []).map((w) => `${w.id} ${w.x},${w.z}`));
  writeFileSync('.context/tmp/probe.txt', out.join('\n'));
});
