// The lights' rules (docs/studio/areas/lighthouses.md, "Lights worth winning"; order 10). Owner: Lighthouses.
//
//   win a place, light its light, get its power; enough lights wake the Great Lighthouse
//
// The world places the lights (src/world/big/lighthouses.ts); the shell hands over those that stand
// (`setLighthouses`, ./goals.ts `standingLights`; not saved: the world gives them back). Each is lit (relit, or a fort
// whose nation is beaten), contested (its taking begun, `s.chain.begun`) or dead. Lighting is free. A light may be lit
// once its place is won (`placeWon`: its claim's `won`, ./claim.ts; nobody's claim, reaching it is enough); the Great
// one once it is awake (`lightsLit`: LIGHTS.wake wonders lit, any of them). Lit, its power is hers (./powers.ts).
//
// The goal (`lighthouseNext`): Firstlight, then the nearest of the near sea's still dark, then the nearest wonder's
// dark, each kept till it is lit (`s.chain.goal`), then, once it is awake, the Great one. Awake, it is the goal at once, whatever wonders are dark.
//
// With no lights handed over (a test's finds), every find of kind beacon is one: 'beacon' is 1, 'beacon-<n>' is n,
// 'great' the Great one, and any other takes the next free number in the order given.

import { greatLighthouseReach } from '../../light';
import type { Light } from '../../light';
import type { Empire, LighthousePlace, NationId, RelightBlock } from '../../lights-api';
import { atHelmOf } from '../fighting/foes';
import type { Ctx } from '../shared/context';
import { beaconLight } from '../shared/light';
import { LIT_WATER } from '../sea/tuning';
import type { LighthouseClaim, LighthouseHandle } from './claim';
import { stepOf, wonderSlotOf } from './goals';
import { powerOf } from './powers';
import { GREAT, LIGHTS, NEAR } from './tuning';

/** The claims made in this empire, by number (made by content in install, read by the lights' calls). */
const claimsOf = new WeakMap<Ctx, Map<number, LighthouseClaim>>();
const claims = (ctx: Ctx): Map<number, LighthouseClaim> => {
  let m = claimsOf.get(ctx);
  if (!m) claimsOf.set(ctx, (m = new Map()));
  return m;
};

/** The number an id says by itself (`beacon` 1, `beacon-4` 4, `great` 11), or null. */
const numberIn = (id: string): number | null => (id === 'beacon' ? 1 : id === GREAT.id ? GREAT.n : /^beacon-\d+$/.test(id) ? Number(id.slice(7)) : null);

/** A wonder's light's reach (columns), from its foot: the whole wonder. */
export function wonderReach(id: string): number | null {
  const slot = wonderSlotOf(id);
  return slot ? Math.ceil(slot.across * LIGHTS.wonder) : null;
}

