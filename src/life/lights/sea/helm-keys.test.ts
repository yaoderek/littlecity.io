import { expect, test } from 'vitest';
import { helmKeys } from './helm-keys';

test('the helm\'s line comes apart into keys, in English and where the words are written otherwise', () => {
  expect(helmKeys('A/D steer · click fires · Esc leave · R next ship · C: guns or mortar')).toEqual([
    { cap: 'A/D', does: 'steer' }, { cap: 'click', does: 'fires' }, { cap: 'R', does: 'next ship' }, { cap: 'C', does: 'guns or mortar' }, { cap: 'Esc', does: 'leave' },
  ]);
  expect(helmKeys('W sail · S back · A/D steer · click fires').map((k) => k.cap)).toEqual(['WASD', 'click']);
  expect(helmKeys('Échap : quitter · T : cible')).toEqual([{ cap: 'T', does: 'cible' }, { cap: 'Échap', does: 'quitter' }]);
  expect(helmKeys('クリック：撃つ · Escで舵を離れる')).toEqual([{ cap: 'クリック', does: '撃つ' }, { cap: 'Esc', does: '舵を離れる' }]);
  expect(helmKeys('点击开炮')).toEqual([{ cap: '', does: '点击开炮' }]);
});
