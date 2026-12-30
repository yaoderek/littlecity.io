// The enemy's guns at her planes (Fighting 49). Pure. Owner: Fighting. Seen and heard: ./guns.show.ts.
//
//   laid     a gun that has her in reach is laid on where she will be if she flies on as she does: her speed, her climb and
//            part of her turn (all of it, once she has gone round and round), over the shell's own way to her. That spot is marked with a ring from this moment (`Round`).
//   fired    its shell goes to the ring in a straight line and bursts there, on time. It does not follow her: from the ring's
//            first moment it is hers to be elsewhere.
//   burst    harm by nearness: a whole hit close by, less farther off, only a shove at the edge.
//
// Guns fire by turns, a rhythm and not a hail. A small craft fires single shells and lays them badly; a warship three, a fort a
// curtain of five with room between. The first of each place is laid wide, so that she knows of it.

import { SEA_Y } from '@/core/grid';
import type { PlaneKind } from '@/parts/lights/planes/planes';
import type { Plane } from './fly';

/** (Fighting 52) `flak`: a tower built for nothing else (the last ring's three): it owns its sky. */
export type Crew = 'small' | 'big' | 'fort' | 'flak';
export interface Gunner {
  id: string;
  x: number;
  y: number;
  z: number;
  crew: Crew;
  /** It stands on a ship's deck: drawn there (a fort's is its own cannon). */
  deck?: boolean;
}
export const GUNNERY = {
  /** How far off they open (columns), seconds between one gun's own salvos and from one gun's to the next with one gun about. */
  reach: { small: 32, big: 36, fort: 40, flak: 60 },
  reload: { small: 2.8, big: 2.4, fort: 3.4, flak: 1.5 },
  every: { small: 2.8, big: 3, fort: 2.6, flak: 1.5 },
  /** Between any two salvos at the least, however many guns. */
  least: 0.85,
  /** A shell's speed; seconds from the ring to the shot, and from the ring to the burst, at the least. */
  speed: 30,
  lay: 0.45,
  warns: 1.2,
  /** How far off they lay it (columns, about); how much of her turn they allow for; the first salvo's own error. */
  wide: { small: 1.5, big: 0.75, fort: 0.6, flak: 0.35 },
  leads: { small: 0.25, big: 0.5, fort: 0.6, flak: 0.75 },
  first: 3.6,
  /** So far over a gun (columns) its aim begins to loosen, and by how much of itself for each column more: high up is where a blimp does its work. */
  high: [24, 0.13],
  /** A turn held this long begins to be read, this long and it is read as well as it will be, and so well: a circle is safer than a line, never as safe as weaving. */
  reads: [4, 12],
  knows: 0.7,
  /** Shells of a salvo, how far the others burst from the first (columns), and seconds between them. */
  shells: { small: 1, big: 3, fort: 5, flak: 5 },
  spread: { small: 0, big: 3.6, fort: 4.6, flak: 3.2 },
  ripple: 0.15,
  /** A burst: a whole hit this near her (columns from her hide), nothing past this; and how far it is felt. */
  hits: 0.5,
  harms: 2.1,
  much: 0.55,
  /** Of her pieces, what a salvo's nearest burst can take, by the plane and who fires. (Derek, 2026-12-30: "way too tanky": a blimp stood 17 of a warship's best salvos and 29 of a fort's, now 5 and 7; a biplane 6, now 4.) */
  takes: {
    glider: { small: 0.75, big: 0.75, fort: 0.65, flak: 0.9 },
    biplane: { small: 0.75, big: 0.85, fort: 0.7, flak: 0.95 },
    blimp: { small: 0.55, big: 0.8, fort: 0.6, flak: 0.9 },
  },
  /** How much the rhythm quickens with more guns about (0: not at all, 0.5: by their root). */
  crowd: 0.55,
  felt: 5.5,
  /** Seconds in the air before the first is laid. */
  from: 2.5,
  most: 22,
} as const;
/** Half her size, all round, and how high over her place her middle is. */
const BODY: Readonly<Record<PlaneKind, readonly [number, number]>> = { glider: [0.6, 0], biplane: [0.65, 0.1], blimp: [1.25, 0.9] };

