// The big ships' drawings (L38–L41): sound meshes, no doubled faces, a sane
// number of triangles (the galleon is the showpiece; there is at most one),
// and every look draws.

import { describe, expect, test } from 'vitest';
import { findDuplicateFaces, inkGroups, validateMesh } from '@/gen/checks';
import { allParts } from '@/gen/discover';
import { triangleCount } from '@/gen/mesh';
import { isBoat } from '@/empire/lights/sea/boats';
import type { Actor } from '@/resolve/plan';
import { resolveTown } from '@/resolve/index';
import { flatTerrain, TownBuilder } from '@/scenario';
import { emptyWorld } from '@/world/world';
import { MeshBuilder } from '@/gen/mesh';
import { canvasOfDye } from './empire/canvas';
import { EMPIRE_STYLE } from './empire/style';
import { boardingIronMesh, flagshipMesh, harpoonGunMesh, harpoonMesh, skull, winchMesh } from './harpooner';
import { GREY_LOOK, HARPOONER_LOOK, IRON_LOOK, ironFunnels, RED_LOOK, rigOf, SHIP_KINDS, shipIndex } from './rig';

const terrain = flatTerrain(5);
const plan = resolveTown(new TownBuilder(emptyWorld(5), terrain).world, terrain).shape;
const parts = allParts();
const draw = (type: string, variant: string | undefined, params: Record<string, number>) =>
  parts.actor({ id: `${type}@test:${variant ?? ''}:${JSON.stringify(params)}`, type, variant, params, at: null, rule: 'test', hash: 1 } as Actor, { plan }).mesh;

const BUDGET: Record<string, number> = { galleon: 4500, cog: 2800, galley: 3000, barge: 2400, freighter: 4000, pathfinder: 2800, frigate: 4500, ironclad: 9000, bellship: 7000, isleship: 7000, greenship: 8500, sloop: 1800, catamaran: 2400, explorer: 3000, smack: 4400, whaler: 1600, steamer: 2400, towboat: 2600, salvager: 2200, fireship: 2800, submersible: 2800 };

