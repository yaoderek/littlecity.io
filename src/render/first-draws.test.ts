import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createFirstDraws, type FirstDraw } from './first-draws';

function drawer() {
  let target: THREE.WebGLRenderTarget | null = null, reversed = false;
  const links: (() => void)[] = [], said: string[] = [];
  return {
    said,
    link: async (i: number): Promise<void> => {
      links[i]!();
      await Promise.resolve();
      await Promise.resolve();
    },
    renderer: {
      getRenderTarget: () => target,
      setRenderTarget: (t: THREE.WebGLRenderTarget | null) => void (target = t),
      compileAsync: (o: THREE.Object3D) => {
        said.push(`link ${o.name} for ${target ? 'target' : 'page'}`);
        return new Promise<THREE.Object3D>((r) => links.push(() => r(o)));
      },
      render: (o: THREE.Object3D) => void said.push(`draw ${o.name} on ${target ? 'target' : 'page'}${reversed ? ' reversed' : ''}`),
      state: { buffers: { depth: { setReversed: (on: boolean) => void (reversed = on) } } },
    },
    at: () => target,
  };
}

const named = (name: string, target: THREE.WebGLRenderTarget | null, reversed = false): FirstDraw => {
  const scene = new THREE.Scene();
  scene.name = name;
  return { name, scene, camera: new THREE.Camera(), target, ...(reversed ? { reversed } : {}) };
};

describe('first draws', () => {
  it('keeps one waiting whose shader has not been asked for its uniforms yet', async () => {
    const d = drawer();
    let known = false;
    const f = createFirstDraws(d.renderer as unknown as Parameters<typeof createFirstDraws>[0], () => known);
    f.add([named('page', null)]);
    await d.link(0);
    expect([f.step(), f.left]).toEqual([false, 1]);
    known = true;
    expect([f.step(), f.left]).toEqual([true, 0]);
  });

  it('draws each once, one a step, only once it is linked, into its own kind of target, and leaves the target as it was', async () => {
    const d = drawer(), small = new THREE.WebGLRenderTarget(4, 4);
    const f = createFirstDraws(d.renderer as unknown as Parameters<typeof createFirstDraws>[0]);
    f.add([named('sky', small, true), named('page', null)]);
    expect(d.said).toEqual(['link sky for target', 'link page for page']);
    expect(d.at()).toBe(null);
    expect(f.step()).toBe(false);
    expect(d.said.length).toBe(2);
    await d.link(1);
    expect(f.step()).toBe(false);
    expect(f.step()).toBe(false);
    await d.link(0);
    expect(f.done()).toBe(false);
    expect(f.step()).toBe(true);
    expect(d.said.slice(2)).toEqual(['draw page on page', 'draw sky on target reversed']);
    expect(f.step()).toBe(true);
    expect(f.done()).toBe(true);
    expect(d.said.length).toBe(4);
  });
});
