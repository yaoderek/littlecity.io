// Empire's Tools drawer from chapter 4 (pieces.ts, words.ts): the Hand and the Mallet, Mend and the powers;
// Free build's Tools and Mischief drawers unchanged.

import { describe, expect, test } from 'vitest';
import { drawerItems, drawerOf, trayItem } from '../pieces';
import { onTray, POWER_OF_TOOL } from './words';

describe("Empire's Tools drawer", () => {
  test('Change, Paint, Erase, (Slice 04d) the Axe, then the Hand, the Mallet, Mend, Lightning, the Bomb, the Big One', () => {
    expect(drawerItems('tools', true).map((i) => i.id)).toEqual(['change', 'paint', 'erase', 'axe', 'hand', 'mallet', 'mend', 'torch', 'bomb', 'nuke']);
    expect(trayItem('nuke', true).label).toBe('Big One');
    expect(drawerOf('mend', true)).toBe('tools');
    expect(drawerItems('mischief', true).map((i) => i.id)).toEqual(['raid', 'ufo']);
  });
  test('Free build is as it was', () => {
    expect(drawerItems('tools').map((i) => i.id)).toEqual(['change', 'paint', 'erase']);
    expect(drawerItems('mischief').map((i) => i.id)).toEqual(['torch', 'bomb', 'nuke', 'raid', 'mallet', 'hand', 'ufo', 'mend']);
    expect(drawerOf('mend')).toBe('mischief');
    expect(trayItem('nuke').label).toBe('Nuke');
  });
  test('on the tray from chapter 4; never the Raid or the UFO', () => {
    for (const id of ['hand', 'mallet', 'mend', 'torch', 'bomb', 'nuke'] as const) {
      expect(onTray(id, [], 3)).toBe(false);
      expect(onTray(id, [], 4)).toBe(true);
    }
    expect(onTray('raid', [], 4)).toBe(false);
    expect(onTray('ufo', [], 4)).toBe(false);
    expect(onTray('erase', [], 1)).toBe(true);
  });
  test('each power tool spends its power', () => {
    expect(POWER_OF_TOOL).toEqual({ torch: 'lightning', bomb: 'bomb', nuke: 'big-one' });
  });
});
