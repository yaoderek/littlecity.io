// (Platform 17b) The near sea's keeper: only a built page, named by its hashed entry script, keeps anything.
import { describe, expect, test } from 'vitest';
import { buildName, nearKeep } from './near-keep';

const page = (src: string | null): Document => ({ querySelector: () => (src === null ? null : { src }) }) as unknown as Document;

describe('the near sea keeper', () => {
  test('named by the built entry script; a dev server, a page without one or an unhashed one keeps nothing', () => {
    expect(buildName(page('https://littlecity.io/assets/app-CLI1E5G8.js'), false)).toBe('https://littlecity.io/assets/app-CLI1E5G8.js');
    expect(buildName(page('https://littlecity.io/assets/app-CLI1E5G8.js'), true)).toBeNull();
    expect(buildName(page('http://127.0.0.1:5173/src/main.ts'), false)).toBeNull();
    expect(buildName(page(null), false)).toBeNull();
    expect(buildName(undefined, false)).toBeNull();
  });
  test('no build name or no storage: no keeper', () => {
    expect(nearKeep(null, {} as IDBFactory)).toBeNull();
    expect(nearKeep('app-CLI1E5G8.js', null)).toBeNull();
  });
});
