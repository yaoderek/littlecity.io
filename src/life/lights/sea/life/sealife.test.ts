// The sea's life (Life 01): its firsts are kept once each; the waters read the chart's warmth and depth; residents
// are found by the seed alone where they suit; and the scenes open as the shell opens them, her ship where each
// kind lives: on a warm shelf (dolphins), in the cold (floes, seals, puffins), in the deep (a whale's water off her).
import '@/life/lights/towns/grow';
import { describe, expect, test } from 'vitest';
import { readyBoot } from '@/app/lights-ready';
import { createEmpire } from '@/empire/lights/empire';
import { contentOf } from '@/empire/lights/shared/content';
import { KINDS, type KindName } from './settled';
import { Residents } from './residents';
import sealife from './sealife.rules';
import { WHALE } from './sealife.show';
import { bandOf, climateOf, watersOf } from './waters';

const NOW = 1_800_000_000_000;

describe('sealife rules', () => {
  test('each first is met once, kept in the save; a broken bag reads as none', () => {
    const e = createEmpire(1, null, 0, [sealife]);
    const s = contentOf(e, sealife)!;
    expect(s.met('dolphins')).toBe(false);
    expect(s.meet('dolphins')).toBe(true);
    expect(s.meet('dolphins')).toBe(false);
    expect(s.met('whale')).toBe(false);
    const back = createEmpire(1, JSON.parse(JSON.stringify(e.snapshot())), 0, [sealife]);
    expect(contentOf(back, sealife)!.met('dolphins')).toBe(true);
    expect(sealife.read(undefined)).toEqual({ met: [] });
    expect(sealife.read({ met: 'x' })).toEqual({ met: [] });
    expect(sealife.read({ met: ['whale', 'kraken'] })).toEqual({ met: ['whale'] });
  });

  test('waters: climate and depth bands', () => {
    expect([climateOf(-1), climateOf(0), climateOf(0.8)]).toEqual(['cold', 'mild', 'warm']);
    expect([bandOf(0), bandOf(0.5), bandOf(0.9)]).toEqual(['deep', 'shelf', 'shoal']);
  });
});

function boot(id: string) {
  const b = readyBoot(new URLSearchParams(`empire=new&ready=${id}&seed=7`), NOW, []);
  const v = b.state.voyage as { x: number; z: number; heading: number } | undefined;
  return { v: v!, w: watersOf(b.terrain) };
}

function near(w: ReturnType<typeof watersOf>, name: KindName, x: number, z: number): number {
  const k = KINDS[name];
  return new Residents({ name, cell: k.cell, chance: k.chance, tries: k.tries, suits: k.suits }, 7).near(w, x, z, k.reach, 20).length;
}

describe('the sea life’s scenes', () => {
  test('dolphins: her ship at the helm on a warm or mild shelf (a pod’s water)', () => {
    const { v, w } = boot('dolphins');
    expect(v).toBeTruthy();
    expect(w.water(v.x, v.z)).toBe(true);
    expect(w.climate(v.x, v.z)).not.toBe('cold');
    expect(w.band(v.x, v.z)).not.toBe('deep');
    // Turtles and reef fish live round her too.
    expect(near(w, 'turtle', v.x, v.z) + near(w, 'reef', v.x, v.z)).toBeGreaterThan(0);
  }, 240_000);

  test('cold-north: cold water, floes round her, seals and puffins on the shores near', () => {
    const { v, w } = boot('cold-north');
    expect(w.climate(v.x, v.z)).toBe('cold');
    expect(near(w, 'floe', v.x, v.z)).toBeGreaterThan(2);
    expect(near(w, 'seal', v.x, v.z)).toBeGreaterThan(0);
    expect(near(w, 'puffins', v.x, v.z)).toBeGreaterThan(0);
  }, 240_000);

  test.each(['deep-whale', 'whale-breach'])('%s: deep open water at her and off her bow, where a whale may rise', (id) => {
    const { v, w } = boot(id);
    expect(w.band(v.x, v.z)).toBe('deep');
    let room = 0;
    for (let a = 0; a < 24; a++) {
      const d = (WHALE.near + WHALE.far) / 2;
      const x = v.x + Math.cos((a / 24) * Math.PI * 2) * d, z = v.z + Math.sin((a / 24) * Math.PI * 2) * d;
      if (w.band(x, z) === 'deep' && w.open(x, z, 4)) room++;
    }
    expect(room).toBeGreaterThan(8);
  }, 240_000);
});
