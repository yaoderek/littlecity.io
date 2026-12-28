// The items by themselves (Fighting 33): what comes up out of a beaten giant and floats till she sails through it. Each hangs from or
// stands about the origin and is about 1.6 across. Owner: Fighting.
import type { ItemId } from '@/empire/lights/sea/items';
import { translation, type Vec3 } from '@/core/mat4';
import { airborne, MIST } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { smoothBall } from '@/gen/soft';
import { lump, tube } from '@/parts/ground/kit';
import { cached } from '@/parts/lights/art';
import { drawHeart, HEART_COLORS } from '@/parts/actors/ships/items/living-heart';
import { strand } from '@/parts/actors/ships/items/kit';

const NONE = airborne(PATTERN.none);

/** The Living Heart in a cradle of curled roots, leaves and two flowers about it. */
export const heartMesh = (): MeshData =>
  cached('item-heart', () => {
    const b = new MeshBuilder({ ink: 'item-heart' });
    b.setPattern(NONE);
    drawHeart(b, [0, 0.08, 0], 0.62);
    b.with({ color: '#a37a55', pattern: NONE, ink: 'roots' }, () => {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.3, c = Math.cos(a), s = Math.sin(a), k = i % 2 ? 1 : 0.8;
        tube(b, [[c * 0.05, -0.86, s * 0.05], [c * 0.5, -0.74, s * 0.46], [c * 0.86, -0.3 * k, s * 0.74], [c * 0.84, 0.22 * k, s * 0.72], [c * 0.62, 0.42 * k, s * 0.56]], [0.11, 0.1, 0.075, 0.05, 0.018], { seg: 6 });
      }
      tube(b, [[0, -0.7, 0], [0.05, -1, 0.02], [-0.04, -1.3, 0]], [0.13, 0.08, 0.015], { seg: 6 });
    });
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9 + 0.2, r = 0.82 + 0.08 * (i % 3);
      b.with({ color: i % 2 ? HEART_COLORS.LEAF : HEART_COLORS.LIGHT, pattern: NONE, ink: `leaf${i % 2}` }, () => lump(b, Math.cos(a) * r, -0.34 + 0.16 * (i % 3), Math.sin(a) * r * 0.88, 0.2, 0.09, 0.15, { seg: 7, rings: 4, twist: a }));
      if (i % 3 === 0) b.with({ color: HEART_COLORS.PINK, pattern: NONE, ink: 'flower' }, () => lump(b, Math.cos(a) * r * 1.04, -0.12 + 0.1 * (i % 2), Math.sin(a) * r * 0.92, 0.12, 0.1, 0.12, { seg: 7, rings: 4 }));
    }
    return b.build();
  });

/** What clings to the Drowned Bell (the bell is the cathedral choir's): weed over its shoulders, shells, coral on its crown. */
export const bellWeedMesh = (): MeshData =>
  cached('item-bell-weed', () => {
    const b = new MeshBuilder({ ink: 'item-bell-weed' });
    b.setPattern(NONE);
    for (let i = 0; i < 9; i++) {
      const a = i * 0.698, c = Math.cos(a), s = Math.sin(a), long = 0.8 + 0.5 * ((i * 5) % 4) / 3;
      b.with({ color: ['#5a8a5e', '#3f6e55', '#8bb06a'][i % 3]!, pattern: NONE, ink: `weed${i % 3}` }, () => strand(b, [c * 0.5, -0.24, s * 0.5], long, 0.13, [c, 0, s], [c * 0.36, 0, s * 0.36], i));
    }
    b.with({ color: '#4d7d5a', pattern: NONE, ink: 'moss' }, () => lump(b, 0, -0.2, 0, 0.55, 0.12, 0.55, { seg: 12, rings: 4 }));
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9 + 0.35, y = -1.62 + 0.16 * (i % 3), r = 0.95 - 0.09 * (i % 3);
      b.with({ color: '#f4efe2', pattern: NONE, ink: 'shell' }, () => lump(b, Math.cos(a) * r, y, Math.sin(a) * r, 0.1, 0.1, 0.1, { seg: 6, rings: 4 }));
    }
    b.with({ color: '#e8796a', pattern: NONE, ink: 'coral' }, () => b.at(translation(0, -0.1, 0), () => {
      for (let k = 0; k < 5; k++) { const a = k * 1.257; tube(b, [[Math.cos(a) * 0.22, 0, Math.sin(a) * 0.22], [Math.cos(a) * 0.4, 0.2, Math.sin(a) * 0.4], [Math.cos(a) * 0.44, 0.42, Math.sin(a) * 0.44]], [0.07, 0.06, 0.045], { seg: 5, capEnd: true }); }
    }));
    return b.build();
  });

