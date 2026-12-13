// Scenes found by file name (./scene.ts): found from a glob's modules, sorted by file, and never two of a name.
import { describe, expect, test } from 'vitest';
import { collectFound, FOUND, SCENES } from '../lights-ready';
import { defineScene } from './scene';

const make = (id: string) => defineScene({ id, name: id, sees: 'x', from: 'voyage', make: (k) => k.look });

describe('scenes found by file name', () => {
  test('every export made with defineScene, sorted by file', () => {
    const found = collectFound({ '/src/b/b.scene.ts': { default: make('bee') }, '/src/a/a.scene.ts': { default: make('ant'), other: 3 } });
    expect(found.map((f) => f.id)).toEqual(['ant', 'bee']);
  });

  test('a name taken by a listed scene or another file is refused', () => {
    expect(() => collectFound({ '/x.scene.ts': { default: make('voyage') } })).toThrow(/two prepared scenes/);
    expect(() => collectFound({ '/x.scene.ts': { default: make('ant') }, '/y.scene.ts': { default: make('ant') } })).toThrow(/two prepared scenes/);
    expect(() => make('Not A Name')).toThrow();
  });

  test('the found scenes and the listed ones never share a name', () => {
    const ids = [...SCENES, ...FOUND].map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