export interface Round {
  n: number;
  gun: string;
  crew: Crew;
  /** Its place in the salvo: 0 is laid on her, the rest round it. */
  i: number;
  /** The muzzle it leaves (it moves with its ship until it has fired). */
  x: number;
  y: number;
  z: number;
  /** Where it bursts. */
  bx: number;
  by: number;
  bz: number;
  /** Seconds since it was laid; when it is fired, and when it bursts. */
  t: number;
  fires: number;
  bursts: number;
}
export interface Burst {
  n: number;
  x: number;
  y: number;
  z: number;
  t: number;
  /** 0 to 1: how much of it she had. */
  felt: number;
}
/** What a step did to her. */
export interface Struck {
  harm: number;
  /** A shove (columns a second) and a shake (0 to 1). */
  x: number;
  y: number;
  z: number;
  shake: number;
}
const DEG = Math.PI / 180;

/** Where she will be in `t` seconds, flying on as she does; `turns`: how much of her turn is allowed for. */
export function willBe(p: Plane, t: number, turns: number): [number, number, number] {
  let { x, y, z, heading } = p;
  const c = Math.cos(p.pitch * DEG), dt = t / 8;
  for (let i = 0; i < 8; i++) {
    heading += p.turning * turns * dt;
    x += -Math.sin(heading * DEG) * c * p.speed * dt;
    y += Math.sin(p.pitch * DEG) * p.speed * dt;
    z += -Math.cos(heading * DEG) * c * p.speed * dt;
  }
  return [x, Math.max(SEA_Y + 0.8, y), z];
}

export class Gunners {
  rounds: Round[] = [];
  /** Those that burst this last moment (kept `KEEPS` seconds, for the drawing). */
  bursts: Burst[] = [];
  private due = new Map<string, number>();
  private met = new Map<string, number>();
  /** What each of the last salvos has done to her so far, by its first shell. */
  private dealt = new Map<number, number>();
  private clock = 0;
  private next = 0;
  private n = 0;
  /** The turn she holds (degrees a second), and for how long. */
  private turn = 0;
  private holds = 0;
  constructor(private rand: () => number = Math.random) {}

  clear(): void {
    this.rounds = [];
    this.bursts = [];
    this.due.clear();
    this.met.clear();
    this.dealt.clear();
    this.next = this.clock;
  }
  /** Whether this gun has her in reach. */
  static sees(g: Gunner, p: { x: number; y: number; z: number }): boolean {
    return Math.hypot(g.x - p.x, g.y - p.y, g.z - p.z) < GUNNERY.reach[g.crew];
  }

  /** On by `dt`; `open`: they may lay on her. What it did to her. */
  step(p: Plane, guns: readonly Gunner[], open: boolean, dt: number): Struck | null {
    this.clock += dt;
    let did: Struck | null = null;
    this.turn += (p.turning - this.turn) * Math.min(1, dt * 2.5);
    this.holds = Math.abs(p.turning - this.turn) < 0.3 * p.how.turn && Math.abs(p.turning) > 0.25 * p.how.turn ? this.holds + dt : Math.max(0, this.holds - dt * 4);
    if (this.bursts.length) {
      for (const b of this.bursts) b.t += dt;
      this.bursts = this.bursts.filter((b) => b.t < 0.5);
    }
    if (this.rounds.length) {
      const [half, up] = BODY[p.kind];
      this.rounds = this.rounds.filter((r) => {
        r.t += dt;
        if (r.t < r.fires) {
          const g = guns.find((q) => q.id === r.gun);
          // (Its gun is gone before it fired: no shot.)
          if (!g) return false;
          Object.assign(r, { x: g.x, y: g.y, z: g.z });
          return true;
        }
        if (r.t < r.bursts) return true;
        const dx = p.x - r.bx, dy = p.y + up - r.by, dz = p.z - r.bz, d = Math.hypot(dx, dy, dz), off = Math.max(0, d - half), felt = Math.max(0, 1 - off / GUNNERY.felt);
        this.bursts.push({ n: r.n, x: r.bx, y: r.by, z: r.bz, t: 0, felt });
        if (felt <= 0) return false;
        const G = GUNNERY, harm = off < G.hits ? 1 : off < G.harms ? G.much * (1 - (off - G.hits) / (G.harms - G.hits)) : 0, k = felt * felt * 7 / Math.max(0.6, d);
        did ??= { harm: 0, x: 0, y: 0, z: 0, shake: 0 };
        // (One salvo is one hit at the most: its worst burst counts, the others only shake her.)
        const salvo = r.n - r.i, had = this.dealt.get(salvo) ?? 0, takes = harm * G.takes[p.kind][r.crew];
        if (takes > had) {
          did.harm += takes - had;
          this.dealt.delete(salvo);
          this.dealt.set(salvo, takes);
          if (this.dealt.size > 12) this.dealt.delete(this.dealt.keys().next().value!);
        }
        did.x += dx * k;
        did.y += dy * k;
        did.z += dz * k;
        did.shake = Math.max(did.shake, felt);
        return false;
      });
    }
    if (open) this.lay(p, guns);
    return did;
  }

