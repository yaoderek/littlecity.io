// The working stage at a tower's foot (Lighthouses 05): how it is laid, for ./plain.show.ts and a lighthouse's own
// drawing. (Slice 01: nothing is carried out to a lighthouse any more; the pier's loads are gone, and `given` is
// what an older drawing is still handed: empty.)

export type Paid = Partial<Record<'oil' | 'blocks', number>>;

/** Blocks a course stands for (the first boat's old boatload). */
const COURSE = 10;

export interface Spot {
  x: number;
  z: number;
  yaw: number;
}

/** How what is carried up is laid at a tower's foot. */
export interface FootLay {
  /** The working stage of planks on the side of its landing, level with the tower's foot whatever the rock does under it. */
  stage: Spot & { wide: number; deep: number };
  /** Each cask's place: a row along the stage, a cask's width apart, so they count. */
  casks: Spot[];
  /** Each boatload of blocks is one course, laid one on another (`up`: which course, 0 the lowest). */
  courses: (Spot & { up: number })[];
  /** A lantern at each seaward corner of the stage, and one on the ground behind the tower (the last). */
  lanterns: Spot[];
  /** The watch fire on the stage's end, the thin smoke rises from it. */
  fire: { x: number; z: number };
}

/** What stands at a tower's foot, drawn this many times a thing's own size: from 20 columns two casks are still two. */
export const FOOT = { cask: 1.55, course: 1.15, lantern: 1.35, gap: 0.68, out: 1.7, aside: 1, deep: 1.4, wide: 2.6 } as const;

/**
 * The layout at a tower's foot (`x`, `z`: the tower's middle; `front`: the yaw toward its landing): a working
 * stage of planks out from the tower on that side and a little to one hand of it (`aside`: seen from the
 * landing the tower's own shape does not stand over it); on it the blocks' courses and then the casks in a row
 * along it, a watch fire at its far end, a lantern at each seaward corner; one more lantern behind the tower.
 */
export function footLay(x: number, z: number, front: number, given: Paid): FootLay {
  const fx = Math.sin(front), fz = Math.cos(front);
  const sx = fz, sz = -fx;
  const at = (out: number, side: number): { x: number; z: number } => ({ x: x + fx * out + sx * (side + FOOT.aside), z: z + fz * out + sz * (side + FOOT.aside) });
  const oil = Math.max(0, Math.floor(given.oil ?? 0)), courses = Math.ceil(Math.max(0, given.blocks ?? 0) / COURSE);
  // Along the stage: the courses, the casks (six to a row; more stand in a second row behind), the fire's end.
  const perRow = Math.min(6, oil);
  const caskRun = perRow > 0 ? (perRow - 1) * FOOT.gap + 0.55 : 0, courseRun = courses > 0 ? 1.5 * FOOT.course : 0;
  const run = caskRun + courseRun + (caskRun > 0 && courseRun > 0 ? 0.3 : 0);
  const wide = Math.max(FOOT.wide, run + 1.9);
  const from = -wide / 2 + 0.45 + Math.max(0, (wide - 1.9 - run) / 2);
  const stack: FootLay['courses'] = [];
  for (let i = 0; i < courses; i++) stack.push({ ...at(0 + FOOT.out, from + courseRun / 2), yaw: front + (i % 2 ? 0.05 : -0.04), up: i });
  const casks: Spot[] = [];
  const first = from + run - caskRun + 0.275;
  for (let i = 0; i < oil; i++) {
    const row = Math.floor(i / 6);
    casks.push({ ...at(FOOT.out + 0.12 - row * 0.5, first + (i - row * 6) * FOOT.gap), yaw: front + i * 1.3 });
  }
  const corner = (side: number): Spot => ({ ...at(FOOT.out + FOOT.deep / 2 - 0.1, side * (wide / 2 - 0.1)), yaw: front + (side > 0 ? -Math.PI / 2 : Math.PI / 2) });
  const behind: Spot = { x: x - fx * 1.25 - sx * 0.5, z: z - fz * 1.25 - sz * 0.5, yaw: front + Math.PI };
  return {
    stage: { ...at(FOOT.out, 0), yaw: front, wide, deep: FOOT.deep },
    casks,
    courses: stack,
    lanterns: [corner(1), corner(-1), behind],
    fire: at(FOOT.out - 0.1, wide / 2 - 0.45),
  };
}