export function installLighthouses(ctx: Ctx): void {
  const s = ctx.s;
  let placed: LighthousePlace[] | null = null;

  /** The lights, by number: those handed over, else the beacon finds. */
  function lighthouseList(): readonly LighthousePlace[] {
    if (placed) return placed;
    const beacons = [...ctx.findsById.values()].filter((f) => f.kind === 'beacon');
    const taken = new Set(beacons.map((f) => numberIn(f.id)).filter((n): n is number => n !== null));
    let next = 1;
    const out = beacons.map((f): LighthousePlace => {
      let n = numberIn(f.id);
      if (n === null) {
        while (taken.has(next) || next === GREAT.n) next++;
        taken.add(next);
        n = next;
      }
      return { n, id: f.id, x: f.x, z: f.z, kind: n === GREAT.n ? 'great' : 'headland', off: { x: f.x, z: f.z } };
    });
    return out.sort((a, b) => a.n - b.n);
  }
  /** The world's lights; an empty list (an older plan) leaves the beacon finds. */
  function setLighthouseList(list: readonly LighthousePlace[]): void {
    placed = !list.length ? null : list.map((l) => ({ n: l.n, id: l.id, x: l.x, z: l.z, kind: l.kind, off: { x: l.off.x, z: l.off.z } })).sort((a, b) => a.n - b.n);
  }
  const placeOf = (id: string): LighthousePlace | null => lighthouseList().find((l) => l.id === id) ?? null;

  /** Lit: relit, or a fort whose nation is beaten. */
  function lighthouseLit(id: string): boolean {
    if (s.relit.some((r) => r.id === id)) return true;
    const l = placeOf(id);
    return !!l && l.kind === 'fort' && !!s.nations[l.id.replace(/^fort:/, '') as NationId]?.beaten;
  }
  /** How far the Great Lighthouse's waking has come. A chart with no wonders (an old world's): the near sea's lights wake it. */
  function lightsLit(): { lit: number; need: number; awake: boolean } {
    const all = lighthouseList();
    const wonders = all.filter((l) => stepOf(l) === 'wonder');
    const of = wonders.length ? wonders : all.filter((l) => stepOf(l) === 'near');
    const need = Math.min(LIGHTS.wake, of.length);
    const lit = of.filter((l) => lighthouseLit(l.id)).length;
    return { lit, need, awake: lighthouseLit(GREAT.id) || lit >= need };
  }
  function lighthouseNext(): LighthousePlace | null {
    const dark = lighthouseList().filter((l) => stepOf(l) !== null && !lighthouseLit(l.id));
    const great = dark.find((l) => stepOf(l) === 'great');
    if (great && lightsLit().awake) return great;
    const near = dark.filter((l) => stepOf(l) === 'near');
    const first = near.find((l) => l.n === 1);
    if (first) return first;
    const of = near.length ? near : dark.filter((l) => stepOf(l) === 'wonder');
    const from = atHelmOf(ctx) ?? (s.fire.x !== null && s.fire.z !== null ? { x: s.fire.x, z: s.fire.z } : null);
    if (!from || !of.length) return of[0] ?? null;
    const far = (l: LighthousePlace): number => Math.hypot(l.x - from.x, l.z - from.z);
    // (Home 41, Derek: "the mission keeps the lighthouse she set out for") The one named stays named till it is lit.
    const now = of.find((l) => l.id === s.chain.goal) ?? of.reduce((a, b) => (far(b) < far(a) ? b : a));
    if (placed) s.chain.goal = now.id;
    return now;
  }
  const claimed = claims(ctx);
  /** Is this place won? By a light's id, or a wonder's own (`colossus`). A light nobody claims is won by reaching it. */
  function placeWon(id: string): boolean {
    const l = placeOf(id) ?? placeOf(`wonder-${id}`);
    if (!l) return false;
    if (lighthouseLit(l.id)) return true;
    if (l.kind === 'fort') return false;
    // (Fighting 52) The Great one: awake, and its own battle won (src/life/lights/fighting/last-battle claims it).
    if (stepOf(l) === 'great') return lightsLit().awake && (claimed.get(l.n)?.won?.() ?? true);
    return claimed.get(l.n)?.won?.() ?? true;
  }
  /** Why a light cannot be lit now, or null: the Great one asleep, or its place still held. */
  function relightBlock(id: string): RelightBlock | null {
    const l = placeOf(id);
    if (!l || placeWon(l.id)) return null;
    return stepOf(l) === 'great' && !lightsLit().awake ? 'asleep' : 'held';
  }
  /** A lit light's great light and lit water: the Great one's clear the whole map, a wonder's the whole wonder. Asked at boot, before the lights are handed over: the id says enough. */
  function lighthouseReach(id: string): { light: number; water: number } | null {
    if (id === GREAT.id || placeOf(id)?.n === GREAT.n) return { light: greatLighthouseReach(LIGHTS.map), water: Math.ceil(Math.hypot(LIGHTS.map, LIGHTS.map)) };
    const wonder = wonderReach(id);
    if (wonder) return { light: wonder, water: wonder };
    const n = placeOf(id)?.n ?? numberIn(id);
    return n !== null && NEAR.includes(n) ? { light: LIGHTS.near, water: LIT_WATER } : null;
  }

  function begin(id: string): void {
    if (lighthouseLit(id) || s.chain.begun.includes(id)) return;
    s.chain.begun.push(id);
    ctx.emit('changed', null);
  }
  /** Lights it (whoever asks has asked `relightBlock` first): its great light, its power, its claim's gift, once. */
  function lightUp(id: string): Light | null {
    const l = placeOf(id);
    const at = l ?? ctx.findsById.get(id);
    if (!at || s.relit.some((r) => r.id === id)) return null;
    s.relit.push({ id, x: at.x, z: at.z });
    const reach = lighthouseReach(id)?.light;
    const light = reach === undefined ? beaconLight(id, at.x, at.z) : { ...beaconLight(id, at.x, at.z), reach };
    ctx.emit('relit', { id, light });
    if (l) claimed.get(l.n)?.gift?.();
    ctx.afterFind();
    return light;
  }
  function claimLighthouse(claim: LighthouseClaim): LighthouseHandle {
    const other = claimed.get(claim.n);
    if (other) throw new Error(`two lighthouses claim number ${claim.n}: '${other.name}' and '${claim.name}'`);
    claimed.set(claim.n, claim);
    const mine = (): LighthousePlace | undefined => lighthouseList().find((l) => l.n === claim.n);
    return {
      get place() {
        const l = mine();
        return l ? { ...l, off: { ...l.off } } : null;
      },
      state() {
        const l = mine();
        return !l ? 'dead' : lighthouseLit(l.id) ? 'lit' : s.chain.begun.includes(l.id) ? 'contested' : 'dead';
      },
      begin() {
        const l = mine();
        if (l) begin(l.id);
      },
    };
  }
  Object.assign(ctx, { lighthouseList, setLighthouseList, lighthouseLit, lighthouseNext, lighthouseReach, claimLighthouse, relightBlock, placeWon, lightsLit, lightUp });
}

export function lighthousesApi(ctx: Ctx): Partial<Empire> {
  const s = ctx.s;
  const stateOf = (id: string): 'lit' | 'contested' | 'dead' => (ctx.lighthouseLit(id) ? 'lit' : s.chain.begun.includes(id) ? 'contested' : 'dead');
  return {
    setLighthouses(list) {
      ctx.setLighthouseList(list);
    },
    lighthouses() {
      return ctx.lighthouseList().map((l) => ({ ...l, off: { ...l.off }, state: stateOf(l.id), step: stepOf(l) }));
    },
    nextLighthouse() {
      const n = ctx.lighthouseNext();
      return n ? { id: n.id, x: n.x, z: n.z } : null;
    },
    lightsLit() {
      return ctx.lightsLit();
    },
    placeWon(id) {
      return ctx.placeWon(id);
    },
    relightBlock(id) {
      return ctx.relightBlock(id);
    },
    lightPower(p) {
      return powerOf(s, p);
    },
  };
}
