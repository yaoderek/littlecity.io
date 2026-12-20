// (Tiles 5) An index sort that makes nothing: the stream's plan and the tile cache's eviction sort every frame or so,
// and Array.prototype.sort over objects (or with its own work array) was garbage each time.

/**
 * Sorts `idx[0..n)` by `key[idx[i]]` ascending, ties in the order they came (a stable merge sort into `spare`, as
 * Array.prototype.sort is stable). Nothing is allocated. Returns the array that holds the result (idx or spare).
 */
export function sortIndicesBy(idx: Int32Array, n: number, key: ArrayLike<number>, spare: Int32Array): Int32Array {
  let a = idx, b = spare;
  for (let w = 1; w < n; w *= 2) {
    for (let lo = 0; lo < n; lo += 2 * w) {
      const mid = Math.min(lo + w, n), hi = Math.min(lo + 2 * w, n);
      let i = lo, j = mid, o = lo;
      while (i < mid && j < hi) b[o++] = key[a[j]!]! < key[a[i]!]! ? a[j++]! : a[i++]!;
      while (i < mid) b[o++] = a[i++]!;
      while (j < hi) b[o++] = a[j++]!;
    }
    const t = a;
    a = b;
    b = t;
  }
  return a;
}
