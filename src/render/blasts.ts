// (Look 07) What the missile's blast looks like now, told by whoever stages it (src/life/lights/sea/missile/blast) and drawn by
// ./blast-pass.ts. Nothing told, nothing made or drawn: Free build never tells it. Owner: Look.
//
// Everything is flat arrays made once (`blastPicture`), written over each drawing and read as they are by the card.

/** Numbers a lobe: x y z r | tall, heat, shade, kind | leaning (x y z), warm | turned (two angles), torn, look. */
export const LOBE = 16;
/** Numbers a piece: x y z size | how it is turned (a quaternion) | how long for that, its colour (0 to 1). | heat, look, 0, 0 */
export const PIECE = 16;

/** What a lobe is made of. */
export const SMOKE = 0, DUST = 1, SPRAY = 2;

export interface BlastPicture {
  /** The great lobes, the small ones (trails, wisps) and the thrown pieces, and how many of each there are now. */
  big: Float32Array;
  bigs: number;
  small: Float32Array;
  smalls: number;
  pieces: Float32Array;
  thrown: number;
  /** Written anew since it was last drawn. */
  fresh: boolean;
  /** The heart of the fire: where it is, how strongly it lights what is round it (0: out), how far that reaches (columns), its colour. */
  fire: { x: number; y: number; z: number; k: number; reach: number; tint: [number, number, number] };
  /** The flash: where, how wide its star is (columns; 0: none), turned, how white it makes what faces it, how dark the page is instead. */
  flash: { x: number; y: number; z: number; star: number; turn: number; white: number; dark: number };
  /** The shell of shocked air: its radius (0: none) and how much of it there is. */
  shell: { r: number; k: number };
  /** The mark it leaves on whatever stands or lies there: its radius (0: none), how black (0 to 1), how much of it still glows. */
  scorch: { x: number; y: number; z: number; r: number; k: number; glow: number };
  /** (Fighting 41) The marks of several, instead of `scorch`: `MARKS` at most. */
  marks?: BlastPicture['scorch'][];
  /** Seconds of its own, for what flickers. */
  clock: number;
}

export const blastPicture = (bigs: number, smalls: number, pieces: number): BlastPicture => ({
  big: new Float32Array(bigs * LOBE),
  bigs: 0,
  small: new Float32Array(smalls * LOBE),
  smalls: 0,
  pieces: new Float32Array(pieces * PIECE),
  thrown: 0,
  fresh: false,
  fire: { x: 0, y: 0, z: 0, k: 0, reach: 1, tint: [1, 0.56, 0.24] },
  flash: { x: 0, y: 0, z: 0, star: 0, turn: 0, white: 0, dark: 0 },
  shell: { r: 0, k: 0 },
  scorch: { x: 0, y: 0, z: 0, r: 0, k: 0, glow: 0 },
  clock: 0,
});

/** Marks a picture of several blasts may leave at once. */
export const MARKS = 8;

let told: BlastPicture | null = null, small: BlastPicture | null = null;
/** The blast to be drawn from now on (its shaders and shapes are made ready at once); null: none. */
export const setBlast = (p: BlastPicture | null): void => void (told = p);
export const blastNow = (): BlastPicture | null => told;
/** (Fighting 41) The small ones (the mortar's, the glider's), all in one picture, drawn beside the missile's own. */
export const setSmallBlasts = (p: BlastPicture | null): void => void (small = p);
export const smallBlastsNow = (): BlastPicture | null => small;
