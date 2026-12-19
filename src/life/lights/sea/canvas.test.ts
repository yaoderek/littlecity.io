// (Look 01) Her sail fills with the wind on her quarter, luffs headed up or losing way, breathes a little while full;
// the scenes that show it open as the shell opens them.

import { beforeAll, describe, expect, it } from 'vitest';
import { readyScene } from '@/app/lights-ready';
import { loadContentRules } from '@/empire/lights/shared/content';
import { hullFits } from '@/empire/voyage/sailing';
import { solidOf } from '@/empire/voyage/voyage';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { canvasLocal, canvasShape, newCanvas, trimCanvas } from './canvas';
import { boatMesh, SAIL_BELLY, sailMesh } from './meshes';
import sail from './sail.scene';
import sailLuff from './sail-luff.scene';
import { FULL } from '../../../../tests/helpers/tier';

/** `seconds` of steady sailing at 60 frames a second. */
function sailFor(seconds: number, along: number, strength: number, way: number, c = newCanvas(3)) {
  for (let i = 0; i < seconds * 60; i++) trimCanvas(c, 1 / 60, along, strength, way);
  return c;
}

/** The belly over a second (60 looks), its least and most. */
function bellies(c: ReturnType<typeof newCanvas>, from = 10) {
  const out = { belly: 0, swing: 0 };
  let lo = Infinity, hi = -Infinity, swing = 0;
  for (let i = 0; i < 60; i++) {
    canvasShape(c, from + i / 60, out);
    lo = Math.min(lo, out.belly);
    hi = Math.max(hi, out.belly);
    swing = Math.max(swing, Math.abs(out.swing));
  }
  return { lo, hi, swing };
}

describe('her sail', () => {
  it('fills with the wind on her quarter and her way: deep, and breathing only a little', () => {
    const b = bellies(sailFor(4, 0.7, 0.3, 1));
    expect(b.lo).toBeGreaterThan(0.75);
    expect(b.hi - b.lo).toBeLessThan(0.12);
    expect(b.swing).toBeLessThan(0.02);
  });

  it('swells into the wind over about half a second, never at once', () => {
    const c = newCanvas(1);
    trimCanvas(c, 1 / 60, 0.7, 0.3, 1);
    expect(c.full).toBeLessThan(0.1);
    sailFor(1.5, 0.7, 0.3, 1, c);
    expect(c.full).toBeGreaterThan(0.8);
  });

  it('luffs headed into the wind: slack, its belly pumping and its foot kicking', () => {
    const b = bellies(sailFor(4, -0.85, 0.3, 0.4));
    expect(b.lo).toBeLessThan(0.2);
    expect(b.hi - b.lo).toBeGreaterThan(0.2);
    expect(b.swing).toBeGreaterThan(0.1);
  });

  it('luffs as she loses her way, and fills again as she gathers it', () => {
    const c = sailFor(3, 0.7, 0.3, 1);
    expect(c.luff).toBeLessThan(0.05);
    // From her best way to a stop over a second and a half.
    for (let i = 0; i < 90; i++) trimCanvas(c, 1 / 60, 0.7, 0.3, 1 - i / 90);
    expect(c.luff).toBeGreaterThan(0.5);
    sailFor(3, 0.7, 0.3, 1, c);
    expect(c.luff).toBeLessThan(0.05);
  });

  it('is drawn on its yard: braced, squeezed toward the yard as far as it is set, its belly along Z', () => {
    const m = canvasLocal(new Array<number>(16).fill(0), 0, 2, 0.5, 0, 1.2, 0.5, { belly: 0.8, swing: 0 });
    expect([m[0], m[5], m[10], m[13], m[14]]).toEqual([1.2, 0.5, 0.8, 2, 0.5]);
    const turned = canvasLocal(new Array<number>(16).fill(0), 0, 2, 0.5, Math.PI / 2, 1, 1, { belly: 1, swing: 0.1 });
    // Braced square: the cloth's across runs fore and aft, its belly across her, its foot's swing with the belly.
    expect(turned[2]).toBeCloseTo(-1);
    expect(turned[8]).toBeCloseTo(1);
    expect(turned[4]).toBeCloseTo(0.1);
  });

  it('is cut as a square sail fills: deepest below its middle, flat on its yard, the yard its own mesh', () => {
    boatMesh();
    const m = sailMesh(0, false);
    let deep = 0, head = 0;
    for (let i = 0; i < m.position.length; i += 3) {
      const y = m.position[i + 1]!, z = m.position[i + 2]!;
      deep = Math.max(deep, z);
      if (y > -0.05) head = Math.max(head, z);
    }
    expect(deep).toBeGreaterThan(SAIL_BELLY * 0.9);
    expect(head).toBeLessThan(SAIL_BELLY * 0.3);
    expect(sailMesh(0, true).position.length).toBeGreaterThan(m.position.length);
  });
});

describe.runIf(FULL)('the sail scenes open as the shell opens them', () => {
  beforeAll(async () => void (await loadContentRules()));
  it.each([['sail', sail], ['sail-luff', sailLuff]] as const)('%s: her fitted boat afloat in the open sea, the helm taken on opening', (id, scene) => {
    expect(scene.id).toBe(id);
    const r = readyScene(scene.from, 7, 1_700_000_000_000, [], scene);
    const lying = r.boot.state.voyage as { x: number; z: number; heading: number };
    expect(lying).toBeTruthy();
    const { solid } = solidOf(EMPIRE_SIZE, r.boot.terrain.height, []);
    expect(hullFits(solid, lying.x, lying.z, lying.heading)).toBe(true);
    expect(typeof scene.up).toBe('function');
  });
});
