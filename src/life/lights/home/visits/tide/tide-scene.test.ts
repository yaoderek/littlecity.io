// The tide's scene opened as the shell opens a prepared scene: a piece lying on the sand, one tap takes it.
// And the visitors drawn: one at the fire sits in with the moment there.
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { setMapSize } from '@/core/grid';
import { readyBoot } from '@/app/lights-ready';
import { runLights } from '@/app/lights';
import { contentOf, loadContentRules } from '@/empire/lights/shared/content';
import { resolveDressing, resolveShape } from '@/resolve/index';
import { setBuildGate } from '@/world/world';
import { MomentDeck } from '../../moments/moments.system';
import tide from './tide.rules';

beforeAll(async () => {
  await loadContentRules();
});
afterAll(() => {
  setBuildGate(null);
  setMapSize(48);
});

describe('tide scene', () => {
  test('ready=tide: the barrel lies on the sand; taken, it pays 30 and the deck is open again', () => {
    const NOW = 1_800_000_000_000;
    const boot = readyBoot(new URLSearchParams('empire=new&ready=tide&seed=7'), NOW, []);
    const shape = resolveShape(boot.world, boot.terrain);
    const run = runLights(boot, boot.world, shape, () => {}, () => NOW + 300);
    run.dressed(boot.world, shape, resolveDressing(shape));
    run.frame(0.25);
    const t = contentOf(run.empire, tide)!;
    expect(t.lying()).toBe('barrel');
    const gold = (run.empire.snapshot() as { gold: number }).gold;
    expect(t.take()).toBe(true);
    expect((run.empire.snapshot() as { gold: number }).gold - gold).toBe(30);
    expect(t.lying()).toBeNull();
  }, 60_000);

  test('a visitor at a place a moment holds sits in with it, and leaves it', () => {
    const d = new MomentDeck();
    expect(d.join('fire', 'tide')).toBeNull();
    d.claim('fire-circle', 'fire');
    expect(d.join('fire', 'storyteller')).toBe('fire-circle');
    expect(d.guestsAt('fire')).toEqual(['storyteller']);
    d.leave('fire', 'storyteller');
    expect(d.guestsAt('fire')).toEqual([]);
  });
});