/** Each giant's item's light: what glows round it and stands up in a shaft over it, and the motes that go up out of it (any other's is gold). */
const GOLD = ['#ffe9a0', '#ffe28a'] as const;
const LIGHT: Readonly<Partial<Record<ItemId, readonly [halo: string, mote: string]>>> = {
  'living-heart': GOLD,
  'drowned-bell': ['#a9f7e2', '#b8ffe9'],
  'sky-anchor': ['#d4efff', '#ffffff'],
  'krakens-arm': ['#ffc7b8', '#ffd9a0'],
  'serpents-crest': ['#9ff0d8', '#ffc596'],
  'anglers-lamp': ['#ffe3a0', '#ffd36b'],
  'sirens-shell': ['#ffd0d6', '#e9defa'],
};

/** An item's light (MIST), 1 in radius. */
export const haloMesh = (item: ItemId): MeshData =>
  cached(`item-halo-${item}`, () => {
    const b = new MeshBuilder({ ink: 'sea36-halo' });
    b.setPattern(MIST).setInk('halo').setColor((LIGHT[item] ?? GOLD)[0]);
    smoothBall(b, 0, 0, 0, 1, 1, 1, 14, 9);
    return b.build();
  });

/**
 * A shaft of light standing on the water (MIST): 1 high, 1 in radius at its foot, narrowing up. (Look 09) Four, one in another, each gone at its foot
 * and its top, so its sides thin away: one alone was cut out like paper. Its strength is a quarter's.
 */
export const shaftMesh = (item: ItemId): MeshData =>
  cached(`item-shaft-${item}`, () => {
    const b = new MeshBuilder({ ink: 'sea36-halo' }), n = 18;
    b.setPattern(MIST).setInk('halo').setColor((LIGHT[item] ?? GOLD)[0]);
    const rows = [[1, 0, 0], [0.9, 0.16, 1], [0.66, 0.55, 0.8], [0.4, 1, 0]] as const;
    for (const wide of [1, 0.8, 0.6, 0.4])
      for (let i = 0; i < n; i++) for (let j = 0; j + 1 < rows.length; j++) {
        const [r0, y0, e0] = rows[j]!, [r1, y1, e1] = rows[j + 1]!, a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
        const at = (a: number, r: number, y: number): Vec3 => [Math.sin(a) * r * wide, y, Math.cos(a) * r * wide], out = (a: number): Vec3 => [Math.sin(a), 0, Math.cos(a)];
        b.quad(at(a0, r0, y0), at(a1, r0, y0), at(a1, r1, y1), at(a0, r1, y1), { normals: [out(a0), out(a1), out(a1), out(a0)], edge: [e0, e0, e1, e1] });
      }
    return b.build();
  });

/** A mote of light. */
export const moteMesh = (item: ItemId): MeshData =>
  cached(`item-mote-${item}`, () => {
    const b = new MeshBuilder({ ink: 'item-mote' });
    b.setPattern(airborne(PATTERN.glow)).setInk('mote').setColor((LIGHT[item] ?? GOLD)[1]);
    smoothBall(b, 0, 0, 0, 0.5, 0.5, 0.5, 8, 5);
    return b.build();
  });
