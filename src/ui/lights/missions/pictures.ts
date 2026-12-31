// The small picture of what a mission is about (Home 42; Home 09's logbook had them): the frame's own painted ones where it has
// one, else the building bar's. Owner: Home.

import { paint } from '@/life/lights/frame/places';
import { hasIcon, icon } from '../../icons';
import { goodPicture } from '../goods';
import type { TodoPicture } from '../guide/todo';
import { huntPicture } from './hunt-pictures';
import { drawingUrl } from '../recipes';
import { REALM_ICON } from '../works/realm-icons';

const PAINTED: Readonly<Record<string, string>> = { lighthouse: 'lighthouse', dock: 'port', 'town-harbour': 'port', guide: 'map', compass: 'map', goldblock: 'chest' };

export function pictureOf(p: TodoPicture, none = icon('unknown')): string {
  if ('icon' in p && p.icon.startsWith('hunt-')) return huntPicture(p.icon.slice(5)) ?? none;
  if ('icon' in p) return PAINTED[p.icon] ? paint(PAINTED[p.icon]!) : hasIcon(p.icon) ? icon(p.icon) : none;
  if ('good' in p) return goodPicture(p.good, 'lc-mission-good');
  if ('block' in p) return paint('blocks');
  if ('boat' in p) return paint('ship');
  if ('realm' in p) return REALM_ICON[p.realm];
  return `<img src="${drawingUrl(p.entry)}" alt="" width="34" height="26" decoding="async" draggable="false">`;
}
