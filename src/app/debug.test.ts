// The playtest mode's switch, save key, clock and scene links (Platform 10, src/app/debug.ts).
import { describe, expect, it } from 'vitest';
import { key } from '@/core/grid';
import type { Edit } from '@/core/world';
import { createEmpire, IDEAS } from '@/empire/lights-api';
import { COLLECTION } from '@/guide/collection';
import { createDebugClock, DEBUG_SAVE, debugAsked, keepTopped, MAIN_SAVE, NEVER_SHORT, saveKeyOf, sceneLink } from './debug';

const ask = (q: string): boolean => debugAsked(new URLSearchParams(q));

describe('the switch (debug=1 on an Empire address, nothing else)', () => {
  it('is on for any Empire address with debug=1', () => {
    expect(ask('?empire=1&debug=1')).toBe(true);
    expect(ask('?debug=1&empire=1')).toBe(true);
    expect(ask('?empire=new&seed=5&debug=1')).toBe(true);
    expect(ask('?empire=new&ready=harbour&debug=1')).toBe(true);
    expect(ask('?empire&debug=1')).toBe(true);
  });
  it('is off without an Empire address (Free build), without debug=1, or with another value', () => {
    expect(ask('?debug=1')).toBe(false);
    expect(ask('')).toBe(false);
    expect(ask('?scenario=demo&debug=1')).toBe(false);
    expect(ask('?empire=1')).toBe(false);
    expect(ask('?empire=1&debug=0')).toBe(false);
    expect(ask('?empire=1&debug=true')).toBe(false);
    expect(ask('?empire=1&debug')).toBe(false);
  });
  it('keeps a debug session under its own key, never the player’s', () => {
    expect(saveKeyOf(false)).toBe(MAIN_SAVE);
    expect(saveKeyOf(true)).toBe(DEBUG_SAVE);
    expect(DEBUG_SAVE).not.toBe(MAIN_SAVE);
    expect(MAIN_SAVE).toBe('main');
  });
});

describe('the debug clock', () => {
  it('runs with real time at 1x and speed times as fast after the speed is set, never going back', () => {
    let r = 1_000_000;
    const c = createDebugClock(() => r);
    expect(c.now()).toBe(1_000_000);
    r += 1000;
    expect(c.now()).toBe(1_001_000);
    c.speed = 10;
    r += 1000;
    expect(c.now()).toBe(1_011_000);
    c.speed = 1;
    r += 500;
    expect(c.now()).toBe(1_011_500);
    r -= 5000; // the real clock stepping back never takes it back
    expect(c.now()).toBe(1_011_500);
    c.speed = 0;
    expect(c.speed).toBe(1);
  });
});

describe('scene links keep the debug mode', () => {
  it('opens the prepared scene with debug=1 and the language and seed kept', () => {
    const p = new URLSearchParams(sceneLink('harbour', '?empire=1&debug=1&lang=de&seed=7&x=2'));
    expect(p.get('empire')).toBe('new');
    expect(p.get('ready')).toBe('harbour');
    expect(p.get('debug')).toBe('1');
    expect(p.get('lang')).toBe('de');
    expect(p.get('seed')).toBe('7');
    expect(p.has('x')).toBe(false);
    expect(debugAsked(p)).toBe(true);
  });
});

// ── Line 2: never short, through the rules' own hook (Empire.debug, src/empire/lights/empire.ts) ──

describe('never short', () => {
  it('tops gold up to 100,000 and the Blocks in hand to 500 at once, through the rules', () => {
    const e = createEmpire(1, null, 0);
    expect(e.gold).toBe(0);
    expect(keepTopped(e)).toBe(true);
    expect(e.gold).toBe(NEVER_SHORT.gold);
    expect(e.blocks).toBe(NEVER_SHORT.blocks);
    expect(NEVER_SHORT).toEqual({ gold: 100_000, blocks: 500 });
    // Nothing short: nothing changes, and it says so.
    expect(keepTopped(e)).toBe(false);
  });

  it('never lowers what is above the line', () => {
    const e = createEmpire(1, null, 0);
    e.debug!.topUp(250_000, 900);
    expect(keepTopped(e)).toBe(false);
    expect(e.gold).toBe(250_000);
    expect(e.blocks).toBe(900);
  });

  it('every price is still shown and paid, then topped back up', () => {
    const e = createEmpire(1, null, 0);
    keepTopped(e);
    const price = e.blockPrice(10);
    expect(price).toBeGreaterThan(0);
    expect(e.buyBlocks(10)).toBe(true);
    expect(e.gold).toBe(NEVER_SHORT.gold - price);
    expect(e.blocks).toBe(NEVER_SHORT.blocks + 10);
    expect(keepTopped(e)).toBe(true);
    expect(e.gold).toBe(NEVER_SHORT.gold);
  });

  it('opens what is gated on Blocks: as many pieces pass as never-short allows', () => {
    const e = createEmpire(1, null, 0);
    const many = Array.from({ length: 400 }, (_, i): Edit => ({ type: 'placeBlock', cell: key(i % 40, 1, Math.floor(i / 40)), kind: 'house', color: 0, from: null }));
    const before = e.allows(many);
    expect(before.ok && before.edits.length).toBeLessThan(400);
    keepTopped(e);
    const after = e.allows(many);
    expect(after.ok && after.edits.length).toBe(400);
  });

  it('a fake Empire without the hook is left alone', () => {
    expect(keepTopped({})).toBe(false);
  });
});

describe('the almanac full and the Flag plantable (Empire.debug.openAll)', () => {
  it('finds every building, knows every idea, offers the Flag and puts one in hand', () => {
    const e = createEmpire(1, null, 0);
    expect(e.knows('flag')).toBe(false);
    e.debug!.openAll();
    const s = e.snapshot() as { discovered: string[] };
    for (const c of COLLECTION) expect(s.discovered).toContain(c.id);
    for (const idea of IDEAS) expect(e.knows(idea)).toBe(true);
    expect(e.flagOffer().offered).toBe(true);
    expect(e.specials().find((p) => p.piece === 'flag')?.held ?? 0).toBeGreaterThanOrEqual(1);
    // Twice is the same as once (one Flag, no duplicates), and a reload keeps it.
    e.debug!.openAll();
    const again = e.snapshot() as { discovered: string[] };
    expect(new Set(again.discovered).size).toBe(again.discovered.length);
    const back = createEmpire(1, e.snapshot(), 0);
    expect(back.knows('flag')).toBe(true);
    expect(back.flagOffer().offered).toBe(true);
  });
});
