// Old saves (Platform 37), run by tools/hunt-old-saves.mjs, in this build or in an older one kept beside it.
import '@/life/lights/towns/grow';
import { keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import { bootLights, runLights, type LightsBoot, type Shelf } from '@/app/lights';
import { resolveShape } from '@/resolve/index';
import { outerHash } from '@/world/big/relay';
import { setBuildGate } from '@/world/world';

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- (a save is read blind)
type Any = any;
export const NOW = 1_800_000_000_000;

const shelfOf = (rec?: unknown): Shelf & { rows: Map<string, Any> } => {
  const rows = new Map<string, Any>(rec ? [['main', rec]] : []);
  return { rows, get: async (id) => structuredClone(rows.get(id) ?? null), put: async (q) => (rows.set(q.id, structuredClone(q)), true) };
};

/** Plays a booted Empire by its rules for so many seconds, as the page's frames do, writes it, and gives the record. */
async function play(boot: LightsBoot, shelf: ReturnType<typeof shelfOf>, seconds: number, from: number): Promise<Any> {
  let now = from;
  const run = runLights(boot, boot.world, resolveShape(boot.world, boot.terrain), () => undefined, () => now);
  for (let t = 0; t < seconds; t += 0.25) {
    now += 250;
    run.frame(0.25);
  }
  run.flush();
  await new Promise((r) => setTimeout(r, 20));
  run.dispose();
  setBuildGate(null);
  return shelf.rows.get('main');
}

/** A save as this build writes it: a prepared scene, played a while. */
export async function make(scene: string, seed: number, seconds: number): Promise<Any> {
  const boot = (await bootLights(new URLSearchParams(`empire=new&seed=${seed}&ready=${scene}`), NOW))!;
  const shelf = shelfOf();
  Object.assign(boot, { keeps: true, fresh: false, shelf, save: 'main' });
  boot.state.outer = outerHash(boot.state.landing as number);
  return play(boot, shelf, seconds, NOW);
}

/** All of an opened Empire that can be laid beside another's. */
function told(b: LightsBoot): Any {
  const size = b.plan.size, base = ((b.state.empire as Any)?.baseSeq ?? Infinity) as number, laid = ((b.state.empire as Any)?.laid ?? []) as [number, number][];
  const hers = (seq: number): boolean => seq >= base && !laid.some(([a, z]) => seq >= a && seq < z);
  return {
    say: b.say, fresh: b.fresh, landing: b.state.landing, outer: b.state.outer,
    height: b.terrain.height, material: b.terrain.material, shelf: b.terrain.shelf,
    blocks: new Map([...b.world.blocks].map(([c, q]) => [c, JSON.stringify([q.kind, q.color, q.rot, q.seq, q.style ?? 0, q.ruin ?? 0, q.front ?? 0])])),
    floors: b.world.floors, edges: b.world.edges, land: b.world.terrainEdits ?? new Map(),
    hers: new Map([...b.world.blocks].filter(([, q]) => hers(q.seq)).map(([c, q]) => [c, `${q.kind} on ${b.terrain.height[keyX(c as CellKey) + keyZ(c as CellKey) * size]} at ${keyY(c as CellKey)}${q.ruin ? ' ruin' : ''}`])),
    empire: b.state.empire, voyage: b.state.voyage, plan: JSON.parse(JSON.stringify({ ...b.plan, size })), seen: b.seen,
  };
}

/** The record opened by this build. */
export async function open(rec: Any): Promise<Any> {
  return told((await bootLights(new URLSearchParams('empire=1'), NOW + 60_000, async () => shelfOf(rec)))!);
}

/** Opened, played, saved, and that twice over: what stood before and after. */
export async function again(rec: Any, seconds: number): Promise<{ told: Any[]; kept: string[] }> {
  const shelf = shelfOf(rec), out: Any[] = [];
  for (let i = 0; i < 3; i++) {
    const boot = (await bootLights(new URLSearchParams('empire=1'), NOW + (i + 1) * 600_000, async () => shelf))!;
    out.push(structuredClone(told(boot)));
    if (i < 2) await play(boot, shelf, seconds, NOW + (i + 1) * 600_000);
  }
  return { told: out, kept: [...shelf.rows.keys()] };
}
