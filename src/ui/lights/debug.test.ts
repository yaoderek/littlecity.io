// The playtest panel's controls (Platform 10, src/ui/lights/debug.ts), on a real Empire and a fake shell.
import { describe, expect, it } from 'vitest';
import { createEmpire, type Empire } from '@/empire/lights-api';
import { createDebugClock, keepTopped, NEVER_SHORT, sceneLink } from '@/app/debug';
import { HELM_VIEW } from '@/empire/jobs/helm';
import { FLEET_FIGHT } from '@/life/lights/fighting/fleet/fleet.rules';
import { CAMERA_KNOBS, createFps, FLEET_KNOBS, debugActions, isPanelKey, SKY_PICKS, SPEED_PICKS, stepKnob, type DebugPanelHost, type SkyPick } from './debug';
import { stormSearch, stormSkipped } from './debug-address';

function host(e: Empire | null): DebugPanelHost & { skies: SkyPick[]; raids: number; q: string; holds: [string, boolean][] } {
  const h = {
    skies: [] as SkyPick[],
    raids: 0,
    q: '?empire=1&debug=1',
    holds: [] as [string, boolean][],
    empire: () => e,
    switches: { neverShort: true },
    clock: createDebugClock(() => 0),
    sky: (p: SkyPick) => void h.skies.push(p),
    raidNow: () => (h.raids++, true),
    scenes: async () => [],
    search: () => h.q,
    setSearch: (q: string) => void (h.q = q),
  };
  if (e) {
    const hold = e.holdRaids.bind(e);
    e.holdRaids = (why, on) => (h.holds.push([why, on]), hold(why, on));
  }
  return h;
}

describe('the panel key', () => {
  it('is the backquote, never while typing or with a modifier', () => {
    expect(isPanelKey({ code: 'Backquote', key: '`' })).toBe(true);
    expect(isPanelKey({ key: '`' })).toBe(true);
    expect(isPanelKey({ code: 'KeyE', key: 'e' })).toBe(false);
    expect(isPanelKey({ code: 'Backquote', key: '`', target: { tagName: 'INPUT' } })).toBe(false);
    expect(isPanelKey({ code: 'Backquote', key: '`', target: { tagName: 'DIV', isContentEditable: true } })).toBe(false);
    expect(isPanelKey({ code: 'Backquote', key: '`', metaKey: true })).toBe(false);
  });
});

describe('the controls', () => {
  it('+1,000 gold and +50 Blocks go above the never-short floor, through the rules', () => {
    const e = createEmpire(1, null, 0);
    const h = host(e);
    const act = debugActions(h);
    keepTopped(e);
    expect(act.addGold()).toBe(true);
    expect(e.gold).toBe(NEVER_SHORT.gold + 1000);
    expect(act.addBlocks()).toBe(true);
    expect(e.blocks).toBe(NEVER_SHORT.blocks + 50);
    // The floor never takes it back down.
    expect(keepTopped(e)).toBe(false);
    expect(e.gold).toBe(NEVER_SHORT.gold + 1000);
  });

  it('never short is the shell’s switch, on by default', () => {
    const h = host(createEmpire(1, null, 0));
    expect(h.switches.neverShort).toBe(true);
    debugActions(h).neverShort(false);
    expect(h.switches.neverShort).toBe(false);
  });

  it('speed 1x/2x/4x/10x sets the debug clock', () => {
    const h = host(null);
    expect([...SPEED_PICKS]).toEqual([1, 2, 4, 10]);
    debugActions(h).speed(10);
    expect(h.clock.speed).toBe(10);
  });

  it('time of day: dawn, day, dusk, night, now', () => {
    const h = host(null);
    const act = debugActions(h);
    for (const s of SKY_PICKS) act.sky(s.pick);
    expect(h.skies).toEqual(['dawn', 'day', 'dusk', 'night', 'run']);
  });

  it('the almanac full and the Flag plantable', () => {
    const e = createEmpire(1, null, 0);
    expect(debugActions(host(e)).openAll()).toBe(true);
    expect(e.knows('flag')).toBe(true);
    expect(e.specials().find((p) => p.piece === 'flag')?.held).toBeGreaterThanOrEqual(1);
    expect(debugActions(host(null)).openAll()).toBe(false);
  });

  it('raiders off and on under the panel’s own hold, and one now', () => {
    const e = createEmpire(1, null, 0);
    const h = host(e);
    const act = debugActions(h);
    act.raidsOff(true);
    act.raidsOff(false);
    expect(h.holds).toEqual([
      ['debug', true],
      ['debug', false],
    ]);
    expect(act.raidNow()).toBe(true);
    expect(h.raids).toBe(1);
  });

  it('the storm skipped or played, in the address the film reads', () => {
    const h = host(null);
    const act = debugActions(h);
    act.skipStorm(true);
    expect(stormSkipped(h.q)).toBe(true);
    expect(new URLSearchParams(h.q).get('debug')).toBe('1');
    act.skipStorm(false);
    expect(stormSkipped(h.q)).toBe(false);
    expect(new URLSearchParams(stormSearch('', true)).get('opening')).toBe('0');
  });

  it('the scene links keep debug=1', () => {
    expect(new URLSearchParams(sceneLink('raid', '?empire=1&debug=1&opening=0')).get('debug')).toBe('1');
  });

  it('fps over the last second', () => {
    const f = createFps();
    let v = 0;
    for (let i = 0; i <= 120; i++) v = f.tick(i * (1000 / 60));
    expect(Math.round(v)).toBe(60);
  });
});

describe('the Camera row (Fighting 10c, 10d)', () => {
  it('sets the helm view live, within limits', () => {
    const was = { ...HELM_VIEW };
    const [look, zin, zout] = CAMERA_KNOBS;
    expect(look!.label).toBe('Mouse look');
    expect(stepKnob(look!, 1)).toBeCloseTo(was.look + 0.025, 5);
    expect(HELM_VIEW.look).toBeCloseTo(was.look + 0.025, 5);
    for (let i = 0; i < 40; i++) stepKnob(look!, -1);
    expect(HELM_VIEW.look).toBe(0.025);
    for (let i = 0; i < 40; i++) stepKnob(zin!, -1);
    expect(HELM_VIEW.minZoom).toBe(0.2);
    stepKnob(zout!, 1);
    expect(HELM_VIEW.maxZoom).toBeCloseTo(was.maxZoom + 0.2, 5);
    Object.assign(HELM_VIEW, was);
  });
});

describe('the Fleet row (Fighting 11)', () => {
  it('sets how her following ships fight, live, within limits', () => {
    const was = { ...FLEET_FIGHT };
    const [engage, inside, leash] = FLEET_KNOBS;
    expect(engage!.label).toBe('Fight within');
    expect(stepKnob(engage!, 1)).toBe(was.engage + 1);
    expect(FLEET_FIGHT.engage).toBe(was.engage + 1);
    for (let i = 0; i < 40; i++) stepKnob(inside!, -1);
    expect(FLEET_FIGHT.inside).toBe(0);
    for (let i = 0; i < 80; i++) stepKnob(leash!, 1);
    expect(FLEET_FIGHT.leash).toBe(60);
    Object.assign(FLEET_FIGHT, was);
  });
});
