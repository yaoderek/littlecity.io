// The sea arch's prepared scenes (World card K2), opened as the shell opens them: `place-stack` on the passage's
// line her bow through it, `stack-under` at its mouth, `stack-far` far off toward home with the arch in the mist.
// And the arch on the chart: its passage open water a hull fits, nothing under OVERHEAD over it.

import '@/life/lights/towns/grow';
import { afterAll, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { headingOf, hullFits } from '@/empire/voyage/sailing';
import { solidOf } from '@/empire/voyage/voyage';
import { setBuildGate } from '@/world/world';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { readyBoot } from '@/app/lights-ready';
import { passageOf } from './stack.scene';

afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

const NOW = 1_800_000_000_000;
const open = (scene: string) => readyBoot(new URLSearchParams(`empire=new&ready=${scene}&seed=7`), NOW, []);
const boatOf = (boot: ReturnType<typeof readyBoot>) => boot.state.voyage as { x: number; z: number; heading: number };
const arch = (boot: ReturnType<typeof readyBoot>) => (boot.plan.places ?? []).find((q) => q.region === 'greenwood' && q.kind === 'stack')!;
const offBow = (v: { x: number; z: number; heading: number }, x: number, z: number): number => {
  const d = Math.abs(headingOf(x - v.x, z - v.z) - v.heading) % (2 * Math.PI);
  return Math.min(d, 2 * Math.PI - d);
};

test('place-stack: her boat on the passage line 34 to 46 off, her bow through the arch; she may sail the passage through', () => {
  const boot = open('place-stack');
  const p = arch(boot);
  expect(p).toBeTruthy();
  const a = passageOf(p)!;
  const v = boatOf(boot);
  const d = Math.hypot(v.x - a.x, v.z - a.z);
  expect(d).toBeGreaterThanOrEqual(34);
  expect(d).toBeLessThanOrEqual(46);
  expect(offBow(v, a.x, a.z)).toBeLessThan(0.05);
  expect(boot.seen[Math.floor(a.x) + Math.floor(a.z) * EMPIRE_SIZE]).toBeGreaterThan(0);
  // The whole way through, from where she lies to as far again past the crown, a hull fits.
  const { solid } = solidOf(EMPIRE_SIZE, boot.terrain.height, []);
  for (let s = d; s >= -d; s -= 0.5) expect(hullFits(solid, a.x + a.vx * s, a.z + a.vz * s, v.heading), `${s}`).toBe(true);
}, 120_000);

test('stack-under: her boat at the passage mouth, her bow through it', () => {
  const boot = open('stack-under');
  const a = passageOf(arch(boot))!;
  const v = boatOf(boot);
  expect(Math.hypot(v.x - a.x, v.z - a.z)).toBeLessThanOrEqual(9);
  expect(offBow(v, a.x, a.z)).toBeLessThan(0.05);
}, 120_000);

test('stack-far: her boat 100 or more off, her bow to it, the arch still in the mist', () => {
  const boot = open('stack-far');
  const p = arch(boot);
  const v = boatOf(boot);
  expect(Math.hypot(v.x - p.x, v.z - p.z)).toBeGreaterThanOrEqual(100);
  expect(offBow(v, p.x + 0.5, p.z + 0.5)).toBeLessThan(0.05);
  expect(boot.seen[p.x + p.z * EMPIRE_SIZE]).toBeLessThan(2);
}, 120_000);
