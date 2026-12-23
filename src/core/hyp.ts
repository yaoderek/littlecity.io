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
