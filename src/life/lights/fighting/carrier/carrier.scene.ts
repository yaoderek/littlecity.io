// `?empire=new&ready=carrier-sheet` (Look 10, for Fighting 48) Her aircraft carrier for looking at: a drawing only, lying off her
// frigate's bow with a glider, two biplanes and a moored blimp on it. `__carrier(course)` turns her (degrees from hers).
// Owner: Look, until Fighting's own scene flies from her.

import { defineScene } from '@/app/ready/scene';
import type { Mat4 } from '@/core/mat4';
import { SEA_Y } from '@/core/grid';
import { directionOf } from '@/empire/voyage/sailing';
import type { InstanceHandle, LifeStage } from '@/life/api';
import { fly, mulInto } from '@/life/motion/pose';
import { carrierMesh } from '@/parts/actors/ships/carrier/carrier';
import { CARRIER } from '@/parts/actors/ships/carrier/plan';
import { planeMesh, PLANES, propMesh, type PlaneKind } from '@/parts/lights/planes/planes';
import { helmScene } from '../foes/grey-navy/grey-patrol.scene';

type Page = { __lc?: { view: { stage: LifeStage } }; __carrier?: (course: number, ahead?: number) => void };
let from = { x: 0, z: 0, heading: 0 };

function show(her: { x: number; z: number; heading: number }): void {
  const page = globalThis as Page, stage = page.__lc!.view.stage, [fx, fz] = directionOf(her.heading), mat = (): Mat4 => new Array<number>(16).fill(0);
  let was: InstanceHandle[] = [];
  page.__carrier = (course, ahead = 15) => {
    for (const h of was) h.release();
    was = [];
    const yaw = Math.atan2(fx, fz) - (course * Math.PI) / 180, m = mat(), put = (mesh: ReturnType<typeof carrierMesh>, at: Mat4): void => {
      const h = stage.spawnMesh(mesh, at);
      was.push(h);
    };
    fly(her.x + fx * ahead, SEA_Y, her.z + fz * ahead, yaw, 0, 0, 1, m);
    put(carrierMesh(), m);
    const plane = (kind: PlaneKind, x: number, y: number, z: number, turn: number): void => {
      const p = mulInto(mat(), m, fly(x, y, z, turn, 0, 0, 1, mat()));
      put(planeMesh(kind), p);
      for (const q of PLANES[kind].props) put(propMesh(kind), mulInto(mat(), p, fly(q.at[0], q.at[1], q.at[2], 0, 0, 0, 1, mat())));
    };
    const [sx, sy, sz] = CARRIER.start, stands = (k: PlaneKind): number => PLANES[k].stands;
    plane('biplane', sx, sy + stands('biplane'), sz, 0);
    plane('glider', CARRIER.parked[0]!.at[0], sy + stands('glider'), CARRIER.parked[0]!.at[2], CARRIER.parked[0]!.yaw);
    plane('biplane', CARRIER.parked[2]!.at[0], sy + stands('biplane'), CARRIER.parked[2]!.at[2], CARRIER.parked[2]!.yaw);
    const [bx, by, bz] = CARRIER.mooring;
    plane('blimp', bx, by - 0.9, bz - PLANES.blimp.nose - 0.05, 0);
  };
  page.__carrier(-105);
}

export default defineScene({
  id: 'carrier-sheet',
  name: 'Her aircraft carrier',
  sees: 'At the helm of her frigate on open water, her own aircraft carrier lying ahead: a planked deck, a glider and two biplanes on it, a blimp at its mast. A drawing only.',
  from: 'voyage',
  make(kit) {
    const r = helmScene(kit, 'carrier-sheet', ['frigate'], { x: 508, z: 566 }, { x: 486, z: 610 }, { hull: 0, guns: 0, sails: 0 });
    if (!r) return kit.look;
    from = r.her;
    return r.look;
  },
  up(lc) {
    lc.sea?.takeHelm();
    show(from);
  },
});
