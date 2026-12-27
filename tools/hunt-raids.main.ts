// Raids on new games (Platform 37), run by tools/hunt-raids.mjs, no browser: an earning town on many starts, every kind of attack
// from the sea sent at it, and a landing planned from all round. Does a ship lie or sail on land, never arrive, or never go?
import '@/life/lights/towns/grow';
import { bootLights, runLights } from '@/app/lights';
import { contentOf } from '@/empire/lights/shared/content';
import { builtOnWater, depthIn } from '@/empire/voyage/solid';
import { solidOf } from '@/empire/voyage/voyage';
import townAttack, { SHIPS, type AttackKind } from '@/life/lights/fighting/town-attack/town-attack.rules';
import { inPlanBox, ownShore, treasuryOf } from '@/life/lights/raid/raid.system';
import { wreckColumns } from '@/life/lights/raid/moored';
import { clearOfWrecks } from '@/life/lights/raid/voyage';
import { planRaid, raidField } from '@/life/raid/site';
import { keyX, keyZ } from '@/core/grid';
import { resolveDressing, resolveShape } from '@/resolve/index';
import { walksOf } from '@/resolve/walks';
import { setBuildGate } from '@/world/world';

const NOW = 1_800_000_000_000;

export async function raids(seed: number, scene: string, log: (l: string) => void): Promise<void> {
  const boot = (await bootLights(new URLSearchParams(`empire=new&seed=${seed}&ready=${scene}`), NOW))!, size = boot.plan.size, height = boot.terrain.height;
  const shape = resolveShape(boot.world, boot.terrain), dressing = resolveDressing(shape);
  let now = NOW;
  const run = runLights(boot, boot.world, shape, () => undefined, () => now), e = run.empire;
  run.dressed(boot.world, shape, dressing);
  const { solid } = solidOf(size, height, builtOnWater(boot.world.blocks.keys(), height, size, boot.world.blocks), boot.plan.finds.filter((f) => f.kind === 'wreck'), seed);
  const step = (s: number, each: () => boolean): number => { let t = 0; for (; t < s; t += 0.1) { now += 100; run.frame(0.1); if (!each()) break; } return t; };
  step(2, () => true);
  const A = contentOf(e, townAttack)!;
  for (const kind of ['shelling', 'night', 'siege'] as AttackKind[]) {
    // (One the rules began by themselves is let run out first.)
    step(600, () => e.raiding !== null || A.now !== null);
    if (!A.come(kind, 1, { had: 4 })) { log(`BAD  ${kind}: refused`); continue; }
    const deep = new Map<string, string>(), modes = new Map<string, Set<string>>(), nearest = new Map<string, number>();
    let most = 0;
    const took = step(700, () => {
      const a = A.now;
      if (!a) return false;
      most = Math.max(most, a.ships.length);
      for (const s of a.ships) {
        if (!modes.has(s.id)) modes.set(s.id, new Set());
        modes.get(s.id)!.add(s.mode);
        nearest.set(s.id, Math.min(nearest.get(s.id) ?? Infinity, Math.hypot(s.at.x - s.x, s.at.z - s.z)));
        const d = s.mode === 'sunk' ? 0 : depthIn(solid, { x: s.x, z: s.z, heading: s.heading, long: SHIPS[s.kind].long, beam: SHIPS[s.kind].beam });
        if (d > 0.35 && !deep.has(s.id)) deep.set(s.id, `${s.kind} ${d.toFixed(1)} in, ${s.mode} at ${s.x.toFixed(0)},${s.z.toFixed(0)}`);
      }
      return true;
    });
    const never = [...modes].filter(([, m]) => !m.has('fires') && !m.has('sunk') && !m.has('runs')).map(([id]) => `${id} came within ${nearest.get(id)!.toFixed(0)}, ${[...modes.get(id)!].join('>')}`);
    log(`${deep.size || never.length || took >= 699 ? 'BAD ' : 'ok  '}${kind}: ${most} ships, ${took.toFixed(0)} s${took >= 699 ? ' NEVER OVER' : ''}${deep.size ? `; on land: ${[...deep.values()].join(' ; ')}` : ''}${never.length ? `; never fired: ${never.join(' ; ')}` : ''}`);
  }
  // ── a landing: where it beaches, and its way in from twelve bearings ──
  const nav = walksOf(dressing), t = treasuryOf(e, shape), at = t === null ? null : { x: keyX(t) + 0.5, z: keyZ(t) + 0.5 }, c = at ?? boot.plan.landing.fire;
  const landOk = ownShore((x, z) => run.field.clear(x, z));
  inPlanBox(c, () => {
    const ask = { kind: 'landing', reachable: true, landOk } as const, site = planRaid(shape, nav, seed, { ...ask, near: at }) ?? planRaid(shape, nav, seed, ask);
    if (!site?.beached) return log('BAD  landing: no beach a longship can reach');
    const none: string[] = [], land: string[] = [];
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2, from = { x: c.x + Math.sin(a) * 60, z: c.z + Math.cos(a) * 60 }, way = clearOfWrecks(site, (more) => raidField(shape, more), wreckColumns(shape, boot.plan.finds, c.x, c.z), from, 60);
      if (way.site === site) { none.push(`${k * 30}`); continue; }
      const w = way.site.voyage.arrive;
      let worst = 0; const what = new Set<string>();
      w.points.forEach(([x, z], i) => { const q = w.points[i + 1]; if (!q) return; for (let j = 0; j < 4; j++) { const px = x + ((q[0] - x) * j) / 4, pz = z + ((q[1] - z) * j) / 4; if (solid(px, pz)) { worst++; what.add(`${Math.floor(px)},${Math.floor(pz)} high ${height[Math.floor(px) + Math.floor(pz) * size]}${boot.plan.finds.some((f) => f.kind === "wreck" && Math.hypot(f.x - px, f.z - pz) < 5) ? " by a wreck" : ""}`); } } });
      if (worst) land.push(`${k * 30}: ${[...what].join(" ")}`);
    }
    log(`${none.length || land.length ? 'BAD ' : 'ok  '}landing at ${site.beached.x.toFixed(0)},${site.beached.z.toFixed(0)}, ${at ? Math.hypot(site.beached.x - at.x, site.beached.z - at.z).toFixed(0) : '?'} from the gold${none.length ? `; no way in from ${none.join()}` : ''}${land.length ? `; over land from ${land.join(' ; ')}` : ''}`);
  });
  run.dispose();
  setBuildGate(null);
}
