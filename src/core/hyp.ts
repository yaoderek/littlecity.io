// The length of (x, z), as Math.hypot gives it to the last bit (Platform 33). Owner: Core.
//
// Math.hypot takes any number of arguments: for each call V8 makes a list of them, and boxes the answer. The ships' and
// foes' distances called it twelve thousand times a frame. These are the sums it does for two, and nothing is made.

/** `Math.hypot(a, b)`. */
export function hyp(a: number, b: number): number {
  const x = Math.abs(a), z = Math.abs(b), m = x > z ? x : z;
  if (m === 0) return x + z;
  if (m === Infinity) return m;
  const p = x / m, q = z / m;
  return Math.sqrt(p * p + q * q) * m;
}

/** `Math.hypot(a, b, c)`: the sums it does for three, in this order, with what each loses to rounding given to the next. */
export function hyp3(a: number, b: number, c: number): number {
  const x = Math.abs(a), y = Math.abs(b), z = Math.abs(c), m = Math.max(x, y, z);
  if (m === 0) return 0;
  if (!(m < Infinity)) return Math.hypot(a, b, c);
  const p = x / m, q = y / m, r = z / m, s = p * p, t = q * q, u = s + t, lost = u - s - t;
  return Math.sqrt(u + (r * r - lost)) * m;
}
