import { describe, expect, it } from 'vitest';
import { NEXT, nextShip, type Near } from './next';

const at = { x: 0, z: 0 };
const s = (key: string, lies: Near['lies'] = 'with', x = 4): Near => ({ key, lies, x, z: 0, heading: 0 });

describe('R at the helm: the next ship of hers', () => {
  it('goes round them all and back to the first', () => {
    const all = [s('first', 'helm', 0), s('cog-1'), s('frigate-2')];
    expect(nextShip(all, 'first', at)?.key).toBe('cog-1');
    expect(nextShip(all, 'cog-1', at)?.key).toBe('frigate-2');
    expect(nextShip([s('first'), s('cog-1'), s('frigate-2', 'helm', 0)], 'frigate-2', at)?.key).toBe('first');
  });
  it('passes over one moored, at home, far off or going down', () => {
    const all = [s('first', 'helm', 0), s('a-1', 'moored'), s('b-2', 'home'), s('c-3', 'sea', NEXT.reach + 1), s('d-4'), s('e-5', 'sea')];
    expect(nextShip(all, 'first', at, (x) => x.key !== 'd-4')?.key).toBe('e-5');
  });
  it('alone, nothing', () => {
    expect(nextShip([s('first', 'helm', 0)], 'first', at)).toBeNull();
  });
});