describe('big ship drawings', () => {
  test.each(SHIP_KINDS.map((k) => [k]))('%s: sound, no doubled faces, in budget, for several looks', (kind) => {
    for (const look of [0, 1, 7, 23]) {
      const mesh = draw(kind, undefined, { look });
      expect(validateMesh(mesh)).toEqual([]);
      expect(findDuplicateFaces(mesh)).toBe(0);
      expect(triangleCount(mesh)).toBeLessThan(BUDGET[kind]!);
      expect(inkGroups(mesh).size).toBeGreaterThan(6);
    }
  });

  test('(Fighting 15) the Grey Court’s frigate and ship of the line draw, whole and with masts shot away, their sails too', () => {
    for (const look of [GREY_LOOK.frigate, GREY_LOOK.line]) {
      for (const lost of [0, 4, 5]) {
        const mesh = draw('frigate', undefined, { look, lost });
        expect(validateMesh(mesh)).toEqual([]);
        expect(findDuplicateFaces(mesh)).toBe(0);
        expect(triangleCount(mesh)).toBeLessThan(BUDGET.frigate! + 1500);
      }
      rigOf('frigate', look).sails.forEach((_, i) => expect(validateMesh(draw('ship-sail', 'cloth', { ship: shipIndex('frigate'), sail: i, look, side: 1 }))).toEqual([]));
    }
    expect(rigOf('frigate', GREY_LOOK.line).spec.length).toBeGreaterThan(rigOf('frigate', GREY_LOOK.frigate).spec.length);
  });

  test('(Fighting 16) the Red Sails’ brig draws, whole and with its mainmast shot away, its sails too: two masts, shorter than her frigate', () => {
    const look = RED_LOOK.brig;
    for (const lost of [0, 2]) {
      const mesh = draw('frigate', undefined, { look, lost });
      expect(validateMesh(mesh)).toEqual([]);
      expect(findDuplicateFaces(mesh)).toBe(0);
      expect(triangleCount(mesh)).toBeLessThan(BUDGET.frigate!);
    }
    const rig = rigOf('frigate', look);
    rig.sails.forEach((s, i) => {
      for (const side of s.kind === 'lateen' ? [1, -1] : [1]) expect(validateMesh(draw('ship-sail', 'cloth', { ship: shipIndex('frigate'), sail: i, look, side }))).toEqual([]);
      expect(validateMesh(draw('ship-sail', 'yard', { ship: shipIndex('frigate'), sail: i, look }))).toEqual([]);
    });
    expect(rig.masts).toHaveLength(2);
    expect(rig.spec.length).toBeLessThan(rigOf('frigate', 0).spec.length);
  });

  test('(World 13b) the Iron Fleet’s ironclad and turret ship draw, whole and with masts shot away, their sails too; their hulls on the water are World 13’s', () => {
    for (const [look, losts] of [[IRON_LOOK.ironclad, [0, 2, 3]], [IRON_LOOK.turret, [0, 1]]] as const) {
      for (const lost of losts) {
        const mesh = draw('frigate', undefined, { look, lost });
        expect(validateMesh(mesh)).toEqual([]);
        expect(findDuplicateFaces(mesh)).toBe(0);
        // (Riveted plate, a battery or turrets, funnels, boats: the richest hulls afloat, and at most eight of them.)
        expect(triangleCount(mesh)).toBeLessThan(16000);
        expect(inkGroups(mesh).size).toBeGreaterThan(30);
      }
      const rig = rigOf('frigate', look);
      rig.sails.forEach((s, i) => {
        for (const side of s.kind === 'lateen' ? [1, -1] : [1]) expect(validateMesh(draw('ship-sail', 'cloth', { ship: shipIndex('frigate'), sail: i, look, side }))).toEqual([]);
        expect(validateMesh(draw('ship-sail', 'yard', { ship: shipIndex('frigate'), sail: i, look }))).toEqual([]);
      });
      // A funnel's top stands over her deck, abaft its foot (it is raked).
      for (const [, y] of ironFunnels(look)) expect(y).toBeGreaterThan(rig.spec.rail(0.5) + 1.2);
    }
    // The rules' hulls (her length on the water, her beam) are as World 13 laid them.
    const clad = rigOf('frigate', IRON_LOOK.ironclad), turret = rigOf('frigate', IRON_LOOK.turret);
    expect(clad.bow - clad.stern).toBeCloseTo(6.9 - 0.06 * 0.7 - 0.22 * 0.66 + 0.5, 6);
    expect(turret.bow - turret.stern).toBeCloseTo(5.7 - 0.06 * 0.6 - 0.22 * 0.56 + 0.45, 6);
    expect([clad.halfBeam, turret.halfBeam]).toEqual([1.95 / 2, 1.72 / 2]);
  });

  test('(Fighting 27) the Harpooners’ hunter draws, whole and with masts shot away, its sails, its gun, its winch and its irons too: tall, and clear where the winch stands', () => {
    const look = HARPOONER_LOOK;
    for (const lost of [0, 1, 2]) {
      const mesh = draw('frigate', undefined, { look, lost });
      expect(validateMesh(mesh)).toEqual([]);
      expect(findDuplicateFaces(mesh)).toBe(0);
      expect(triangleCount(mesh)).toBeLessThan(9000);
    }
    const rig = rigOf('frigate', look);
    rig.sails.forEach((s, i) => {
      for (const side of s.kind === 'lateen' ? [1, -1] : [1]) expect(validateMesh(draw('ship-sail', 'cloth', { ship: shipIndex('frigate'), sail: i, look, side }))).toEqual([]);
      expect(validateMesh(draw('ship-sail', 'yard', { ship: shipIndex('frigate'), sail: i, look }))).toEqual([]);
    });
    const head = new MeshBuilder({ ink: 'skull' });
    skull(head, 0.5);
    for (const m of [head.build(), harpoonGunMesh(true), harpoonGunMesh(false), harpoonMesh(1.35), winchMesh(false), winchMesh(true), boardingIronMesh()]) {
      expect(validateMesh(m)).toEqual([]);
      expect(findDuplicateFaces(m)).toBe(0);
    }
    // (27b) It stands over the ships it hunts: its rail higher than a frigate's fore and aft, its masts as tall.
    const hers = rigOf('frigate', 0);
    for (const t of [0.02, 0.5, 0.98]) expect(rig.spec.rail(t)).toBeGreaterThan(hers.spec.rail(t) * 0.95);
    expect(validateMesh(flagshipMesh(rig.hull))).toEqual([]);
    expect(rig.masts.every((m) => Math.abs(m.z - rig.hull.z(0.47, 0.4)) > 0.7)).toBe(true);
  });

  // (Sea 43) The Boatyard's boats' sails are cut their own way, and took no dye: a dyed sloop's stayed striped.
  test('a sail colour from the Shop shows on every boat of the Boatyard that has a sail', () => {
    const red = canvasOfDye(1);
    for (const kind of SHIP_KINDS.filter(isBoat)) rigOf(kind, 0).sails.forEach((s, i) => {
      const cloth = (canvas: number) => draw('ship-sail', 'cloth', { ship: shipIndex(kind), sail: i, look: 0, style: EMPIRE_STYLE.hers, side: 1, canvas });
      expect([...cloth(red).color], `${kind} ${i}`).not.toEqual([...cloth(0).color]);
      expect(validateMesh(cloth(red))).toEqual([]);
    });
  });

  test('every sail of every ship draws, furled and set; flags, oars, plank and goods draw', () => {
    let total = 0;
    const byKind: Record<string, number> = {};
    for (const kind of SHIP_KINDS) {
      const before = total;
      const rig = rigOf(kind, 3);
      rig.sails.forEach((s, i) => {
        for (const variant of ['yard', 'cloth']) {
          for (const side of s.kind === 'lateen' && variant === 'cloth' ? [1, -1] : [1]) {
            const mesh = draw('ship-sail', variant, { ship: shipIndex(kind), sail: i, look: 3, side });
            expect(validateMesh(mesh)).toEqual([]);
            expect(triangleCount(mesh)).toBeGreaterThan(0);
            total += triangleCount(mesh);
          }
        }
      });
      byKind[kind] = total - before;
      // (Sea 43) A boat of the Boatyard's cloth is cut in panels and bends: counted on its own.
      if (isBoat(kind)) total = before;
    }
    for (const kind of SHIP_KINDS.filter(isBoat)) expect(byKind[kind], kind).toBeLessThan(2000);
    // (Sea 40: one kind more, the ironclad: was 4000. Fighting 31: the wonders' three.)
    expect(total).toBeLessThan(5600);
    for (const [type, variant, params] of [
      ['ship-flag', 'pennant', { look: 1, length: 1.7 }],
      ['ship-flag', 'ensign', { look: 2, length: 0.6 }],
      ['ship-oars', undefined, { side: 1, look: 0 }],
      ['ship-oars', undefined, { side: -1, look: 0 }],
      ['gangplank', undefined, { length: 1.2 }],
      ['ship-goods', 'crate', { look: 1 }],
      ['ship-goods', 'barrel', { look: 1 }],
      ['ship-goods', 'sack', { look: 1 }],
    ] as const) {
      const mesh = draw(type, variant, params);
      expect(validateMesh(mesh), `${type}/${variant}`).toEqual([]);
      expect(findDuplicateFaces(mesh), `${type}/${variant}`).toBe(0);
    }
  });
});
