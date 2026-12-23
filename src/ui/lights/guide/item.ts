// A piece's button on the bar as the guide points at it: the button, or, with another tab open, the tab it is on (the
// guide takes the first that shows, ./index.ts `visible`). Owner: Interface.

import { drawerOf, type ItemId } from '../../pieces';

export const tabOf = (id: string): { ui: string } => ({ ui: `[role="tab"][data-drawer="${drawerOf(id as ItemId, true)}"]` });
export const item = (id: string): { ui: string } => ({ ui: `.lc-item[data-item="${id}"], ${tabOf(id).ui}` });