  private lay(p: Plane, guns: readonly Gunner[]): void {
    const G = GUNNERY;
    let best: Gunner | null = null, long = -1, about = 0;
    for (const g of guns) {
      if (!Gunners.sees(g, p)) continue;
      about++;
      let due = this.due.get(g.id);
      if (due === undefined || this.clock - due > 9) this.due.set(g.id, (due = this.clock + 0.3 + this.rand() * 0.5));
      const waited = this.clock - due;
      if (waited >= 0 && waited > long) [best, long] = [g, waited];
    }
    if (!best || this.clock < this.next || this.rounds.length + G.shells[best.crew] > G.most) return;
    const g = best, c = g.crew, near = (k: number): number => k * (0.85 + 0.3 * this.rand());
    this.next = this.clock + near(Math.max(G.least, G.every[c] / about ** G.crowd));
    this.due.set(g.id, this.clock + near(G.reload[c]));
    // A shell's way is as long as to where she will be when it is there.
    const read = Math.max(0, Math.min(1, (this.holds - G.reads[0]!) / (G.reads[1]! - G.reads[0]!))) * G.knows, leads = G.leads[c] + (1 - G.leads[c]) * read;
    let far = Math.hypot(g.x - p.x, g.y - p.y, g.z - p.z), bursts = 0, at: [number, number, number] = [p.x, p.y, p.z];
    for (let i = 0; i < 3; i++) {
      bursts = Math.max(G.warns, G.lay + far / G.speed);
      at = willBe(p, bursts, leads);
      far = Math.hypot(g.x - at[0], g.y - at[1], g.z - at[2]);
    }
    // (Its first at her is wide; one that has not had her in reach a while begins again.)
    const seen = this.met.get(g.id), first = seen === undefined || this.clock - seen > 20;
    this.met.set(g.id, this.clock);
    const wide = G.wide[c] * (0.5 + 0.8 * (far / G.reach[c])) * (1 + Math.max(0, p.y - g.y - G.high[0]!) * G.high[1]!) + (first ? G.first * 0.5 : 0), off = (): number => (this.rand() + this.rand() + this.rand() - 1.5) * 1.6 * wide;
    const mid = [at[0] + off(), at[1] + off() * 0.7, at[2] + off()] as const;
    // The curtain: round the first, across her way, each its own way off.
    const h = p.heading * DEG, sx = Math.cos(h), sz = -Math.sin(h), n = G.shells[c], turn = this.rand() * Math.PI * 2;
    for (let i = 0; i < n; i++) {
      const a = turn + ((i - 1) / Math.max(1, n - 1)) * Math.PI * 2 + (this.rand() - 0.5) * 0.7, r = i ? G.spread[c] * (0.85 + 0.4 * this.rand()) : 0, on = i ? (this.rand() - 0.5) * 3 : 0;
      this.rounds.push({
        n: ++this.n, gun: g.id, crew: c, i, x: g.x, y: g.y, z: g.z, t: 0, fires: bursts - far / G.speed + i * G.ripple, bursts: bursts + i * G.ripple,
        bx: mid[0] + sx * Math.cos(a) * r - Math.sin(h) * on, by: Math.max(SEA_Y + 0.7, mid[1] + Math.sin(a) * r * 0.8), bz: mid[2] + sz * Math.cos(a) * r - Math.cos(h) * on,
      });
    }
  }
}
