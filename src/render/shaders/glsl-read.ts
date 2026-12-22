// (Platform 33) A shader read through as one variant of it is compiled, without a card: the lines its defines leave in,
// then every function called and every uniform, varying and global named there, each of which must be declared before.
// For tests only (variants.test.ts): it finds what a missing #ifdef guard leaves out, not every error a compiler would.

/** The source as the preprocessor leaves it with these defines, comments gone, and the macros it makes on the way. */
export function preprocess(source: string, defines: Readonly<Record<string, unknown>>): { text: string; macros: Map<string, string> } {
  const macros = new Map<string, string>(Object.entries(defines).map(([k, v]) => [k, String(v)]));
  const src = source.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' ')).replace(/\/\/[^\n]*/g, '');
  const out: string[] = [];
  /** Each open #if: whether this branch is in, whether one was already, whether what holds it is in. */
  const open: { on: boolean; done: boolean; outer: boolean }[] = [];
  const on = (): boolean => open.every((o) => o.on);
  const truth = (expr: string): boolean => {
    const js = expr
      .replace(/defined\s*\(\s*(\w+)\s*\)|defined\s+(\w+)/g, (_m, a: string, b: string) => String(macros.has(a ?? b)))
      .replace(/\b[A-Za-z_]\w*\b/g, (w) => (w === 'true' || w === 'false' ? w : macros.get(w) || '0'));
    if (!/^[\s\w()!&|<>=+\-*/.]*$/.test(js)) throw new Error(`#if not understood: ${expr}`);
    return Boolean(new Function(`return (${js});`)());
  };
  for (const line of src.split('\n')) {
    const d = /^\s*#\s*(\w+)\s*(.*)$/.exec(line);
    if (!d) {
      out.push(on() ? line : '');
      continue;
    }
    out.push('');
    const [, word, rest] = d as unknown as [string, string, string];
    const top = open[open.length - 1];
    if (word === 'ifdef' || word === 'ifndef' || word === 'if') {
      const outer = on();
      const yes = outer && (word === 'if' ? truth(rest) : macros.has(rest.trim()) === (word === 'ifdef'));
      open.push({ on: yes, done: yes, outer });
    } else if (word === 'elif') {
      if (!top) throw new Error('#elif without #if');
      top.on = top.outer && !top.done && truth(rest);
      top.done ||= top.on;
    } else if (word === 'else') {
      if (!top) throw new Error('#else without #if');
      top.on = top.outer && !top.done;
      top.done = true;
    } else if (word === 'endif') {
      if (!open.pop()) throw new Error('#endif without #if');
    } else if (word === 'define' && on()) {
      const m = /^(\w+)(\([^)]*\))?\s*(.*)$/.exec(rest)!;
      macros.set(m[1]!, m[3]!);
    } else if (word === 'undef' && on()) macros.delete(rest.trim());
  }
  if (open.length > 0) throw new Error(`${open.length} #if left open`);
  return { text: out.join('\n'), macros };
}

const WORDS = new Set('if for while switch return else do in out inout const uniform layout precision highp mediump lowp flat smooth struct void'.split(' '));
const TYPES = /^(?:float|int|uint|bool|[iub]?vec[234]|mat[234](?:x[234])?|[iu]?sampler\w+)$/;
const BUILT_IN = new Set(
  ('abs acos all any asin atan ceil clamp cos cross dFdx dFdy degrees determinant distance dot equal exp exp2 faceforward floor fract fwidth greaterThan greaterThanEqual intBitsToFloat uintBitsToFloat ' +
    'floatBitsToInt floatBitsToUint inverse inversesqrt isinf isnan length lessThan lessThanEqual log log2 matrixCompMult max min mix mod modf normalize not notEqual outerProduct packHalf2x16 packUnorm2x16 ' +
    'pow radians reflect refract round roundEven sign sin sinh cosh tanh smoothstep sqrt step tan texelFetch texelFetchOffset texture textureGrad textureLod textureLodOffset textureOffset textureProj textureSize transpose trunc unpackHalf2x16 unpackUnorm2x16').split(' '),
);
/** Names this repo gives a shader's uniforms, textures, varyings, attributes and globals (uSeaY, tDepth, vW, aPos, gStorm). */
const NAMED = /^[utvag][A-Z]\w*$/;

/** What the variant uses and has not declared before: `name()` for a function, `name` for a uniform, varying or global. */
export function missingIn(source: string, defines: Readonly<Record<string, unknown>>): string[] {
  const { text, macros } = preprocess(source, defines);
  const known = new Set<string>();
  const out = new Set<string>();
  // Every declaration of a named thing: a type, then the name (or, in a list, a comma after another). Where a name is
  // declared does not matter for these (each is declared once, at the top of the piece that uses it): only that it is.
  const things = new Set<string>();
  for (const m of text.matchAll(/\b(?:float|int|uint|bool|[iub]?vec[234]|mat[234](?:x[234])?|[iu]?sampler\w+|[A-Z]\w*)\s+([A-Za-z_]\w*(?:\s*\[[^\]]*\])?(?:\s*=[^,;(){}]*)?(?:\s*,\s*[A-Za-z_]\w*(?:\s*\[[^\]]*\])?(?:\s*=[^,;(){}]*)?)*)/g))
    for (const n of m[1]!.split(',')) things.add(/^\s*(\w+)/.exec(n)?.[1] ?? '');
  const see = (code: string, seen: Set<string>): void => {
    for (const m of code.matchAll(/\b([A-Za-z_]\w*)\b(\s*\()?/g)) {
      const name = m[1]!, before = code.slice(Math.max(0, m.index - 40), m.index);
      if (/\.\s*$/.test(before)) continue; // a swizzle or a field
      const body = macros.get(name);
      if (body !== undefined) {
        if (!seen.has(name)) see(body, new Set([...seen, name]));
        continue;
      }
      if (m[2]) {
        // A definition or a prototype: a type before the name.
        if (/\b(?:void|float|int|uint|bool|[iub]?vec[234]|mat[234]|[A-Z]\w*)\s+$/.test(before) && !/\breturn\s+$/.test(before)) known.add(name);
        else if (!known.has(name) && !WORDS.has(name) && !TYPES.test(name) && !BUILT_IN.has(name)) out.add(`${name}()`);
      } else if (NAMED.test(name) && !things.has(name)) out.add(name);
      if (/\bstruct\s+$/.test(before)) known.add(name);
    }
  };
  see(text, new Set());
  return [...out].sort();
}
