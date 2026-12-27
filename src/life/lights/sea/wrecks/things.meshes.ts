// What comes up out of a wreck, as it is held up over the water (Sea 50), and what lies on a wreck that still has something in
// her: what the ship was. Owner: Sea. Most are the pieces' own drawings as they stand on her (../../ships/dress.ts); what lies
// along a hull there (a net, copper, a ram, a topsail) is drawn here by itself.

import { compose, rotationX, rotationY, translation, type Vec3 } from '@/core/mat4';
import { airborne } from '@/gen/airborne';
import { MeshBuilder, PATTERN, type MeshData } from '@/gen/mesh';
import { stick } from '@/parts/actors/boats/hull';
import { ball } from '@/parts/actors/kit';
import { tube } from '@/parts/ground/kit';
import { cached } from '@/parts/lights/art';
import { place } from '@/life/motion/pose';
import type { WreckShip } from '../../fighting/wreckage/wreckage.rules';
import { harpoon, spearMesh } from '../../fighting/kraken/kraken.meshes';
import { gearMesh } from '../../ships/dress';
import { rocketMesh } from '../firework/art';
import { chestShutMesh, scrollMesh } from '../treasure/meshes';
import { rareMesh, sailShape } from './rares.meshes';
import type { Thing } from './wrecks.rules';

const PAPER = '#f3e3b8', SEA = '#8fc3cf', ISLE = '#8cb56a', RED = '#c8412f', IRON = '#6a6b76', DARK = '#45434a', COPPER = '#d98a58';

/** A net gathered up in a bag by its head rope, its floats round it. */
function bundle(b: MeshBuilder, net: string, line: string, float: string): void {
  const out: [number, number][] = [[0, 0], [0.32, 0.05], [0.56, 0.32], [0.58, 0.6], [0.36, 0.9], [0.13, 1.08]];
  b.with({ color: net, pattern: PATTERN.none, ink: 'net' }, () => b.lathe([...out, [0.2, 1.26], [0, 1.2]], { segments: 14 }));
  b.with({ color: line, pattern: PATTERN.none, ink: 'mesh' }, () => {
    const n = 10, rows = out.slice(1);
    // (The mesh: strands winding both ways round the bag.)
    for (let i = 0; i < n; i++) for (const way of [1, -1]) tube(b, rows.map(([r, y], k): Vec3 => {
      const a = ((i + way * k * 0.5) / n) * Math.PI * 2;
      return [Math.cos(a) * (r + 0.012), y, Math.sin(a) * (r + 0.012)];
    }), 0.016, { seg: 4 });
    b.lathe([[0.12, 1.04], [0.18, 1.06], [0.18, 1.12], [0.12, 1.14]], { segments: 12 });
  });
  b.with({ color: float, pattern: PATTERN.none, ink: 'floats' }, () => {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2, r = 0.6 - 0.06 * (i % 2);
      ball(b, Math.cos(a) * r, 0.62 + 0.1 * (i % 2), Math.sin(a) * r, 0.12, 0.12, 0.12, 10, 7);
    }
  });
}

function copper(b: MeshBuilder): void {
  for (let i = 0; i < 4; i++) b.at(compose(translation(0, 0.05 + i * 0.1, 0), rotationY(0.12 * (i % 3) - 0.1)), () => b.with({ color: i % 2 ? '#c47a48' : COPPER, pattern: PATTERN.metal, ink: 'sheet' }, () => b.box([-0.6, 0, -0.4], [0.6, 0.07, 0.4])));
  b.at(compose(translation(-0.5, 0.6, 0), rotationY(Math.PI / 2)), () => b.at(rotationX(Math.PI / 2), () => b.with({ color: COPPER, pattern: PATTERN.metal, ink: 'roll' }, () => b.lathe([[0.1, 0], [0.17, 0], [0.17, 1], [0.1, 1]], { segments: 14 }))));
}

function ram(b: MeshBuilder): void {
  b.at(rotationX(Math.PI / 2), () => b.with({ color: IRON, pattern: PATTERN.metal, ink: 'beak' }, () => b.lathe([[0, -0.6], [0.3, -0.55], [0.34, -0.3], [0.27, 0.1], [0.14, 0.55], [0, 0.85]], { segments: 14 })));
  b.with({ color: DARK, pattern: PATTERN.metal, ink: 'straps' }, () => {
    for (const s of [1, -1]) for (const y of [-0.14, 0.14]) stick(b, [s * 0.26, y, -0.35], [s * 0.42, y, -1.05], 0.09);
  });
}

function chart(b: MeshBuilder): void {
  const sheet = (x0: number, x1: number, y0: number, y1: number, off: number): void => {
    const n = 8, bend = (u: number): number => 0.12 * Math.cos(u * Math.PI * 2.1);
    for (let i = 0; i < n; i++) {
      const u = x0 + ((x1 - x0) * i) / n, v = x0 + ((x1 - x0) * (i + 1)) / n;
      for (const s of [1, -1]) {
        const p: Vec3[] = [[u, y1, bend(u) + s * off], [u, y0, bend(u) + s * off], [v, y0, bend(v) + s * off], [v, y1, bend(v) + s * off]];
        if (s > 0) b.quad(p[0]!, p[1]!, p[2]!, p[3]!);
        else b.quad(p[3]!, p[2]!, p[1]!, p[0]!);
      }
    }
  };
  b.setPattern(airborne(PATTERN.none));
  b.setColor(PAPER).setInk('sheet');
  sheet(-0.8, 0.8, 0, 1.1, 0.004);
  b.setColor(SEA).setInk('sea');
  sheet(-0.68, 0.68, 0.12, 0.98, 0.012);
  b.setColor(ISLE).setInk('isles');
  for (const [x, y, w, h] of [[-0.5, 0.6, 0.34, 0.2], [-0.34, 0.24, 0.2, 0.14], [0.16, 0.5, 0.36, 0.28], [0.02, 0.2, 0.16, 0.1]] as const) sheet(x, x + w, y, y + h, 0.022);
  b.setColor(RED).setInk('way');
  for (let i = 0; i < 5; i++) sheet(-0.24 + i * 0.09, -0.19 + i * 0.09, 0.42 + i * 0.045, 0.46 + i * 0.045, 0.034);
}

