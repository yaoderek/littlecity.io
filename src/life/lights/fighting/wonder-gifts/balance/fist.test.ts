// (Fighting 31) The fist on a galleon's bow at the helm, beside the same galleon without it.
import { expect, test } from 'vitest';
import { helm, print, say, tally } from './sim';

test('sooner over, and her own hull pays for it', () => {
  const plain = tally((s) => helm(false, s)), fist = tally((s) => helm(true, s));
  print(`| at the helm, a man-o’-war | galleon ${say(plain)} | with the fist ${say(fist)} |`);
  expect(fist.seconds).toBeLessThan(plain.seconds);
}, 60_000);
test('two of them', () => {
  const plain = tally((s) => helm(false, s, 2)), fist = tally((s) => helm(true, s, 2));
  print(`| at the helm, two men-o’-war | galleon ${say(plain)} | with the fist ${say(fist)} |`);
}, 60_000);
