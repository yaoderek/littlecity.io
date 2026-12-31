import { describe, expect, it } from 'vitest';
import { packOutputs } from '../packed';
import { withBakedNoise } from './baked-noise';
import { compositeFragment } from './composite';
import { missingIn, preprocess } from './glsl-read';
import { withPageGround } from './page-ground';
import { surfaceFragment, surfaceVertex } from './surface';
import { atEye, ghostPage, INK_PASS, MIST_PASS, OVER_PASSES, pageDefines, SEA_PASS, TOWN_PASSES, withStorm, type Defines } from './variants';

const name = (d: Defines): string => Object.keys(d).join(' ') || '(none)';
/** Each as it is from above, and at an eye on a card that reverses its depth and one that cannot. */
const everyEye = (d: Defines, near = false): Defines[] => [d, atEye(d, false, near), atEye(d, true, near)];
const once = (ds: Defines[]): Defines[] => [...new Map(ds.map((d) => [name(d), d])).values()];

const town = (sea: boolean): Defines[] =>
  once(
    Object.entries(TOWN_PASSES).flatMap(([pass, of]) => {
      const d = of(sea);
      // (Only what is made with the storm's code has a twin without it: index.ts stormMaterials.)
      return (d.SEA_STORM ? [d, withStorm(d, false)] : [d]).flatMap((x) => everyEye(x, pass === 'movers' || pass === 'cap'));
    }),
  );
const over = once([OVER_PASSES.ghost, ...everyEye(OVER_PASSES.overlay), ...everyEye({ ...OVER_PASSES.overlay, LIGHT_MIST: 1 })]);
const page = (big: boolean): Defines[] =>
  once([
    ...[0, 1, 2, 3].flatMap((ink) => [false, true].flatMap((mist) => [false, true].flatMap((blocks) => everyEye(pageDefines({ halfInk: ink === 1, fine: ink === 3 ? 'asked' : ink === 2, mist, big, blocks }))))),
    ...everyEye(MIST_PASS),
    ...(big ? everyEye(SEA_PASS) : []),
    ...everyEye(INK_PASS),
    ghostPage(false),
    ghostPage(true),
  ]);

describe('every way a shader is compiled has all it uses', () => {
  const grounded = (f: string): string => withPageGround(withBakedNoise(f));
  it.each([
    ["the Empire's town, its ground left to the page", grounded(surfaceFragment), town(true)],
    ["the Empire's town, packed", packOutputs(grounded(surfaceFragment)), town(true)],
    ["the Empire's page", grounded(compositeFragment), page(true)],
    ['what is drawn over the Empire', withBakedNoise(surfaceFragment), over],
    ["the Free build's town", surfaceFragment, [...town(false), ...over]],
    ["the Free build's page", compositeFragment, page(false)],
    ["the town's points", surfaceVertex, once([...town(true), ...town(false), ...over])],
  ] as const)('%s', (_what, source, variants) => {
    const wrong = variants.flatMap((d) => missingIn(source, d).map((m) => `${m} in ${name(d)}`));
    expect(wrong).toEqual([]);
    expect(variants.length).toBeGreaterThan(6);
  });

  it('finds what the map lost: a storm asked of a ground that has no storm code', () => {
    const guard = /#if defined\(SEA_DEPTH\) \|\| defined\(SEA_FLOAT\)\n(\s*bool calm = !stormOn\(\);\n)#else\n[^\n]*\n#endif\n/;
    expect(surfaceFragment).toMatch(guard);
    const broken = grounded(surfaceFragment.replace(guard, '$1'));
    expect(missingIn(broken, TOWN_PASSES.cap(true))).toEqual(['stormOn()']);
    expect(missingIn(broken, TOWN_PASSES.surface(true))).toEqual([]);
  });

  it('reads the preprocessor and names what is missing', () => {
    const src = '#if defined(A) && !defined(B)\nfloat f(float x){ return x; }\n#elif defined(B)\nuniform float uB;\n#else\n#define f(x) (x)\n#endif\nvoid main(){ float y = f(1.0) + sin(2.0); y += uB; }';
    expect(missingIn(src, { A: 1 })).toEqual(['uB']);
    expect(missingIn(src, { B: 1 })).toEqual(['f()']);
    expect(missingIn(src, {})).toEqual(['uB']);
    expect(() => preprocess('#ifdef A\nx', {})).toThrow();
  });
});