/** (Sea 51) A sack of gold, its neck open and coins heaped in it. */
function purse(b: MeshBuilder): void {
  b.with({ color: '#c79a62', pattern: PATTERN.none, ink: 'sack' }, () => b.lathe([[0, 0], [0.4, 0.03], [0.58, 0.26], [0.56, 0.52], [0.38, 0.78], [0.3, 0.86], [0.42, 1.02], [0.3, 0.98]], { segments: 16 }));
  b.with({ color: '#8f5f34', pattern: PATTERN.none, ink: 'cord' }, () => b.lathe([[0.3, 0.8], [0.35, 0.83], [0.35, 0.88], [0.3, 0.91]], { segments: 14 }));
  b.setPattern(airborne(PATTERN.glow)).setInk('coins');
  for (const [x, y, z, a, c] of [[0, 1.02, 0, 0.3, '#f6c945'], [0.16, 1.05, 0.1, 1.1, '#ffd96a'], [-0.17, 1.04, 0.06, 2, '#eeb52f'], [0.03, 1.08, -0.16, 0.8, '#ffd96a'], [-0.05, 1.17, 0.02, 1.7, '#f6c945']] as const)
    b.at(compose(translation(x, y, z), rotationY(a), rotationX(0.9)), () => b.setColor(c).lathe([[0, -0.03], [0.17, -0.03], [0.17, 0.03], [0, 0.03]], { segments: 14 }));
}

const own = (key: string, draw: (b: MeshBuilder) => void): MeshData =>
  cached(`wreck-thing:${key}`, () => {
    const b = new MeshBuilder({ ink: `wreck-thing-${key}` });
    draw(b);
    return b.build();
  });
const net = (): MeshData => own('net', (b) => bundle(b, '#d9cba6', '#8a7a5e', '#e0842f'));

/** Its key (a drawing each), and the drawing. */
export function thingMesh(t: Thing): { key: string; mesh: MeshData } {
  if (t.kind === 'map') return { key: 'map', mesh: scrollMesh() };
  if (t.kind === 'gold') return { key: 'gold', mesh: own('gold', purse) };
  if (t.kind === 'chart') return { key: 'chart', mesh: own('chart', chart) };
  if (t.kind === 'rare') return { key: t.id, mesh: t.id === 'goldnet' ? own('goldnet', (b) => bundle(b, '#f4c84e', '#b57a16', '#fff0b0')) : rareMesh(t.id) };
  const id = t.id;
  const mesh =
    id === 'net' ? net()
    : id === 'copper' ? own('copper', copper)
    : id === 'ram' ? own('ram', ram)
    : id === 'topsails' ? own('topsails', (b) => sailShape(b, ['#fbf1dc', '#c8463a', '#fbf1dc']))
    : id === 'spear' ? spearMesh()
    : id === 'firework' ? rocketMesh()
    : gearMesh(id);
  return { key: id, mesh };
}

/** What lies on a wreck with something still in her: what the ship was, at a glance. About 1.6 across, its foot at the origin. */
export function loadMesh(ship: WreckShip): MeshData {
  return own(`load-${ship}`, (b) => {
    if (ship === 'fisher') {
      b.add(net(), place(0, 0, 0, 0, 1.1));
      b.with({ color: '#e0842f', pattern: PATTERN.none, ink: 'floats' }, () => {
        for (const [x, z] of [[0.85, 0.3], [0.8, -0.25], [-0.85, 0.1]] as const) ball(b, x, 0.14, z, 0.16, 0.16, 0.16, 10, 7);
      });
    } else if (ship === 'trader') {
      b.add(gearMesh('hold'), place(0, 0, 0, 0.3, 2.1));
    } else if (ship === 'warship') {
      b.add(gearMesh('heavy'), place(-0.6, 0, 0.2, 0.4, 1.3));
      b.at(compose(translation(0.45, 0.1, -0.5), rotationX(-0.32)), () => b.add(gearMesh('long'), place(0, 0, 0, 0, 1.1)));
    } else if (ship === 'whaler') {
      for (let i = 0; i < 5; i++) b.at(compose(translation(-0.5 + i * 0.25, 0, -0.1 + 0.1 * (i % 2)), compose(rotationY(i * 1.3), rotationX(-Math.PI / 2 + 0.22))), () => harpoon(b, 2, 0.055));
      b.with({ color: '#b39563', pattern: PATTERN.none, ink: 'coil' }, () => b.lathe([[0.45, 0], [0.5, 0.12], [0.45, 0.24], [0.2, 0.24], [0.16, 0.12], [0.2, 0]], { segments: 14 }));
    } else {
      b.add(chestShutMesh(), place(0, 0, 0, 0.25, 1));
      b.add(scrollMesh(), place(0.1, 1.06, 0.05, 0.7, 1.3));
    }
  });
}

/** The green light that stands over a wreck while she has the ghost lantern. */
export const ghostMesh = (): MeshData =>
  own('ghost', (b) => {
    b.setPattern(airborne(PATTERN.glow)).setColor('#8dffc0').setInk('ghost');
    b.lathe([[0.1, 0], [0.34, 0.5], [0.26, 3], [0.08, 6.5], [0, 7]], { segments: 10 });
  });
