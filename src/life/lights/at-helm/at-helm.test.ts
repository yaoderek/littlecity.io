// "Is she at a helm" (./at-helm.ts): one member, one event, set from the sea.

import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { atHelm, onAtHelm, setAtHelm } from './at-helm';

afterEach(() => setAtHelm(false));

describe('at a helm', () => {
  it('is read from one member, and told once to each listener as it changes', () => {
    expect(atHelm()).toBe(false);
    const told: boolean[] = [];
    const off = onAtHelm((v) => told.push(v));
    setAtHelm(true);
    expect(atHelm()).toBe(true);
    setAtHelm(true);
    setAtHelm(false);
    expect(atHelm()).toBe(false);
    expect(told).toEqual([true, false]);
    off();
    setAtHelm(true);
    expect(told).toEqual([true, false]);
  });

  it('a listener that throws stops neither the others nor the setting', () => {
    const told: boolean[] = [];
    const offA = onAtHelm(() => {
      throw new Error('x');
    });
    const offB = onAtHelm((v) => told.push(v));
    const err = console.error;
    console.error = () => {};
    try {
      setAtHelm(true);
    } finally {
      console.error = err;
    }
    expect(atHelm()).toBe(true);
    expect(told).toEqual([true]);
    offA();
    offB();
  });

  it('is set from the sea, as the helm is taken and left and when the sea is put away', () => {
    const src = readFileSync(new URL('../sea/start.ts', import.meta.url), 'utf8');
    expect(src).toMatch(/if \(atHelm !== helmUp\) setAtHelm\(\(helmUp = atHelm\)\);/);
    expect(src).toMatch(/setAtHelm\(false\);/);
  });
});
