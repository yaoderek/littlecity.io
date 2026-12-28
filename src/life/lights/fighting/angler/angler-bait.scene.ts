// `?empire=new&ready=angler-bait` (Fighting 50): a small light nobody has claimed, off her bow, in the evening.
//
// `atSea` is every Angler scene's (./angler.scene.ts, ./angler-late.scene.ts).
import { defineScene, type SceneKit } from '@/app/ready/scene';
import { contentOf } from '@/empire/lights/shared/content';
import { EMPIRE_SIZE } from '@/world/big/empire-world';
import { helmScene } from '../foes/grey-navy/grey-patrol.scene';
import angler, { type Prep, type Shape } from './angler.rules';

/** About where, and how much open water there is to be round it: it is laid in the wild sea, never by a shore. */
export const ANGLER_SCENE = { at: { x: 636, z: 750 }, bow: { x: -14, z: 28 }, open: 48, within: 120 } as const;

/** The nearest spot to `at` with no land within `open` columns (else the most open there is). */
function openSea(kit: SceneKit): { x: number; z: number } {
  const h = kit.st.g.terrain.height, { at, open, within } = ANGLER_SCENE;
  const room = (x: number, z: number): number => {
    for (let r = 0; r <= open; r += 4) for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2, px = Math.round(x + r * Math.sin(a)), pz = Math.round(z + r * Math.cos(a));
      if (px < 0 || pz < 0 || px >= EMPIRE_SIZE || pz >= EMPIRE_SIZE || h[px + pz * EMPIRE_SIZE]) return r;
    }
    return open + 1;
  };
  let best: { x: number; z: number; r: number } = { x: at.x, z: at.z, r: room(at.x, at.z) };
  for (let r = 4; r <= within && best.r <= open; r += 4) for (let i = 0, n = Math.ceil(r * 1.5); i < n; i++) {
    const a = (i / n) * Math.PI * 2, x = Math.round(at.x + r * Math.sin(a)), z = Math.round(at.z + r * Math.cos(a)), q = room(x, z);
    if (q > best.r) best = { x, z, r: q };
  }
  return best;
}

/** Her frigate at the helm there, a galleon and a second frigate with her; `prep` as ./angler.rules.ts's `prepare`. */
export function atSea(kit: SceneKit, prep: Prep, shape?: Shape): SceneKit['look'] {
  const s = kit.st.e.snapshot() as Record<string, unknown> & { content?: Record<string, unknown> };
  s.content = { ...s.content, kraken: { ...(s.content?.kraken as object | undefined), warned: true } };
  kit.st.e = kit.st.fresh(s);
  kit.st.look();
  const at = openSea(kit), { bow } = ANGLER_SCENE;
  const r = helmScene(kit, 'angler', ['frigate', 'galleon', 'frigate'], at, { x: at.x + bow.x, z: at.z + bow.z }, { hull: 2, guns: 2, sails: 1 });
  if (!r) return kit.look;
  contentOf(kit.st.e, angler)?.prepare(prep, shape);
  // (Out here with three ships she has long set sail: her Missions hold nothing back.)
  const guide = kit.state.guide as { taught?: string[] } | undefined;
  kit.state.guide = { v: 1, off: false, ...guide, taught: [...new Set([...(guide?.taught ?? []), 'set-sail'])] };
  return r.look;
}

export default defineScene({
  id: 'angler-bait',
  name: 'A light nobody has claimed',
  sees: 'At the helm of her frigate, a galleon and a frigate with her. Off her bow on a little rock stands a small lighthouse, lit, crates and gold afloat round it; it is on the map, and in the Missions with its gold. Pick the gold up, fire at it, run into it: it is a lighthouse on a rock. The word is on it a few seconds off: press E.',
  from: 'voyage',
  make: (kit) => atSea(kit, 'bait'),
  up: (lc) => void lc.sea?.takeHelm(),
});
