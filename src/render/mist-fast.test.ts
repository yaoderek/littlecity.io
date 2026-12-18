import { expect, test } from 'vitest';
import { mistField, mistFieldWhole } from './mist';

test('(Platform 31) the field made round what the mask holds is the field made over the whole map', () => {
  for (const size of [96, 160]) {
    const bytes = new Uint8Array(size * size);
    let r = 12345;
    const rnd = (): number => ((r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    for (let k = 0; k < 6; k++) {
      const cx = 20 + rnd() * (size - 40), cz = 20 + rnd() * (size - 40), rad = 3 + rnd() * 9;
      for (let z = 0; z < size; z++) for (let x = 0; x < size; x++) if (Math.hypot(x - cx, z - cz) < rad) bytes[z * size + x] = rnd() < 0.5 ? 2 : 1;
    }
    expect(Buffer.from(mistField(size, bytes)).equals(Buffer.from(mistFieldWhole(size, bytes)))).toBe(true);
    const none = new Uint8Array(size * size);
    expect(Buffer.from(mistField(size, none)).equals(Buffer.from(mistFieldWhole(size, none)))).toBe(true);
  }
});
